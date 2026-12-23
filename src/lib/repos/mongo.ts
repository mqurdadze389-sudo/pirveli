import "server-only";
import { User } from "@/models/User";
import { AuthToken } from "@/models/AuthToken";
import { RateLimit } from "@/models/RateLimit";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { Shop } from "@/models/Shop";
import { DuplicateEmailError, type Repo, type UserRecord } from "./types";

type UserLike = {
  _id: unknown;
  email: string;
  name: string;
  role: string;
  emailVerified?: boolean | null;
  status?: string | null;
  phone?: string | null;
};

function toRecord(u: UserLike): UserRecord {
  return {
    id: String(u._id),
    email: u.email,
    name: u.name,
    role: u.role as UserRecord["role"],
    emailVerified: Boolean(u.emailVerified),
    status: (u.status ?? "active") as UserRecord["status"],
    phone: u.phone ?? null,
  };
}

/** MongoDB implementation. Caller must have awaited connectDB(). */
export const mongoRepo: Repo = {

  async findUserById(id) {
    const u = await User.findById(id).lean();
    return u ? toRecord(u) : null;
  },

  async findUserByEmail(email) {
    const u = await User.findOne({ email }).select("+passwordHash").lean();
    return u ? { ...toRecord(u), passwordHash: u.passwordHash ?? null } : null;
  },

  async emailExists(email) {
    return Boolean(await User.exists({ email }));
  },

  async createUser(input) {
    try {
      const u = await User.create(input);
      return toRecord(u.toObject());
    } catch (err) {
      if ((err as { code?: number }).code === 11000) throw new DuplicateEmailError();
      throw err;
    }
  },

  async findOrCreateGoogleUser({ googleId, email, name }) {
    const known = await User.findOne({ googleId }).lean();
    if (known) return toRecord(known);

    const unlinked = { email, googleId: { $exists: false } };
    const after = { returnDocument: "after", lean: true } as const;
    const linked =
      (await User.findOneAndUpdate({ ...unlinked, emailVerified: true }, { $set: { googleId } }, after)) ??
      // Nobody proved they own this address, so whoever registered it may not be this person:
      // drop the old password and sessions while linking.
      (await User.findOneAndUpdate(
        { ...unlinked, emailVerified: { $ne: true } },
        { $set: { googleId, emailVerified: true, refreshTokens: [] }, $unset: { passwordHash: 1 } },
        after,
      ));
    if (linked) return toRecord(linked);

    try {
      return toRecord((await User.create({ googleId, email, name, emailVerified: true })).toObject());
    } catch (err) {
      if ((err as { code?: number }).code === 11000) throw new DuplicateEmailError();
      throw err;
    }
  },

  async updateUser(id, patch) {
    const u = await User.findOneAndUpdate(
      { _id: id, status: "active" },
      { $set: patch },
      { returnDocument: "after", lean: true },
    );
    return u ? toRecord(u) : null;
  },

  async addRefreshToken(userId, hash, expiresAt, max) {
    await User.updateOne({ _id: userId }, { $pull: { refreshTokens: { expiresAt: { $lte: new Date() } } } });
    await User.updateOne(
      { _id: userId },
      { $push: { refreshTokens: { $each: [{ hash, expiresAt }], $slice: -max } } },
    );
  },

  async consumeRefreshToken(userId, hash) {
    const u = await User.findOneAndUpdate(
      { _id: userId, "refreshTokens.hash": hash, status: "active" },
      { $pull: { refreshTokens: { hash } } },
      { returnDocument: "after", lean: true },
    );
    return u ? toRecord(u) : null;
  },

  async removeRefreshToken(userId, hash) {
    await User.updateOne({ _id: userId }, { $pull: { refreshTokens: { hash } } });
  },

  async clearRefreshTokens(userId) {
    await User.updateOne({ _id: userId }, { $set: { refreshTokens: [] } });
  },

  async saveOneTimeToken(userId, type, tokenHash, expiresAt) {
    await AuthToken.deleteMany({ user: userId, type });
    await AuthToken.create({ user: userId, type, tokenHash, expiresAt });
  },

  async consumeOneTimeToken(tokenHash, type) {
    const doc = await AuthToken.findOneAndDelete({ tokenHash, type, expiresAt: { $gt: new Date() } }).lean();
    return doc ? String(doc.user) : null;
  },

  async oneTimeTokenExists(tokenHash, type) {
    return Boolean(await AuthToken.exists({ tokenHash, type, expiresAt: { $gt: new Date() } }));
  },

  async hitRateLimit(key, windowSeconds) {
    const now = new Date();
    // Start a fresh window if the old one expired (TTL cleanup can lag up to a minute).
    await RateLimit.deleteOne({ key, expiresAt: { $lte: now } });
    const doc = await RateLimit.findOneAndUpdate(
      { key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now.getTime() + windowSeconds * 1000) } },
      { upsert: true, returnDocument: "after", lean: true },
    );
    return doc?.count ?? 1;
  },

  async listCategories() {
    const cats = await Category.find({ parent: null, isActive: true }).sort({ order: 1 }).lean();
    return cats.map(toCategory);
  },

  async getCategory(slug) {
    const c = await Category.findOne({ slug, isActive: true }).lean();
    return c ? toCategory(c) : null;
  },

  async listProducts({ categoryId, q, sort = "new", maxPrice, limit = 48 } = {}) {
    const shops = await Shop.find({ status: "approved" }).select("name").lean();
    const shopNames = new Map(shops.map((s) => [String(s._id), s.name]));
    const filter: Record<string, unknown> = { status: "active", shop: { $in: shops.map((s) => s._id) } };
    if (maxPrice) filter.price = { $lte: maxPrice };
    if (categoryId) filter.category = categoryId;
    if (q) filter.$text = { $search: q };
    const order: Record<string, 1 | -1> =
      sort === "price_asc" ? { price: 1 } : sort === "price_desc" ? { price: -1 } : { createdAt: -1 };
    const products = await Product.find(filter)
      .sort(order)
      .limit(limit)
      .select("title slug price images variants shop")
      .lean();
    return products.map((p) => ({
      shopName: shopNames.get(String(p.shop)) ?? "",
      id: String(p._id),
      title: p.title,
      slug: p.slug,
      price: p.price,
      image: p.images?.[0]?.url ?? null,
      hasVariants: (p.variants?.length ?? 0) > 0,
    }));
  },

  async getProduct(slug) {
    const p = await Product.findOne({ slug, status: "active" }).lean();
    if (!p) return null;
    const [shop, category] = await Promise.all([
      Shop.findOne({ _id: p.shop, status: "approved" }).select("name slug shipping").lean(),
      Category.findById(p.category).lean(),
    ]);
    if (!shop || !category) return null;
    return {
      id: String(p._id),
      title: p.title,
      slug: p.slug,
      description: p.description ?? "",
      tags: p.tags ?? [],
      images: (p.images ?? []).map((i) => i.url),
      price: p.price,
      stock: p.stock ?? null,
      options: (p.options ?? []).map((o) => ({ name: o.name, values: o.values })),
      variants: (p.variants ?? []).map((v) => ({
        id: String(v._id),
        optionValues: Object.fromEntries(v.optionValues ?? new Map()),
        price: v.price,
        stock: v.stock ?? null,
      })),
      personalization: {
        enabled: Boolean(p.personalization?.enabled),
        label: p.personalization?.label ?? null,
        maxLength: p.personalization?.maxLength ?? 100,
        required: Boolean(p.personalization?.required),
      },
      shop: {
        name: shop.name,
        slug: shop.slug,
        shipping: {
          tbilisi: shop.shipping?.tbilisi ?? 0,
          regions: shop.shipping?.regions ?? 0,
          processingDays: shop.shipping?.processingDays ?? 3,
        },
      },
      category: toCategory(category),
    };
  },
};

function toCategory(c: { _id: unknown; name: string; slug: string }) {
  return { id: String(c._id), name: c.name, slug: c.slug };
}
