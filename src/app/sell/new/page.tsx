import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SellerFormPage } from "@/components/seller/seller-page";
import { ShopForm } from "@/components/seller/shop-form";
import { t } from "@/i18n/ka";
import { requireUser } from "@/lib/auth/session";
import { getRepo } from "@/lib/repos";

export const metadata: Metadata = { title: t.nav.openShop };

export default function OpenShopPage() {
  return (
    <SellerFormPage title={t.nav.openShop}>
      <Body />
    </SellerFormPage>
  );
}

async function Body() {
  const user = await requireUser("/sell/new");
  if (await (await getRepo()).getOwnShop(user.id)) redirect("/seller");
  return <ShopForm />;
}
