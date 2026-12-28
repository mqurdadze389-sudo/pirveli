import "server-only";
import { Error as MongooseError } from "mongoose";
import { t } from "@/i18n/ka";
import { hashPassword } from "@/lib/auth/crypto";
import { deleteImages, resolveImages } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import type { StoredImage, UserRecord } from "@/lib/repos/types";
import { firstParam } from "@/lib/search-params";
import { slugify } from "@/lib/slug";
import { forgotPasswordSchema, password as passwordSchema } from "@/lib/validation/auth";
import { Cart, Category, SubOrder, User } from "@/models";
import { AuthToken } from "@/models/AuthToken";
import { COLLECTIONS, editableFields, fieldsOf, findCollection, pickFields, type AdminCollection, type AdminField } from "./collections";
import type { CollectionStats, FormField, ListedRecord, RecordList, SaveResult, Shown } from "./types";
import { formatDate, isId, moneyInput, parseLocal, parseMoney, parseNumber, toLocalInput } from "./values";

const PAGE_SIZE = 25;
const DAY_MS = 24 * 60 * 60 * 1000;
const words = t.admin;

type Row = Record<string, unknown>;
type SearchParams = Record<string, string | string[] | undefined>;

const at = (row: Row, path: string): unknown =>
  path.split(".").reduce<unknown>((value, key) => (value as Row | null | undefined)?.[key], row);

const isHidden = (f: AdminField) => f.kind === "secret" || f.kind === "password";

/** Leaves passwords, tokens and secrets in the database: they are never even loaded for display. */
const withoutSecrets = (c: AdminCollection) =>
  fieldsOf(c).filter(isHidden).map((f) => `-${f.path}`).join(" ");

const valueLabel = (value: unknown): string => {
  if (typeof value === "boolean") return value ? words.yes : words.no;
  if (value === null || value === undefined || value === "") return words.none;
  return (words.values as Record<string, string>)[String(value)] ?? String(value);
};

const titleOf = (c: AdminCollection, row: Row) => String((c.title && at(row, c.title)) || row._id);

const imagesOf = (value: unknown): StoredImage[] =>
  (Array.isArray(value) ? value : value ? [value] : []).map(({ url, publicId }: StoredImage) => ({ url, publicId }));

/** Titles and typeable keys of the records that some rows point at, by id. */
type Refs = Map<string, { title: string; key: string }>;

async function loadRefs(fields: AdminField[], rows: Row[]): Promise<Refs> {
  const wanted = new Map<AdminCollection, Set<string>>();
  for (const f of fields) {
    if (!f.ref || f.kind === "refs") continue;
    const ids = wanted.get(f.ref) ?? new Set();
    for (const row of rows) {
      const id = at(row, f.path);
      if (id) ids.add(String(id));
    }
    wanted.set(f.ref, ids);
  }
  const found = await Promise.all(
    [...wanted].filter(([, ids]) => ids.size).map(async ([c, ids]) => {
      const rows = (await c.model.find({ _id: { $in: [...ids] } }).select([c.title, c.key, "_id"].filter(Boolean).join(" ")).lean()) as Row[];
      return rows.map((r) => [String(r._id), { title: titleOf(c, r), key: String((c.key && at(r, c.key)) || r._id) }] as const);
    }),
  );
  return new Map(found.flat());
}

function show(f: AdminField, row: Row, refs: Refs, detail: boolean): Shown {
  const value = at(row, f.path);
  const shown = (text: string, more?: Partial<Shown>): Shown => ({ path: f.path, label: f.label, text, ...more });
  if (isHidden(f)) return shown(words.secret);
  if (f.kind === "enum" || f.kind === "boolean") return shown(valueLabel(value), { badge: true });
  if (value === null || value === undefined || value === "") return shown(words.none);
  switch (f.kind) {
    case "money":
      return shown(formatPrice(Number(value)));
    case "date":
      return shown(formatDate(value as Date));
    case "images": {
      const images = imagesOf(value).map((i) => i.url);
      return shown(images.length ? String(images.length) : words.none, { images });
    }
    case "tags":
      return shown((value as string[]).join(", ") || words.none);
    case "refs":
      return shown(detail ? (value as unknown[]).join(", ") || words.none : String((value as unknown[]).length));
    case "json": {
      const list = value as unknown[];
      return detail && list.length ? shown(JSON.stringify(list, null, 2), { pre: true }) : shown(String(list.length));
    }
    case "ref":
    case "category": {
      const target = refs.get(String(value));
      return shown(target?.title ?? String(value), target && { href: `/admin/${f.ref!.slug}/${value}` });
    }
    default:
      return shown(String(value));
  }
}

/** A value as the form shows it for editing. */
function inputText(f: AdminField, value: unknown, refs: Refs): string {
  if (isHidden(f) || f.kind === "images" || value === null || value === undefined) return "";
  switch (f.kind) {
    case "money":
      return moneyInput(Number(value));
    case "date":
      return toLocalInput(value as Date);
    case "tags":
    case "refs":
      return (value as unknown[]).join(", ");
    case "json":
      return (value as unknown[]).length ? JSON.stringify(value, null, 2) : "";
    case "ref":
      return refs.get(String(value))?.key ?? String(value);
    default:
      return String(value);
  }
}

async function choicesFor(f: AdminField): Promise<FormField["choices"]> {
  if (f.kind === "boolean") return [true, false].map((v) => ({ value: String(v), label: valueLabel(v) }));
  if (f.kind === "enum") return f.options!.map((v) => ({ value: v, label: valueLabel(v) }));
  if (f.kind !== "category") return undefined;
  const all = await Category.find().sort({ order: 1, name: 1 }).select("name").lean();
  return all.map((c) => ({ value: String(c._id), label: c.name }));
}

function hintFor(f: AdminField): string | undefined {
  switch (f.kind) {
    case "money":
      return words.hints.money;
    case "tags":
      return words.hints.tags;
    case "ref":
      return words.hints.ref(f.ref?.key ? ((words.fields as Record<string, string>)[f.ref.key] ?? f.ref.key) : "ID");
    case "refs":
      return words.hints.refs;
    case "json":
      return words.hints.json(f.inside!.join(", "));
    case "images":
      return words.hints.photos(f.max!);
    case "secret":
      return words.hints.secret;
    case "password":
      return words.hints.password;
  }
}

/** The id of the record an admin named by id or by key (email, slug, number…), or null. */
async function resolveRef(c: AdminCollection, text: string): Promise<string | null> {
  if (isId(text) && (await c.model.exists({ _id: text }))) return text.toLowerCase();
  if (!c.key) return null;
  const found = await c.model.exists({ [c.key]: c.key === "number" || c.key === "key" ? text : text.toLowerCase() });
  return found && String(found._id);
}

async function buildFilter(c: AdminCollection, sp: SearchParams): Promise<Row> {
  const param = (name: string) => firstParam(sp[name])?.trim() ?? "";
  const all: Row[] = [];

  const q = param("q").slice(0, 100);
  if (q) {
    // shortcut: scans the collection without an index, move to Atlas Search past ~100k records.
    const pattern = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const any: Row[] = c.search.map((path) => ({ [path]: pattern }));
    if (isId(q)) any.push({ _id: q });
    all.push(any.length ? { $or: any } : { _id: { $in: [] } });
  }

  for (const f of pickFields(c, c.filters)) {
    if (f.kind === "number" || f.kind === "money") {
      const parse = f.kind === "money" ? parseMoney : parseNumber;
      const [min, max] = [parse(param(`${f.path}.min`)), parse(param(`${f.path}.max`))];
      if (min !== null) all.push({ [f.path]: { $gte: min } });
      if (max !== null) all.push({ [f.path]: { $lte: max } });
    } else if (f.kind === "date") {
      const [from, to] = [parseLocal(param(`${f.path}.from`)), parseLocal(param(`${f.path}.to`))];
      if (from) all.push({ [f.path]: { $gte: from } });
      if (to) all.push({ [f.path]: { $lt: new Date(to.getTime() + DAY_MS) } });
    } else {
      const value = param(f.path);
      if (!value) continue;
      if (f.kind === "ref" || f.kind === "category") {
        const id = await resolveRef(f.ref!, value);
        all.push(id ? { [f.path]: id } : { _id: { $in: [] } });
      } else if (f.kind === "boolean") {
        if (value === "true" || value === "false") all.push({ [f.path]: value === "true" });
      } else if (f.options?.includes(value)) {
        all.push({ [f.path]: value });
      }
    }
  }
  return all.length ? { $and: all } : {};
}

export async function listRecords(c: AdminCollection, sp: SearchParams): Promise<RecordList> {
  await connectDB();
  const filter = await buildFilter(c, sp);
  const total = await c.model.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(firstParam(sp.page))) || 1));
  const found = (await c.model
    .find(filter)
    .sort({ _id: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .select(withoutSecrets(c))
    .lean()) as Row[];
  const fields = pickFields(c, c.columns);
  const refs = await loadRefs(fields, found);
  const rows: ListedRecord[] = found.map((row) => ({
    id: String(row._id),
    title: titleOf(c, row),
    cells: fields.map((f) => show(f, row, refs, false)),
  }));
  return { rows, total, page, pages };
}

export async function filterFields(c: AdminCollection): Promise<FormField[]> {
  await connectDB();
  return Promise.all(
    pickFields(c, c.filters).map(async ({ path, kind, label, ...f }) => ({
      path,
      kind,
      label,
      required: false,
      value: "",
      choices: await choicesFor({ path, kind, label, ...f }),
      hint: kind === "ref" ? hintFor({ path, kind, label, ...f }) : undefined,
    })),
  );
}

async function findRow(c: AdminCollection, id: string): Promise<Row | null> {
  if (!isId(id)) return null;
  await connectDB();
  return (await c.model.findById(id).select(withoutSecrets(c)).lean()) as Row | null;
}

export async function getRecord(c: AdminCollection, id: string): Promise<{ title: string; shown: Shown[] } | null> {
  const row = await findRow(c, id);
  if (!row) return null;
  const fields = fieldsOf(c);
  const refs = await loadRefs(fields, [row]);
  return { title: titleOf(c, row), shown: fields.map((f) => show(f, row, refs, true)) };
}

const versionOf = (row: Row) => (row.updatedAt instanceof Date ? row.updatedAt.toISOString() : "");

/** The form for a record, or for a new one (filled with the schema's defaults) when id is null. */
export async function getForm(
  c: AdminCollection,
  id: string | null,
): Promise<{ title: string; version: string; fields: FormField[] } | null> {
  await connectDB();
  const row = id === null ? (new c.model().toObject({ flattenMaps: true }) as Row) : await findRow(c, id);
  if (!row) return null;
  const fields = editableFields(c);
  const refs = await loadRefs(fields, [row]);
  return {
    title: id === null ? words.newRecord : titleOf(c, row),
    version: versionOf(row),
    fields: await Promise.all(
      fields.map(async (f): Promise<FormField> => {
        const autoSlug = id === null && f.path === "slug" && c.slugFrom;
        return {
          path: f.path,
          kind: f.kind,
          label: f.label,
          hint: autoSlug ? words.hints.auto : hintFor(f),
          // A stored secret may be left blank, which keeps it.
          required: f.required && !autoSlug && !(id !== null && isHidden(f)),
          value: inputText(f, at(row, f.path), refs),
          choices: await choicesFor(f),
          ...(f.kind === "images" && { max: f.max, images: imagesOf(at(row, f.path)) }),
        };
      }),
    ),
  };
}

type Parsed = { value: unknown } | { error: string };

async function parseField(f: AdminField, text: string): Promise<Parsed> {
  const bad = words.errors;
  if (!text) {
    if (f.required) return { error: bad.required };
    return { value: f.kind === "tags" || f.kind === "refs" || f.kind === "json" ? [] : undefined };
  }
  const or = <T,>(value: T | null, error: string): Parsed => (value === null ? { error } : { value });
  switch (f.kind) {
    case "money":
      return or(parseMoney(text), bad.money);
    case "number":
      return or(parseNumber(text), bad.number);
    case "date":
      return or(parseLocal(text), bad.date);
    case "boolean":
      return text === "true" || text === "false" ? { value: text === "true" } : { error: bad.invalid };
    case "ref":
    case "category":
      return or(await resolveRef(f.ref!, text), bad.ref);
    case "refs": {
      const ids = [...new Set(text.split(/[\s,]+/).filter(Boolean))];
      const real = ids.every(isId) && (await f.ref!.model.countDocuments({ _id: { $in: ids } })) === ids.length;
      return real ? { value: ids } : { error: bad.ref };
    }
    case "tags":
      return { value: text.split(",").map((s) => s.trim()).filter(Boolean) };
    case "json":
      try {
        const list: unknown = JSON.parse(text);
        const objects = Array.isArray(list) && list.every((x) => x && typeof x === "object" && !Array.isArray(x));
        return objects ? { value: list } : { error: bad.json };
      } catch {
        return { error: bad.json };
      }
    case "password": {
      const parsed = passwordSchema.safeParse(text);
      return parsed.success ? { value: await hashPassword(text) } : { error: parsed.error.issues[0].message };
    }
    default:
      return { value: text };
  }
}

/** What a rejected save says, on the form fields that caused it. Null for any other error. */
function saveErrors(err: unknown, fields: AdminField[]): Record<string, string[]> | null {
  const owner = (path: string) => fields.find((f) => path === f.path || path.startsWith(`${f.path}.`))?.path ?? path;
  const say = words.errors;
  if (err instanceof MongooseError.ValidationError) {
    const result: Record<string, string[]> = {};
    for (const [path, e] of Object.entries(err.errors)) {
      const props = (e as { properties?: { maxlength?: number; min?: number; max?: number } }).properties;
      const text =
        e.kind === "required" ? say.required
        : e.kind === "maxlength" ? say.maxLength(props!.maxlength!)
        : e.kind === "min" ? say.min(props!.min!)
        : e.kind === "max" ? say.max(props!.max!)
        : say.invalid;
      const field = owner(path);
      // Inside a JSON list, say which entry is wrong.
      (result[field] ??= []).push(field === path ? text : `${path}: ${text}`);
    }
    return result;
  }
  const duplicate = err as { code?: number; keyPattern?: Row };
  if (duplicate.code === 11000) {
    return Object.fromEntries(Object.keys(duplicate.keyPattern ?? {}).map((path) => [owner(path), [say.taken]]));
  }
  return null;
}

/** Creates a record (id null) or updates one. Only fields whose text differs from what is stored are touched. */
export async function saveRecord(
  c: AdminCollection,
  id: string | null,
  values: Record<string, string>,
  admin: UserRecord,
  version: string,
): Promise<SaveResult> {
  await connectDB();
  if (id !== null && !isId(id)) return { error: words.errors.notFound };
  const doc = id === null ? new c.model() : await c.model.findById(id).select(withoutSecrets(c));
  if (!doc) return { error: words.errors.notFound };
  const row = doc.toObject({ flattenMaps: true }) as Row;
  if (id !== null && versionOf(row) !== version) return { error: words.errors.stale };

  const fields = editableFields(c);
  const refs = await loadRefs(fields, [row]);
  const fieldErrors: Record<string, string[]> = {};
  const replaced: StoredImage[] = [];

  for (const f of fields) {
    if (values[f.path] === undefined) continue;
    const text = values[f.path].replace(/\r\n/g, "\n");
    const current = at(row, f.path);

    if (f.kind === "images") {
      const before = imagesOf(current);
      const after = resolveImages(text || "[]", admin.id, before);
      if (!after || after.length > f.max!) fieldErrors[f.path] = [words.errors.photos];
      else if (after.map((i) => i.publicId).join() !== before.map((i) => i.publicId).join()) {
        doc.set(f.path, f.max === 1 ? after[0] : after);
        replaced.push(...before.filter((b) => !after.some((a) => a.publicId === b.publicId)));
      }
      continue;
    }

    const stored = inputText(f, current, refs);
    if (text === stored || (f.kind !== "password" && text.trim() === stored)) continue;
    if (id === null && f.path === "slug" && c.slugFrom && !text.trim()) continue;
    const parsed = await parseField(f, f.kind === "password" ? text : text.trim());
    if ("error" in parsed) {
      fieldErrors[f.path] = [parsed.error];
      continue;
    }
    if (f.ref === c && parsed.value === id && id !== null) {
      fieldErrors[f.path] = [words.errors.invalid];
      continue;
    }
    doc.set(f.path, parsed.value);
    // A new password signs every device out.
    if (f.kind === "password") doc.set("refreshTokens", []);
  }

  if (c.slug === "users") {
    if (id === admin.id && (doc.isModified("role") || doc.isModified("status"))) return { error: words.errors.self };
    if (doc.isModified("email")) {
      const email = forgotPasswordSchema.shape.email.safeParse(doc.get("email"));
      if (!email.success) fieldErrors.email = [email.error.issues[0].message];
    }
  }
  if (id === null && c.slugFrom && !doc.get("slug") && doc.get(c.slugFrom)) {
    doc.set("slug", slugify(String(doc.get(c.slugFrom))));
  }
  if (c.slug === "shops" && doc.isModified("status") && doc.get("status") === "approved" && !doc.isModified("approvedAt")) {
    doc.set("approvedAt", new Date());
  }

  if (Object.keys(fieldErrors).length) return { error: words.errors.check, fieldErrors };
  try {
    await doc.save();
  } catch (err) {
    const errors = saveErrors(err, fields);
    if (!errors) throw err;
    return { error: words.errors.check, fieldErrors: errors };
  }

  if (c.slug === "shops") {
    await User.updateOne({ _id: String(doc.get("owner")), role: "buyer" }, { $set: { role: "seller" } });
  }
  await deleteImages(replaced);
  return { id: String(doc._id) };
}

/** Deletes a record unless others still point at it. Returns why not, or null when it is gone. */
export async function deleteRecord(c: AdminCollection, id: string, admin: UserRecord): Promise<string | null> {
  if (c.slug === "users" && id.toLowerCase() === admin.id) return words.errors.deleteSelf;
  const row = await findRow(c, id);
  if (!row) return words.errors.notFound;

  const uses = await Promise.all(
    (c.usedBy ?? []).map(async ([slug, path]) => ({
      slug,
      count: await findCollection(slug)!.model.countDocuments({ [path]: id }),
    })),
  );
  const blocking = uses.filter((u) => u.count);
  if (blocking.length) {
    return words.errors.inUse(blocking.map((u) => `${words.collections[u.slug]} (${u.count})`).join(", "));
  }

  await c.model.deleteOne({ _id: id });
  if (c.slug === "users") await Promise.all([Cart.deleteMany({ user: id }), AuthToken.deleteMany({ user: id })]);
  if (c.slug === "products") await Cart.updateMany({ "items.product": id }, { $pull: { items: { product: id } } });
  // Past orders still show the product's photo.
  if (c.slug !== "products" || !(await SubOrder.exists({ "items.product": id }))) {
    await deleteImages(fieldsOf(c).filter((f) => f.kind === "images").flatMap((f) => imagesOf(at(row, f.path))));
  }
  return null;
}

type StorageStats = { storageStats: { size: number; nindexes: number } };

export async function collectionStats(): Promise<CollectionStats[]> {
  await connectDB();
  const monthAgo = new Date(Date.now() - 30 * DAY_MS);
  return Promise.all(
    COLLECTIONS.map(async ({ slug, model, groupBy }) => {
      const [total, recent, storage, groups] = await Promise.all([
        model.countDocuments(),
        model.schema.path("createdAt") ? model.countDocuments({ createdAt: { $gte: monthAgo } }) : null,
        // Fails for a collection that does not exist yet, or a database user without the right to ask.
        model.aggregate<StorageStats>([{ $collStats: { storageStats: {} } }]).then((r) => r[0]?.storageStats, () => undefined),
        groupBy
          ? model.aggregate<{ _id: unknown; count: number }>([
              { $group: { _id: `$${groupBy}`, count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
            ])
          : [],
      ]);
      return {
        slug,
        total,
        recent,
        bytes: storage?.size ?? null,
        indexes: storage?.nindexes ?? null,
        groups: groups.map((g) => ({ value: String(g._id), label: valueLabel(g._id), count: g.count })),
      };
    }),
  );
}
