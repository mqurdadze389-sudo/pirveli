"use server";

import { redirect } from "next/navigation";
import { getActionUser, refreshAccessClaims } from "@/lib/auth/session";
import { deleteImages, resolveImages } from "@/lib/cloudinary";
import { getRepo, type StoredImage } from "@/lib/repos";
import { merchantOrError, SIGNED_OUT } from "@/lib/seller/merchant";
import { fieldErrorsOf, type FormState } from "@/lib/validation/auth";
import { productSchema, shopSchema } from "@/lib/validation/seller";

const GENERIC = "სერვისი დროებით მიუწვდომელია. სცადე მოგვიანებით.";
const BAD_IMAGES = "ფოტოები ვერ შემოწმდა. ატვირთე თავიდან.";

function fail(err: unknown) {
  console.error("[seller]", err);
  return GENERIC;
}

const textValues = (formData: FormData) =>
  Object.fromEntries([...formData].filter((e): e is [string, string] => typeof e[1] === "string"));

const removed = (before: StoredImage[], after: StoredImage[]) =>
  before.filter((b) => !after.some((a) => a.publicId === b.publicId));

export async function openShopAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = textValues(formData);
  const parsed = shopSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };
  const { name, bio, ...shipping } = parsed.data;
  try {
    const user = await getActionUser();
    if (!user) return { error: SIGNED_OUT, values };
    await (await getRepo()).openShop(user.id, { name, bio, shipping });
    await refreshAccessClaims({ ...user, role: user.role === "buyer" ? "seller" : user.role });
  } catch (err) {
    return { error: fail(err), values };
  }
  redirect("/seller/shop?opened=1");
}

export async function saveShopAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = textValues(formData);
  const parsed = shopSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };
  const { name, bio, ...shipping } = parsed.data;
  try {
    const merchant = await merchantOrError();
    if (typeof merchant === "string") return { error: merchant, values };
    const { user, shop, repo } = merchant;
    const before = [shop.logo, shop.banner].filter((i) => i !== null);
    const logo = resolveImages(values.logo ?? "", user.id, before);
    const banner = resolveImages(values.banner ?? "", user.id, before);
    if (!logo || !banner || logo.length > 1 || banner.length > 1) return { error: BAD_IMAGES, values };
    await repo.updateOwnShop(user.id, { name, bio, shipping, logo: logo[0] ?? null, banner: banner[0] ?? null });
    await deleteImages(removed(before, [...logo, ...banner]));
  } catch (err) {
    return { error: fail(err), values };
  }
  redirect("/seller?saved=1");
}

/** Creates a product, or updates one when the form carries its id. */
export async function saveProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = textValues(formData);
  const parsed = productSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };
  try {
    const merchant = await merchantOrError();
    if (typeof merchant === "string") return { error: merchant, values };
    const { user, shop, repo } = merchant;

    const product = values.id ? await repo.getOwnProduct(shop.id, values.id) : null;
    if (values.id && !product) return { error: "ნივთი ვერ მოიძებნა.", values };
    const before = product?.images ?? [];
    const images = resolveImages(values.images ?? "", user.id, before);
    if (!images) return { error: BAD_IMAGES, values };
    if (images.length === 0) return { fieldErrors: { images: ["დაამატე მინიმუმ ერთი ფოტო"] }, values };
    const categories = await repo.listCategories();
    if (!categories.some((c) => c.id === parsed.data.categoryId)) {
      return { fieldErrors: { categoryId: ["აირჩიე კატეგორია"] }, values };
    }

    const input = { ...parsed.data, images };
    if (product) await repo.updateOwnProduct(shop.id, product.id, input);
    else await repo.createProduct(shop.id, input);
    await deleteImages(removed(before, images));
  } catch (err) {
    return { error: fail(err), values };
  }
  redirect("/seller?saved=1");
}
