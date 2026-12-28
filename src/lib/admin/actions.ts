"use server";

import { redirect } from "next/navigation";
import { t } from "@/i18n/ka";
import { getActionUser } from "@/lib/auth/session";
import type { FormState } from "@/lib/validation/auth";
import { editableFields, findCollection } from "./collections";
import { deleteRecord, saveRecord } from "./records";

async function actionAdmin() {
  const user = await getActionUser();
  return user?.role === "admin" && user.status === "active" ? user : null;
}

/** Creates a record, or updates the one with the given id. */
export async function saveRecordAction(
  slug: string,
  id: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const c = findCollection(slug);
  const fields = c ? editableFields(c) : [];
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : undefined;
  };
  const read = (keep: typeof fields) =>
    Object.fromEntries(keep.map((f) => [f.path, text(f.path)]).filter((e): e is [string, string] => e[1] !== undefined));
  // Echoed back to the form after an error, so passwords and secrets stay out.
  const values = read(fields.filter((f) => f.kind !== "password" && f.kind !== "secret"));

  let savedId: string;
  try {
    const admin = await actionAdmin();
    if (!admin) return { error: t.admin.errors.signedOut, values };
    if (!c) return { error: t.admin.errors.notFound };
    const result = await saveRecord(c, id, read(fields), admin, text("_version") ?? "");
    if (!("id" in result)) return { ...result, values };
    savedId = result.id;
  } catch (err) {
    console.error("[admin]", err);
    return { error: t.admin.errors.generic, values };
  }
  redirect(`/admin/${slug}/${savedId}?saved=1`);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- useActionState passes the previous state
export async function deleteRecordAction(slug: string, id: string, _prev: FormState): Promise<FormState> {
  try {
    const admin = await actionAdmin();
    if (!admin) return { error: t.admin.errors.signedOut };
    const c = findCollection(slug);
    if (!c) return { error: t.admin.errors.notFound };
    const error = await deleteRecord(c, id, admin);
    if (error) return { error };
  } catch (err) {
    console.error("[admin]", err);
    return { error: t.admin.errors.generic };
  }
  redirect(`/admin/${slug}?deleted=1`);
}
