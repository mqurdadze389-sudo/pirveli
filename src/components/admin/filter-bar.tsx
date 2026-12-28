"use client";

import Form from "next/form";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { t } from "@/i18n/ka";
import type { FormField } from "@/lib/admin/types";

/** The table's filters, kept in the URL. Give it a key made from the params, so clearing them resets the inputs. */
export function FilterBar({
  basePath,
  fields,
  params,
  searchable,
}: {
  basePath: string;
  fields: FormField[];
  params: Record<string, string>;
  searchable: boolean;
}) {
  return (
    <Card size="sm">
      <CardContent>
        <Form action={basePath} className="grid items-end gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {searchable && (
            <Field>
              <FieldLabel htmlFor="filter-q">{t.common.search}</FieldLabel>
              <Input id="filter-q" name="q" type="search" defaultValue={params.q} />
            </Field>
          )}
          {fields.map((f) => (
            <FilterField key={f.path} field={f} params={params} />
          ))}
          <div className="col-span-full flex flex-wrap gap-3">
            <Button type="submit">{t.admin.filter}</Button>
            <Link href={basePath} className={buttonVariants({ variant: "outline" })}>
              {t.admin.clear}
            </Link>
          </div>
        </Form>
      </CardContent>
    </Card>
  );
}

function FilterField({ field, params }: { field: FormField; params: Record<string, string> }) {
  const { path, kind, label, hint } = field;
  const id = `filter-${path}`;

  if (field.choices) {
    const items = [{ value: null, label: t.admin.any }, ...field.choices];
    return (
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Select name={path} items={items} defaultValue={params[path] || null}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {items.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
    );
  }

  if (kind === "date" || kind === "number" || kind === "money") {
    const ends = kind === "date" ? ["from", "to"] : ["min", "max"];
    return (
      <Field>
        <FieldLabel htmlFor={`${id}-${ends[0]}`}>{label}</FieldLabel>
        <div className="grid grid-cols-2 gap-2">
          {ends.map((end, i) => {
            const name = `${path}.${end}`;
            const side = i ? t.admin.to : t.admin.from;
            return (
              <Input
                key={end}
                id={`${id}-${end}`}
                name={name}
                type={kind === "date" ? "date" : "text"}
                inputMode={kind === "date" ? undefined : "decimal"}
                placeholder={side}
                aria-label={`${label}: ${side}`}
                defaultValue={params[name]}
              />
            );
          })}
        </div>
      </Field>
    );
  }

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} name={path} placeholder={hint} defaultValue={params[path]} />
    </Field>
  );
}
