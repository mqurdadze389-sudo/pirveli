"use client";

import { useActionState, useState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { t } from "@/i18n/ka";
import { tetriToGel } from "@/lib/money";
import type { SellerShop } from "@/lib/repos/types";
import { openShopAction, saveShopAction } from "@/lib/seller/actions";
import { ImageUploader } from "./image-uploader";
import { TextAreaField } from "./text-area-field";

/** Opens a shop, or edits `shop`. Photos come after opening, since only shop owners may upload. */
export function ShopForm({ shop }: { shop?: SellerShop }) {
  const [state, action] = useActionState(shop ? saveShopAction : openShopAction, {});
  const [logoBusy, setLogoBusy] = useState(false);
  const [bannerBusy, setBannerBusy] = useState(false);
  const { values, fieldErrors } = state;
  return (
    <form action={action} className="grid gap-7">
      <FormMessage error={state.error} />
      {shop && (
        <>
          <ImageUploader
            name="logo"
            label={t.seller.logo}
            hint={t.seller.logoHint}
            initial={shop.logo ? [shop.logo] : []}
            onBusyChange={setLogoBusy}
          />
          <ImageUploader
            name="banner"
            label={t.seller.banner}
            hint={t.seller.bannerHint}
            initial={shop.banner ? [shop.banner] : []}
            onBusyChange={setBannerBusy}
            wide
          />
        </>
      )}
      <Field
        label={t.seller.shopName}
        name="name"
        required
        maxLength={80}
        defaultValue={values?.name ?? shop?.name}
        errors={fieldErrors?.name}
      />
      <TextAreaField
        label={t.seller.bio}
        name="bio"
        maxLength={2000}
        defaultValue={values?.bio ?? shop?.bio}
        errors={fieldErrors?.bio}
      />
      <div className="grid gap-7 sm:grid-cols-2">
        <Field
          label={t.seller.shippingTbilisi}
          name="tbilisi"
          inputMode="decimal"
          required
          defaultValue={values?.tbilisi ?? (shop && tetriToGel(shop.shipping.tbilisi))}
          errors={fieldErrors?.tbilisi}
        />
        <Field
          label={t.seller.shippingRegions}
          name="regions"
          inputMode="decimal"
          required
          defaultValue={values?.regions ?? (shop && tetriToGel(shop.shipping.regions))}
          errors={fieldErrors?.regions}
        />
      </div>
      <Field
        label={t.seller.processingDays}
        name="processingDays"
        inputMode="numeric"
        required
        defaultValue={values?.processingDays ?? shop?.shipping.processingDays ?? 3}
        errors={fieldErrors?.processingDays}
      />
      <SubmitButton disabled={logoBusy || bannerBusy}>{shop ? t.common.save : t.nav.openShop}</SubmitButton>
    </form>
  );
}
