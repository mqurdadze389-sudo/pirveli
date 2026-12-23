"use server";

import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { burstBlockMinutes } from "@/lib/burst-limit";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email/send";
import { resetPasswordTemplate, verifyEmailTemplate } from "@/lib/email/templates";
import { DuplicateEmailError, getRepo, type Repo } from "@/lib/repos";
import {
  fieldErrorsOf,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type FormState,
} from "@/lib/validation/auth";
import { EMAIL_VERIFY_TTL_SECONDS, PASSWORD_RESET_TTL_SECONDS, safeNext } from "./config";
import { burnPasswordCheck, hashPassword, verifyPassword } from "./crypto";
import { consumeOneTimeToken, createOneTimeToken } from "./one-time-tokens";
import { createSession, destroySession, getCurrentUser, revokeAllSessions } from "./session";

const TOO_MANY = "ძალიან ბევრი მცდელობა. სცადე რამდენიმე წუთში.";
const blockedFor = (minutes: number) => `ძალიან ბევრი მცდელობა. სცადე ${minutes} წუთში.`;
const DB_DOWN = "სერვისი დროებით მიუწვდომელია. სცადე მოგვიანებით.";
const GENERIC = "რაღაც შეცდა. სცადე თავიდან.";
const EMAIL_TAKEN = "ეს ელფოსტა უკვე რეგისტრირებულია";

/** The data store, or an error message if MongoDB is configured but unreachable. */
async function repoOrError(): Promise<Repo | string> {
  try {
    return await getRepo();
  } catch (err) {
    console.error("[auth] data store unavailable:", err);
    return DB_DOWN;
  }
}

async function sendVerificationEmail(user: { id: string; name: string; email: string }) {
  const token = await createOneTimeToken(user.id, "verify_email", EMAIL_VERIFY_TTL_SECONDS);
  const link = `${env().APP_URL}/api/auth/verify-email?token=${token}`;
  await sendEmail({ to: user.email, ...verifyEmailTemplate(user.name, link) });
}

// ─── Register ────────────────────────────────────────────────────────────────

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const values = { name: raw.name ?? "", email: raw.email ?? "" };

  const ip = await clientIp();
  const blocked = burstBlockMinutes(`register:${ip}`);
  if (blocked) return { error: blockedFor(blocked), values };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };

  const repo = await repoOrError();
  if (typeof repo === "string") return { error: repo, values };

  // Looser than the burst limit, so an expired 15-minute block really lets the visitor back in.
  if (!(await rateLimit(`register:${ip}`, 20, 60 * 60))) {
    return { error: TOO_MANY, values };
  }

  const { name, email, password } = parsed.data;
  if (await repo.emailExists(email)) return { fieldErrors: { email: [EMAIL_TAKEN] }, values };

  let user;
  try {
    user = await repo.createUser({ name, email, passwordHash: await hashPassword(password) });
  } catch (err) {
    // Unique-index race: two sign-ups with the same email at once.
    if (err instanceof DuplicateEmailError) return { fieldErrors: { email: [EMAIL_TAKEN] }, values };
    console.error("[auth] register failed:", err);
    return { error: GENERIC, values };
  }

  try {
    await sendVerificationEmail(user);
  } catch (err) {
    // Account exists; the user can resend from /account.
    console.error("[auth] verification email failed:", err);
  }

  await createSession(user);
  redirect(safeNext(raw.next, "/account?welcome=1"));
}

// ─── Login ───────────────────────────────────────────────────────────────────

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const values = { email: raw.email ?? "" };

  const ip = await clientIp();
  const blocked = burstBlockMinutes(`login:${ip}`);
  if (blocked) return { error: blockedFor(blocked), values };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };

  const repo = await repoOrError();
  if (typeof repo === "string") return { error: repo, values };

  const { email, password } = parsed.data;
  const allowed =
    (await rateLimit(`login:ip:${ip}`, 30, 15 * 60)) &&
    (await rateLimit(`login:email:${email}`, 10, 15 * 60));
  if (!allowed) return { error: TOO_MANY, values };

  const user = await repo.findUserByEmail(email);
  const ok = user?.passwordHash
    ? await verifyPassword(password, user.passwordHash)
    : await burnPasswordCheck(password);

  if (!user || !ok) return { error: "ელფოსტა ან პაროლი არასწორია", values };
  if (user.status === "banned") return { error: "ეს ანგარიში დაბლოკილია", values };

  await createSession(user);
  redirect(safeNext(raw.next, "/account"));
}

// ─── Logout ──────────────────────────────────────────────────────────────────

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

// ─── Forgot / reset password ─────────────────────────────────────────────────

const RESET_SENT =
  "თუ ეს ელფოსტა რეგისტრირებულია, გამოგიგზავნეთ ბმული პაროლის აღსადგენად. შეამოწმე ფოსტა.";

export async function forgotPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const values = { email: raw.email ?? "" };

  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };

  const repo = await repoOrError();
  if (typeof repo === "string") return { error: repo, values };

  const { email } = parsed.data;
  const allowed =
    (await rateLimit(`forgot:ip:${await clientIp()}`, 10, 60 * 60)) &&
    (await rateLimit(`forgot:email:${email}`, 3, 60 * 60));
  if (!allowed) return { error: TOO_MANY, values };

  // Same response whether or not the account exists (no user enumeration).
  const user = await repo.findUserByEmail(email);
  if (user && user.status === "active") {
    try {
      const token = await createOneTimeToken(user.id, "reset_password", PASSWORD_RESET_TTL_SECONDS);
      const link = `${env().APP_URL}/reset-password?token=${token}`;
      await sendEmail({ to: user.email, ...resetPasswordTemplate(user.name, link) });
    } catch (err) {
      console.error("[auth] reset email failed:", err);
    }
  }
  return { success: RESET_SENT };
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;

  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };

  const repo = await repoOrError();
  if (typeof repo === "string") return { error: repo };

  const userId = await consumeOneTimeToken(parsed.data.token, "reset_password");
  if (!userId) return { error: "ბმული არასწორია ან ვადა გაუვიდა. მოითხოვე ახალი." };

  // Clicking the emailed link also proves ownership of the address.
  const user = await repo.updateUser(userId, {
    passwordHash: await hashPassword(parsed.data.password),
    emailVerified: true,
  });
  if (!user) return { error: GENERIC };

  // Sign out everywhere (in case the old password was compromised), then sign in here.
  await revokeAllSessions(user.id);
  await createSession(user);
  redirect("/account?reset=1");
}

// ─── Email verification ──────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature required by useActionState
export async function resendVerificationAction(_prev: FormState): Promise<FormState> {
  const repo = await repoOrError();
  if (typeof repo === "string") return { error: repo };

  const current = await getCurrentUser();
  if (!current) redirect("/login?next=/account");
  if (current.emailVerified) return { success: "ელფოსტა უკვე დადასტურებულია." };

  if (!(await rateLimit(`verify-resend:${current.id}`, 3, 60 * 60))) return { error: TOO_MANY };

  try {
    await sendVerificationEmail(current);
  } catch (err) {
    console.error("[auth] resend verification failed:", err);
    return { error: GENERIC };
  }
  return { success: `დადასტურების ბმული გაიგზავნა: ${current.email}` };
}
