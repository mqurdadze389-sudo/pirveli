import "server-only";
import type { Model, SchemaType } from "mongoose";
import { t } from "@/i18n/ka";
import { Cart, Category, Order, Payout, Product, Settings, Shop, SubOrder, User } from "@/models";
import { AuthToken } from "@/models/AuthToken";
import { RateLimit } from "@/models/RateLimit";

export type AnyModel = Model<Record<string, unknown>>;
export type CollectionSlug = keyof typeof t.admin.collections;

export type AdminCollection = {
  slug: CollectionSlug;
  model: AnyModel;
  /** The field that names a record on screen; none means its id. */
  title?: string;
  /** The unique field an admin can type, besides the id, to point at a record. */
  key?: string;
  /** A new record without a slug gets one made from this field. */
  slugFrom?: string;
  search: string[];
  columns: string[];
  filters: string[];
  /** The field the dashboard counts by. */
  groupBy?: string;
  /** Records elsewhere that would be left pointing at nothing, so they block deletion. */
  usedBy?: [CollectionSlug, path: string][];
};

const any = (model: unknown) => model as AnyModel;

export const COLLECTIONS: AdminCollection[] = [
  {
    slug: "users",
    model: any(User),
    title: "email",
    key: "email",
    search: ["name", "email", "phone"],
    columns: ["email", "name", "role", "status", "emailVerified", "createdAt"],
    filters: ["role", "status", "emailVerified", "createdAt"],
    groupBy: "role",
    usedBy: [["shops", "owner"], ["orders", "user"], ["payouts", "createdBy"], ["suborders", "statusHistory.by"]],
  },
  {
    slug: "shops",
    model: any(Shop),
    title: "name",
    key: "slug",
    slugFrom: "name",
    search: ["name", "slug", "bio"],
    columns: ["name", "slug", "owner", "status", "createdAt"],
    filters: ["status", "owner", "createdAt"],
    groupBy: "status",
    usedBy: [["products", "shop"], ["suborders", "shop"], ["payouts", "shop"]],
  },
  {
    slug: "categories",
    model: any(Category),
    title: "name",
    key: "slug",
    slugFrom: "name",
    search: ["name", "slug"],
    columns: ["name", "slug", "parent", "order", "isActive"],
    filters: ["parent", "isActive", "createdAt"],
    groupBy: "isActive",
    usedBy: [["categories", "parent"], ["products", "category"]],
  },
  {
    slug: "products",
    model: any(Product),
    title: "title",
    key: "slug",
    slugFrom: "title",
    search: ["title", "slug", "tags"],
    columns: ["title", "shop", "category", "price", "stock", "status", "createdAt"],
    filters: ["status", "category", "shop", "price", "stock", "createdAt"],
    groupBy: "status",
  },
  {
    slug: "carts",
    model: any(Cart),
    search: ["guestId"],
    columns: ["_id", "user", "guestId", "items", "expiresAt", "updatedAt"],
    filters: ["user", "expiresAt", "updatedAt"],
  },
  {
    slug: "orders",
    model: any(Order),
    title: "number",
    key: "number",
    search: ["number", "contact.name", "contact.email", "contact.phone", "payment.providerRef"],
    columns: ["number", "contact.name", "grandTotal", "paymentStatus", "shippingAddress.zone", "createdAt"],
    filters: ["paymentStatus", "shippingAddress.zone", "user", "grandTotal", "createdAt"],
    groupBy: "paymentStatus",
    usedBy: [["suborders", "order"]],
  },
  {
    slug: "suborders",
    model: any(SubOrder),
    search: ["items.title", "tracking.code"],
    columns: ["_id", "order", "shop", "itemsTotal", "sellerEarnings", "status", "createdAt"],
    filters: ["status", "shop", "order", "itemsTotal", "createdAt"],
    groupBy: "status",
    usedBy: [["payouts", "subOrders"]],
  },
  {
    slug: "payouts",
    model: any(Payout),
    search: ["reference"],
    columns: ["_id", "shop", "amount", "status", "reference", "paidAt", "createdAt"],
    filters: ["status", "shop", "amount", "paidAt", "createdAt"],
    groupBy: "status",
    usedBy: [["suborders", "payout"]],
  },
  {
    slug: "settings",
    model: any(Settings),
    title: "key",
    key: "key",
    search: ["key", "supportEmail"],
    columns: ["key", "commissionRate", "supportEmail", "updatedAt"],
    filters: ["commissionRate", "updatedAt"],
  },
  {
    slug: "authtokens",
    model: any(AuthToken),
    search: [],
    columns: ["_id", "user", "type", "expiresAt", "createdAt"],
    filters: ["type", "user", "expiresAt", "createdAt"],
    groupBy: "type",
  },
  {
    slug: "ratelimits",
    model: any(RateLimit),
    title: "key",
    key: "key",
    search: ["key"],
    columns: ["key", "count", "expiresAt"],
    filters: ["count", "expiresAt"],
  },
];

export const findCollection = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);

export type FieldKind =
  | "text" | "longtext" | "tags" | "number" | "money" | "boolean" | "enum" | "date"
  | "category" | "ref" | "refs" | "images" | "json" | "secret" | "password";

export type AdminField = {
  path: string;
  kind: FieldKind;
  label: string;
  required: boolean;
  /** enum: the allowed values. */
  options?: string[];
  /** ref and refs: the collection pointed at. */
  ref?: AdminCollection;
  /** images: how many fit. json: the names of the fields inside each entry. */
  max?: number;
  inside?: string[];
};

const MONEY = new Set([
  "price", "shipping.tbilisi", "shipping.regions", "itemsTotal", "shippingTotal", "grandTotal",
  "shippingFee", "commission", "sellerEarnings", "amount",
]);
const LONG_TEXT = new Set(["bio", "description", "rejectionReason"]);
/** Set by Mongoose: shown and filtered on, never edited. */
export const AUTOMATIC = new Set(["_id", "createdAt", "updatedAt"]);
/** Never leaves the server in any form. */
const INTERNAL = new Set(["__v", "refreshTokens"]);

type Described = SchemaType & {
  schema?: { paths: Record<string, SchemaType> };
  embeddedSchemaType?: SchemaType;
};

function describe(slug: string, path: string, type: Described): AdminField {
  const options = type.options as { enum?: string[]; ref?: string; select?: boolean; default?: unknown };
  const label = t.admin.fieldsIn[slug]?.[path] ?? (t.admin.fields as Record<string, string>)[path] ?? path;
  const field = (kind: FieldKind, more?: Partial<AdminField>): AdminField => ({
    path,
    kind,
    label,
    // A field with a text default (a status, say) must not be blanked out either.
    required: Boolean(type.isRequired) || (typeof options.default === "string" && options.default !== ""),
    ...more,
  });
  const refTo = (name: string) => COLLECTIONS.find((c) => c.model.modelName === name);

  if (path === "passwordHash") return field("password");
  if (options.select === false || path === "tokenHash") return field("secret");
  if (path === "logo" || path === "banner") return field("images", { max: 1 });
  if (path === "images") return field("images", { max: 10, required: true });
  if (type.instance === "Array") {
    const item = type.embeddedSchemaType;
    if (item?.instance === "String") return field("tags");
    if (item?.instance === "ObjectId") return field("refs", { ref: refTo((item.options as { ref: string }).ref) });
    return field("json", { required: false, inside: Object.keys(type.schema?.paths ?? {}).filter((p) => p !== "_id") });
  }
  if (options.enum) return field("enum", { options: options.enum });
  if (options.ref) return field(options.ref === "Category" ? "category" : "ref", { ref: refTo(options.ref) });
  if (type.instance === "Boolean") return field("boolean", { required: true });
  if (type.instance === "Date") return field("date");
  if (type.instance === "Number") return field(MONEY.has(path) ? "money" : "number");
  return field(LONG_TEXT.has(path) ? "longtext" : "text");
}

/** Every field of the collection, read from its Mongoose schema, so a new schema field shows up by itself. */
export function fieldsOf(c: AdminCollection): AdminField[] {
  return Object.entries(c.model.schema.paths)
    .filter(([path]) => !INTERNAL.has(path))
    .map(([path, type]) => describe(c.slug, path, type as Described));
}

export const editableFields = (c: AdminCollection) => fieldsOf(c).filter((f) => !AUTOMATIC.has(f.path));

/** The named fields, in the given order. */
export function pickFields(c: AdminCollection, paths: string[]): AdminField[] {
  const all = fieldsOf(c);
  return paths.map((path) => {
    const field = all.find((f) => f.path === path);
    if (!field) throw new Error(`${c.slug} has no field "${path}"`);
    return field;
  });
}
