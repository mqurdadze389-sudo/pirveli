import { connection } from "next/server";
import { getRepo } from "@/lib/repos";
import { getSessionClaims } from "@/lib/auth/session";
import { SearchForm } from "./search-form";
import { MobileNav, MobileNavFallback } from "./mobile-nav";

/** Categories for the header; empty if the database is unreachable, so the header still renders. */
async function categoriesOrNone() {
  try {
    return await (await getRepo()).listCategories();
  } catch (err) {
    console.error("[header] categories unavailable:", err);
    return [];
  }
}

/** Desktop search with a category picker. Reads the DB, so render it inside <Suspense fallback={<SearchForm />}>. */
export async function DesktopSearch() {
  await connection();
  const categories = await categoriesOrNone();
  return <SearchForm categories={categories} />;
}

/** Mobile menu with categories + session. Render inside <Suspense fallback={<MobileNavFallback />}>. */
export async function MobileNavLoader() {
  await connection();
  const [categories, claims] = await Promise.all([
    categoriesOrNone(),
    getSessionClaims(),
  ]);
  return <MobileNav categories={categories} user={claims ? { name: claims.name, role: claims.role } : null} />;
}

export { MobileNavFallback };
