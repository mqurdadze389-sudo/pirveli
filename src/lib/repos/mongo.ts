import "server-only";
import { User } from "@/models/User";
import { AuthToken } from "@/models/AuthToken";
import { RateLimit } from "@/models/RateLimit";
import { Category } from "@/models/Category";
import { Product, type ProductDoc } from "@/models/Product";
import { Shop } from "@/models/Shop";
import { slugify } from "@/lib/slug";
import { isValidObjectId } from "mongoose";
import { DuplicateEmailError, type Repo, type SellerProduct, type UserRecord } from "./types";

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

  async listProducts({ categoryId, shopId, q, sort = "new", maxPrice, limit = 48 } = {}) {
    const shops = await Shop.find({ status: "approved", ...(shopId && { _id: shopId }) }).select("name").lean();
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
      Shop.findOne({ _id: p.shop, status: "approved" }).select("name slug logo shipping").lean(),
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
        logo: shop.logo?.url ?? null,
        shipping: {
          tbilisi: shop.shipping?.tbilisi ?? 0,
          regions: shop.shipping?.regions ?? 0,
          processingDays: shop.shipping?.processingDays ?? 3,
        },
      },
      category: toCategory(category),
    };
  },

  async getShop(slug) {
    const s = await Shop.findOne({ slug, status: "approved" }).lean();
    return s && {
      id: String(s._id),
      name: s.name,
      bio: s.bio ?? "",
      logo: s.logo?.url ?? null,
      banner: s.banner?.url ?? null,
    };
  },

  async getOwnShop(ownerId) {
    const s = await Shop.findOne({ owner: ownerId }).lean();
    return s && {
      id: String(s._id),
      name: s.name,
      slug: s.slug,
      bio: s.bio ?? "",
      status: s.status,
      logo: s.logo ?? null,
      banner: s.banner ?? null,
      shipping: {
        tbilisi: s.shipping?.tbilisi ?? 0,
        regions: s.shipping?.regions ?? 0,
        processingDays: s.shipping?.processingDays ?? 3,
      },
    };
  },

  async openShop(ownerId, input) {
    try {
      await Shop.create({ ...input, owner: ownerId, slug: slugify(input.name) });
    } catch (err) {
      const e = err as { code?: number; keyPattern?: { owner?: number } };
      if (e.code !== 11000 || !e.keyPattern?.owner) throw err;
    }
    await User.updateOne({ _id: ownerId, role: "buyer" }, { $set: { role: "seller" } });
  },

  async updateOwnShop(ownerId, { logo, banner, ...input }) {
    await Shop.updateOne(
      { owner: ownerId },
      {
        $set: { ...input, ...(logo && { logo }), ...(banner && { banner }) },
        $unset: { ...(!logo && { logo: 1 }), ...(!banner && { banner: 1 }) },
      },
      { runValidators: true },
    );
  },

  async listOwnProducts(shopId) {
    return (await Product.find({ shop: shopId }).sort({ createdAt: -1 }).lean()).map(toSellerProduct);
  },

  async getOwnProduct(shopId, id) {
    if (!isValidObjectId(id)) return null;
    const p = await Product.findOne({ _id: id, shop: shopId }).lean();
    return p && toSellerProduct(p);
  },

  async createProduct(shopId, { categoryId, ...input }) {
    await Product.create({ ...input, category: categoryId, shop: shopId, slug: slugify(input.title) });
  },

  async updateOwnProduct(shopId, id, { categoryId, ...input }) {
    if (!isValidObjectId(id)) return false;
    const res = await Product.updateOne(
      { _id: id, shop: shopId },
      { $set: { ...input, category: categoryId } },
      { runValidators: true },
    );
    return res.matchedCount === 1;
  },
};

function toSellerProduct(p: ProductDoc & { _id: unknown }): SellerProduct {
  return {
    id: String(p._id),
    title: p.title,
    slug: p.slug,
    description: p.description ?? "",
    categoryId: String(p.category),
    price: p.price,
    stock: p.stock ?? null,
    images: (p.images ?? []).map(({ url, publicId }) => ({ url, publicId })),
    status: p.status,
  };
}

function toCategory(c: { _id: unknown; name: string; slug: string }) {
  return { id: String(c._id), name: c.name, slug: c.slug };
}
