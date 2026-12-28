import "server-only";
import { getActionUser } from "@/lib/auth/session";
import { getRepo, type Repo, type SellerShop, type UserRecord } from "@/lib/repos";

export const SIGNED_OUT = "სესია ამოიწურა. შედი ანგარიშზე თავიდან.";
const NO_SHOP = "ჯერ გახსენი მაღაზია.";
const SHOP_BLOCKED = "შენი მაღაზია შეჩერებულია, ამიტომ ცვლილება ვერ შეინახება.";

type Merchant = { user: UserRecord; shop: SellerShop; repo: Repo };

/** The permission check behind every upload and edit: signed in, with a shop that isn't rejected or suspended. */
export async function merchantOrError(signedIn?: UserRecord | null): Promise<Merchant | string> {
  const user = signedIn ?? (await getActionUser());
  if (!user) return SIGNED_OUT;
  const repo = await getRepo();
  const shop = await repo.getOwnShop(user.id);
  if (!shop) return NO_SHOP;
  if (shop.status !== "pending" && shop.status !== "approved") return SHOP_BLOCKED;
  return { user, shop, repo };
}
