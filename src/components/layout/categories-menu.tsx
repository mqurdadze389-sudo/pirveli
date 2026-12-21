import { connection } from "next/server";
import { getRepo } from "@/lib/repos";
import { getSessionClaims } from "@/lib/auth/session";
import { SearchForm } from "./search-form";
import { MobileNav, MobileNavFallback } from "./mobile-nav";

/** Desktop search with a category picker. Reads the DB, so render it inside <Suspense fallback={<SearchForm />}>. */
export async function DesktopSearch() {
  await connection();
  const categories = await (await getRepo()).listCategories();
  return <SearchForm categories={categories} />;
}

/** Mobile menu with categories + session. Render inside <Suspense fallback={<MobileNavFallback />}>. */
export async function MobileNavLoader() {
  await connection();
  const [categories, claims] = await Promise.all([
    getRepo().then((repo) => repo.listCategories()),
    getSessionClaims(),
  ]);
  return <MobileNav categories={categories} user={claims ? { name: claims.name } : null} />;
}

export { MobileNavFallback };
