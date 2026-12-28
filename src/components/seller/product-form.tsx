"use client";

import { useActionState, useState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { Field as FieldRoot, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { t } from "@/i18n/ka";
import { tetriToGel } from "@/lib/money";
import type { HomeCategory, SellerProduct } from "@/lib/repos/types";
import { saveProductAction } from "@/lib/seller/actions";
import { ImageUploader } from "./image-uploader";
import { TextAreaField } from "./text-area-field";

export function ProductForm({ categories, product }: { categories: HomeCategory[]; product?: SellerProduct }) {
  const [state, action] = useActionState(saveProductAction, {});
  const [busy, setBusy] = useState(false);
  // Controlled, because React resets uncontrolled fields after the action runs.
  const [categoryId, setCategoryId] = useState<string | null>(product?.categoryId ?? null);
  const { values, fieldErrors } = state;
  return (
    <form action={action} className="grid gap-7">
      <FormMessage error={state.error} />
      {product && <Input type="hidden" name="id" value={product.id} readOnly />}
      <ImageUploader
        name="images"
        label={t.seller.photos}
        hint={t.seller.photosHint}
        max={10}
        initial={product?.images ?? []}
        errors={fieldErrors?.images}
        onBusyChange={setBusy}
      />
      <Field
        label={t.seller.productTitle}
        name="title"
        required
        maxLength={140}
        defaultValue={values?.title ?? product?.title}
        errors={fieldErrors?.title}
      />
      <FieldRoot data-invalid={Boolean(fieldErrors?.categoryId) || undefined}>
        <FieldLabel htmlFor="categoryId">{t.product.category}</FieldLabel>
        <Select
          name="categoryId"
          items={categories.map((c) => ({ value: c.id, label: c.name }))}
          value={categoryId}
          onValueChange={setCategoryId}
        >
          <SelectTrigger id="categoryId" className="w-full" aria-invalid={Boolean(fieldErrors?.categoryId) || undefined}>
            <SelectValue placeholder={t.home.categoriesTitle} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {fieldErrors?.categoryId && <FieldError>{fieldErrors.categoryId[0]}</FieldError>}
      </FieldRoot>
      <TextAreaField
        label={t.product.description}
        name="description"
        maxLength={5000}
        defaultValue={values?.description ?? product?.description}
        errors={fieldErrors?.description}
      />
      <div className="grid gap-7 sm:grid-cols-2">
        <Field
          label={t.seller.price}
          name="price"
          inputMode="decimal"
          required
          defaultValue={values?.price ?? (product && tetriToGel(product.price))}
          errors={fieldErrors?.price}
        />
        <Field
          label={t.seller.stock}
          name="stock"
          inputMode="numeric"
          hint={t.seller.stockHint}
          defaultValue={values?.stock ?? product?.stock ?? ""}
          errors={fieldErrors?.stock}
        />
      </div>
      <SubmitButton disabled={busy}>{product ? t.common.save : t.seller.addProduct}</SubmitButton>
    </form>
  );
}
