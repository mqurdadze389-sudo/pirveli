import type { Metadata } from "next";
import { ProductForm } from "@/components/seller/product-form";
import { SellerFormPage } from "@/components/seller/seller-page";
import { t } from "@/i18n/ka";
import { requireShop } from "@/lib/seller/shop";

export const metadata: Metadata = { title: t.seller.addProduct };

export default function NewProductPage() {
  return (
    <SellerFormPage title={t.seller.addProduct}>
      <Body />
    </SellerFormPage>
  );
}

async function Body() {
  const { repo } = await requireShop("/seller/products/new");
  return <ProductForm categories={await repo.listCategories()} />;
}
