"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resendVerificationAction,
  resetPasswordAction,
} from "@/lib/auth/actions";
import type { FormState } from "@/lib/validation/auth";
import { t } from "@/i18n/ka";
import { Field, FormMessage, SubmitButton } from "./form-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: FormState = {};

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, initial);
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage error={state.error} />
      {next && <Input type="hidden" name="next" value={next} />}
      <Field
        label={t.auth.email}
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <div className="grid gap-1">
        <Field
          label={t.auth.password}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          errors={state.fieldErrors?.password}
        />
        <Link href="/forgot-password" className="inline-flex min-h-11 items-center justify-self-end text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          {t.auth.forgotPassword}
        </Link>
      </div>
      <SubmitButton>{t.auth.submitLogin}</SubmitButton>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action] = useActionState(registerAction, initial);
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage error={state.error} />
      {next && <Input type="hidden" name="next" value={next} />}
      <Field
        label={t.auth.name}
        name="name"
        autoComplete="name"
        required
        defaultValue={state.values?.name}
        errors={state.fieldErrors?.name}
      />
      <Field
        label={t.auth.email}
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <Field
        label={t.auth.password}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint={t.auth.passwordHint}
        errors={state.fieldErrors?.password}
      />
      <Field
        label={t.auth.confirmPassword}
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton>{t.auth.submitRegister}</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, initial);
  if (state.success) return <FormMessage success={state.success} />;
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage error={state.error} />
      <Field
        label={t.auth.email}
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <SubmitButton>{t.auth.sendLink}</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, initial);
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage error={state.error} />
      <Input type="hidden" name="token" value={token} />
      <Field
        label={t.auth.newPassword}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint={t.auth.passwordHint}
        errors={state.fieldErrors?.password}
      />
      <Field
        label={t.auth.confirmPassword}
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <SubmitButton>{t.auth.resetSubmit}</SubmitButton>
    </form>
  );
}

export function ResendVerificationForm() {
  const [state, action, pending] = useActionState(resendVerificationAction, initial);
  return (
    <form action={action} className="grid gap-2">
      {(state.error || state.success) && <FormMessage error={state.error} success={state.success} />}
      {!state.success && (
        <Button type="submit" variant="outline" disabled={pending} className="justify-self-start">
          {pending ? t.auth.submitting : t.account.resend}
        </Button>
      )}
    </form>
  );
}
