"use server";

import { redirect } from "next/navigation";
import { connectDB, isDbConfigured } from "@/lib/db";
import { env } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email/send";
import { resetPasswordTemplate, verifyEmailTemplate } from "@/lib/email/templates";
import {
  fieldErrorsOf,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type FormState,
} from "@/lib/validation/auth";
import { User } from "@/models/User";
import { EMAIL_VERIFY_TTL_SECONDS, PASSWORD_RESET_TTL_SECONDS, safeNext } from "./config";
import { burnPasswordCheck, hashPassword, verifyPassword } from "./crypto";
import { consumeOneTimeToken, createOneTimeToken } from "./one-time-tokens";
import { createSession, destroySession, getCurrentUser, revokeAllSessions } from "./session";

const TOO_MANY = "ძალიან ბევრი მცდელობა. სცადე რამდენიმე წუთში.";
const DB_DOWN = "სერვისი დროებით მიუწვდომელია. სცადე მოგვიანებით.";
const GENERIC = "რაღაც შეცდა. სცადე თავიდან.";

async function ready(): Promise<string | null> {
  if (!isDbConfigured()) return DB_DOWN;
  try {
    await connectDB();
    return null;
  } catch (err) {
    console.error("[auth] DB connection failed:", err);
    return DB_DOWN;
  }
}

async function sendVerificationEmail(user: { _id: unknown; name: string; email: string }) {
  const token = await createOneTimeToken(String(user._id), "verify_email", EMAIL_VERIFY_TTL_SECONDS);
  const link = `${env().APP_URL}/api/auth/verify-email?token=${token}`;
  await sendEmail({ to: user.email, ...verifyEmailTemplate(user.name, link) });
}

// ─── Register ────────────────────────────────────────────────────────────────

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const values = { name: raw.name ?? "", email: raw.email ?? "" };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };

  const notReady = await ready();
  if (notReady) return { error: notReady, values };

  if (!(await rateLimit(`register:${await clientIp()}`, 5, 60 * 60))) {
    return { error: TOO_MANY, values };
  }

  const { name, email, password } = parsed.data;
  if (await User.exists({ email })) {
    return { fieldErrors: { email: ["ეს ელფოსტა უკვე რეგისტრირებულია"] }, values };
  }

  let user;
  try {
    user = await User.create({ name, email, passwordHash: await hashPassword(password) });
  } catch (err) {
    // Unique-index race: two sign-ups with the same email at once.
    if ((err as { code?: number }).code === 11000) {
      return { fieldErrors: { email: ["ეს ელფოსტა უკვე რეგისტრირებულია"] }, values };
    }
    console.error("[auth] register failed:", err);
    return { error: GENERIC, values };
  }

  try {
    await sendVerificationEmail(user);
  } catch (err) {
    // Account exists; the user can resend from /account.
    console.error("[auth] verification email failed:", err);
  }

  await createSession({ _id: user._id, role: user.role, name: user.name, emailVerified: false });
  redirect(safeNext(raw.next, "/account?welcome=1"));
}

// ─── Login ───────────────────────────────────────────────────────────────────

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const values = { email: raw.email ?? "" };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };

  const notReady = await ready();
  if (notReady) return { error: notReady, values };

  const { email, password } = parsed.data;
  const ip = await clientIp();
  const allowed =
    (await rateLimit(`login:ip:${ip}`, 30, 15 * 60)) &&
    (await rateLimit(`login:email:${email}`, 10, 15 * 60));
  if (!allowed) return { error: TOO_MANY, values };

  const user = await User.findOne({ email }).select("+passwordHash name role emailVerified status").lean();

  const ok = user?.passwordHash
    ? await verifyPassword(password, user.passwordHash)
    : await burnPasswordCheck(password);

  if (!user || !ok) return { error: "ელფოსტა ან პაროლი არასწორია", values };
  if (user.status === "banned") return { error: "ეს ანგარიში დაბლოკილია", values };

  await createSession({
    _id: user._id,
    role: user.role,
    name: user.name,
    emailVerified: user.emailVerified,
  });
  redirect(safeNext(raw.next, user.role === "admin" ? "/admin" : "/account"));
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

  const notReady = await ready();
  if (notReady) return { error: notReady, values };

  const { email } = parsed.data;
  const allowed =
    (await rateLimit(`forgot:ip:${await clientIp()}`, 10, 60 * 60)) &&
    (await rateLimit(`forgot:email:${email}`, 3, 60 * 60));
  if (!allowed) return { error: TOO_MANY, values };

  // Same response whether or not the account exists (no user enumeration).
  const user = await User.findOne({ email, status: "active" }).select("name email").lean();
  if (user) {
    try {
      const token = await createOneTimeToken(user._id, "reset_password", PASSWORD_RESET_TTL_SECONDS);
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

  const notReady = await ready();
  if (notReady) return { error: notReady };

  const userId = await consumeOneTimeToken(parsed.data.token, "reset_password");
  if (!userId) return { error: "ბმული არასწორია ან ვადა გაუვიდა. მოითხოვე ახალი." };

  // Clicking the emailed link also proves ownership of the address.
  const user = await User.findOneAndUpdate(
    { _id: userId, status: "active" },
    { $set: { passwordHash: await hashPassword(parsed.data.password), emailVerified: true } },
    { returnDocument: "after", lean: true },
  );
  if (!user) return { error: GENERIC };

  // Sign out everywhere (in case the old password was compromised), then sign in here.
  await revokeAllSessions(user._id);
  await createSession(user);
  redirect("/account?reset=1");
}

// ─── Email verification ──────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature required by useActionState
export async function resendVerificationAction(_prev: FormState): Promise<FormState> {
  const notReady = await ready();
  if (notReady) return { error: notReady };

  const current = await getCurrentUser();
  if (!current) redirect("/login?next=/account");
  if (current.emailVerified) return { success: "ელფოსტა უკვე დადასტურებულია." };

  if (!(await rateLimit(`verify-resend:${current.id}`, 3, 60 * 60))) return { error: TOO_MANY };

  try {
    await sendVerificationEmail({ _id: current.id, name: current.name, email: current.email });
  } catch (err) {
    console.error("[auth] resend verification failed:", err);
    return { error: GENERIC };
  }
  return { success: `დადასტურების ბმული გაიგზავნა: ${current.email}` };
}
