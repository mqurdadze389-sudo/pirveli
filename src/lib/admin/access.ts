import "server-only";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/session";
import { findCollection, type AdminCollection } from "./collections";

/** For admin pages: the collection in the URL, once the visitor is known to be an admin. */
export async function adminCollection(slug: string, path: string): Promise<AdminCollection> {
  await requireRole(["admin"], path);
  return findCollection(slug) ?? notFound();
}
