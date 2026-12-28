import type { Metadata } from "next";
import { FormMessage } from "@/components/auth/form-parts";
import { SellerFormPage } from "@/components/seller/seller-page";
import { ShopForm } from "@/components/seller/shop-form";
import { t } from "@/i18n/ka";
import { firstParam } from "@/lib/search-params";
import { requireShop } from "@/lib/seller/shop";

export const metadata: Metadata = { title: t.seller.editShop };

export default function EditShopPage({ searchParams }: PageProps<"/seller/shop">) {
  return (
    <SellerFormPage title={t.seller.editShop}>
      <Body searchParams={searchParams} />
    </SellerFormPage>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/seller/shop">, "searchParams">) {
  const [{ shop }, sp] = await Promise.all([requireShop("/seller/shop"), searchParams]);
  return (
    <div className="grid gap-7">
      {firstParam(sp.opened) && <FormMessage success={t.seller.opened} />}
      <ShopForm shop={shop} />
    </div>
  );
}
