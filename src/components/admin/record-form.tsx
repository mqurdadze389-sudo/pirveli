"use client";

import { useActionState, useState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { ImageUploader } from "@/components/seller/image-uploader";
import { TextAreaField } from "@/components/seller/text-area-field";
import { Field as FieldRoot, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { t } from "@/i18n/ka";
import { saveRecordAction } from "@/lib/admin/actions";
import type { FormField } from "@/lib/admin/types";

/** Creates a record, or edits the one with this id. `version` lets the server refuse to overwrite newer changes. */
export function RecordForm({
  slug,
  id,
  version,
  fields,
}: {
  slug: string;
  id: string | null;
  version: string;
  fields: FormField[];
}) {
  const [state, action] = useActionState(saveRecordAction.bind(null, slug, id), {});
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  return (
    <form action={action} className="grid gap-7">
      <Input type="hidden" name="_version" value={version} readOnly />
      {fields.map((field) => (
        <RecordField
          key={field.path}
          field={field}
          editing={id !== null}
          value={state.values?.[field.path] ?? field.value}
          errors={state.fieldErrors?.[field.path]}
          onBusyChange={(busy) => setUploading((all) => ({ ...all, [field.path]: busy }))}
        />
      ))}
      <FormMessage error={state.error} />
      <SubmitButton disabled={Object.values(uploading).some(Boolean)}>{id ? t.common.save : t.admin.create}</SubmitButton>
    </form>
  );
}

function RecordField({
  field,
  editing,
  value,
  errors,
  onBusyChange,
}: {
  field: FormField;
  editing: boolean;
  value: string;
  errors?: string[];
  onBusyChange: (busy: boolean) => void;
}) {
  const { path: name, kind, hint } = field;
  // A stored secret is never sent to the browser, so while editing its input is empty and may stay so.
  const required = field.required && !(editing && (kind === "secret" || kind === "password"));
  const label = required ? `${field.label} *` : field.label;
  const common = { name, label, errors, required, defaultValue: value };

  switch (kind) {
    case "images":
      return (
        <ImageUploader
          name={name}
          label={label}
          hint={hint ?? ""}
          max={field.max}
          initial={field.images ?? []}
          errors={errors}
          wide={name === "banner"}
          onBusyChange={onBusyChange}
        />
      );
    case "enum":
    case "boolean":
    case "category":
      return <ChoiceField field={field} label={label} errors={errors} />;
    case "longtext":
    case "json":
    case "refs": {
      const described = errors?.length ? `${name}-error` : hint && `${name}-hint`;
      return (
        <div className="grid gap-2">
          <TextAreaField
            {...common}
            aria-describedby={described || undefined}
            spellCheck={kind === "longtext"}
            className={kind === "json" ? "font-mono" : undefined}
          />
          {hint && !errors?.length && <FieldDescription id={`${name}-hint`}>{hint}</FieldDescription>}
        </div>
      );
    }
    case "date":
      return <Field {...common} hint={hint} type="datetime-local" step={1} />;
    case "number":
    case "money":
      return <Field {...common} hint={hint} inputMode="decimal" />;
    case "password":
      return <Field {...common} hint={hint} type="password" autoComplete="new-password" />;
    default:
      return <Field {...common} hint={hint} autoComplete="off" />;
  }
}

function ChoiceField({ field, label, errors }: { field: FormField; label: string; errors?: string[] }) {
  const { path: name, hint, required } = field;
  // Controlled, because React resets uncontrolled fields after the action runs.
  const [value, setValue] = useState<string | null>(field.value || null);
  const choices = [...(required ? [] : [{ value: null, label: t.admin.none }]), ...(field.choices ?? [])];
  const invalid = Boolean(errors?.length) || undefined;
  return (
    <FieldRoot data-invalid={invalid}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Select name={name} items={choices} value={value} onValueChange={setValue}>
        <SelectTrigger
          id={name}
          className="w-full"
          aria-invalid={invalid}
          aria-describedby={invalid ? `${name}-error` : hint && `${name}-hint`}
        >
          <SelectValue placeholder={t.admin.none} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {choices.map((c) => (
              <SelectItem key={c.value ?? ""} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {hint && !invalid && <FieldDescription id={`${name}-hint`}>{hint}</FieldDescription>}
      {invalid && <FieldError id={`${name}-error`}>{errors![0]}</FieldError>}
    </FieldRoot>
  );
}
