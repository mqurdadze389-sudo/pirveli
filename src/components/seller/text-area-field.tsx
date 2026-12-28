import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

/** Labeled textarea, the multi-line twin of the auth forms' Field. */
export function TextAreaField({
  label,
  name,
  errors,
  ...props
}: React.ComponentProps<typeof Textarea> & { label: string; name: string; errors?: string[] }) {
  const invalid = Boolean(errors?.length) || undefined;
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Textarea id={name} name={name} aria-invalid={invalid} aria-describedby={invalid && `${name}-error`} {...props} />
      {invalid && <FieldError id={`${name}-error`}>{errors![0]}</FieldError>}
    </Field>
  );
}
