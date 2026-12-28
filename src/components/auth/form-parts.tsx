"use client";

import { useFormStatus } from "react-dom";
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field as FieldRoot, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { t } from "@/i18n/ka";
import { cn } from "@/lib/utils";

type FieldProps = React.ComponentProps<typeof Input> & {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
};

/** Labeled input with server-side error messages wired up for screen readers. */
export function Field({ label, name, errors, hint, id, ...props }: FieldProps) {
  const inputId = id ?? name;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const hasError = Boolean(errors?.length);
  return (
    <FieldRoot data-invalid={hasError || undefined}>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <Input
        id={inputId}
        name={name}
        aria-invalid={hasError || undefined}
        aria-describedby={cn(hasError && errorId, hint && hintId) || undefined}
        {...props}
      />
      {hint && !hasError && (
        <FieldDescription id={hintId}>{hint}</FieldDescription>
      )}
      {hasError && (
        <FieldError id={errorId}>{errors![0]}</FieldError>
      )}
    </FieldRoot>
  );
}

export function SubmitButton({ children, disabled }: { children: React.ReactNode; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending || disabled}>
      {pending ? t.auth.submitting : children}
    </Button>
  );
}

export function FormMessage({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  const Icon = error ? CircleAlertIcon : CircleCheckIcon;
  return (
    <Alert variant={error ? "destructive" : "success"} role={error ? "alert" : "status"}>
      <Icon />
      <AlertDescription>{error ?? success}</AlertDescription>
    </Alert>
  );
}
