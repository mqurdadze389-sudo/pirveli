import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/seller/product-form";
import { SellerFormPage } from "@/components/seller/seller-page";
import { t } from "@/i18n/ka";
import { requireShop } from "@/lib/seller/shop";

export const metadata: Metadata = { title: t.seller.editProduct };

export default function EditProductPage({ params }: PageProps<"/seller/products/[id]">) {
  return (
    <SellerFormPage title={t.seller.editProduct}>
      <Body params={params} />
    </SellerFormPage>
  );
}

async function Body({ params }: Pick<PageProps<"/seller/products/[id]">, "params">) {
  const { id } = await params;
  const { shop, repo } = await requireShop(`/seller/products/${id}`);
  const [product, categories] = await Promise.all([repo.getOwnProduct(shop.id, id), repo.listCategories()]);
  if (!product) notFound();
  return <ProductForm categories={categories} product={product} />;
}
