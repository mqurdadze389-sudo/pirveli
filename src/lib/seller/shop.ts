import "server-only";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getRepo } from "@/lib/repos";

/** For merchant pages: the signed-in user's shop, or a redirect to open one. */
export async function requireShop(nextPath: string) {
  const user = await requireUser(nextPath);
  const repo = await getRepo();
  const shop = await repo.getOwnShop(user.id);
  if (!shop) redirect("/sell/new");
  return { shop, repo };
}
