import { z } from "zod";

/** Shared by server actions (authoritative) and forms. Messages are in Georgian. */

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "შეიყვანე სწორი ელფოსტა" }));

export const password = z
  .string()
  .min(8, { error: "პაროლი უნდა შედგებოდეს მინიმუმ 8 სიმბოლოსგან" })
  .max(128, { error: "პაროლი ძალიან გრძელია" })
  .regex(/[A-Za-zა-ჰ]/, { error: "პაროლი უნდა შეიცავდეს ასოს" })
  .regex(/\d/, { error: "პაროლი უნდა შეიცავდეს ციფრს" });

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: "სახელი ძალიან მოკლეა" })
      .max(80, { error: "სახელი ძალიან გრძელია" }),
    email,
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    error: "პაროლები არ ემთხვევა",
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "შეიყვანე პაროლი" }).max(128),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1).max(200),
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    error: "პაროლები არ ემთხვევა",
  });

/** Returned by every auth action to its form (via useActionState). */
export type FormState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Echo non-secret inputs back so the form keeps them after an error. */
  values?: Record<string, string>;
};

export function fieldErrorsOf(error: z.ZodError): FormState["fieldErrors"] {
  return z.flattenError(error).fieldErrors as FormState["fieldErrors"];
}
