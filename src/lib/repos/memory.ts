import "server-only";
import { randomBytes } from "node:crypto";
import { mockData, type MockCategory, type MockProduct, type MockUser } from "@/data/mock";
import type { AuthTokenType } from "@/models/AuthToken";
import { DuplicateEmailError, type Repo, type UserRecord } from "./types";

/**
 * In-memory implementation seeded from src/data/data.json.
 * Changes (new sign-ups, verified emails, sessions) live only as long as the server process.
 * On Vercel each serverless instance has its own copy, so this is for demos only.
 */

type MemUser = MockUser & { phone: string | null; refreshTokens: { hash: string; expiresAt: Date }[] };
type Store = {
  users: Map<string, MemUser>;
  tokens: { userId: string; type: AuthTokenType; tokenHash: string; expiresAt: Date }[];
  rateLimits: Map<string, { count: number; expiresAt: number }>;
};

const g = globalThis as unknown as { _mockStore?: Store };

function store(): Store {
  g._mockStore ??= {
    users: new Map(
      mockData.users.map((u) => [u._id, { ...u, phone: null, refreshTokens: [] } satisfies MemUser]),
    ),
    tokens: [],
    rateLimits: new Map(),
  };
  return g._mockStore;
}

function toRecord(u: MemUser): UserRecord {
  return {
    id: u._id,
    email: u.email,
    name: u.name,
    role: u.role,
    emailVerified: u.emailVerified,
    status: u.status,
    phone: u.phone,
  };
}

function byEmail(email: string) {
  for (const u of store().users.values()) if (u.email === email) return u;
  return null;
}

/** 24-hex id, same format as MongoDB ObjectIds. */
function newId() {
  return randomBytes(12).toString("hex");
}

export const memoryRepo: Repo = {
  mode: "mock",

  async findUserById(id) {
    const u = store().users.get(id);
    return u ? toRecord(u) : null;
  },

  async findUserByEmail(email) {
    const u = byEmail(email);
    return u ? { ...toRecord(u), passwordHash: u.passwordHash } : null;
  },

  async emailExists(email) {
    return Boolean(byEmail(email));
  },

  async createUser({ name, email, passwordHash }) {
    if (byEmail(email)) throw new DuplicateEmailError();
    const u: MemUser = {
      _id: newId(),
      name,
      email,
      passwordHash,
      role: "buyer",
      emailVerified: false,
      status: "active",
      createdAt: new Date().toISOString(),
      phone: null,
      refreshTokens: [],
    };
    store().users.set(u._id, u);
    return toRecord(u);
  },

  async updateUser(id, patch) {
    const u = store().users.get(id);
    if (!u || u.status !== "active") return null;
    if (patch.passwordHash !== undefined) u.passwordHash = patch.passwordHash;
    if (patch.emailVerified !== undefined) u.emailVerified = patch.emailVerified;
    return toRecord(u);
  },

  async addRefreshToken(userId, hash, expiresAt, max) {
    const u = store().users.get(userId);
    if (!u) return;
    const now = Date.now();
    u.refreshTokens = [...u.refreshTokens.filter((t) => t.expiresAt.getTime() > now), { hash, expiresAt }].slice(-max);
  },

  async consumeRefreshToken(userId, hash) {
    const u = store().users.get(userId);
    if (!u || u.status !== "active") return null;
    const i = u.refreshTokens.findIndex((t) => t.hash === hash);
    if (i === -1) return null;
    u.refreshTokens.splice(i, 1);
    return toRecord(u);
  },

  async removeRefreshToken(userId, hash) {
    const u = store().users.get(userId);
    if (u) u.refreshTokens = u.refreshTokens.filter((t) => t.hash !== hash);
  },

  async clearRefreshTokens(userId) {
    const u = store().users.get(userId);
    if (u) u.refreshTokens = [];
  },

  async saveOneTimeToken(userId, type, tokenHash, expiresAt) {
    const s = store();
    s.tokens = s.tokens.filter((t) => !(t.userId === userId && t.type === type));
    s.tokens.push({ userId, type, tokenHash, expiresAt });
  },

  async consumeOneTimeToken(tokenHash, type) {
    const s = store();
    const i = s.tokens.findIndex(
      (t) => t.tokenHash === tokenHash && t.type === type && t.expiresAt.getTime() > Date.now(),
    );
    if (i === -1) return null;
    const [t] = s.tokens.splice(i, 1);
    return t.userId;
  },

  async oneTimeTokenExists(tokenHash, type) {
    return store().tokens.some(
      (t) => t.tokenHash === tokenHash && t.type === type && t.expiresAt.getTime() > Date.now(),
    );
  },

  async hitRateLimit(key, windowSeconds) {
    const limits = store().rateLimits;
    const now = Date.now();
    const entry = limits.get(key);
    if (!entry || entry.expiresAt <= now) {
      limits.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
      return 1;
    }
    entry.count += 1;
    return entry.count;
  },

  async listCategories() {
    return mockData.categories
      .filter((c) => c.parent === null && c.isActive)
      .sort((a, b) => a.order - b.order)
      .map(toCategory);
  },

  async getCategory(slug) {
    const c = mockData.categories.find((c) => c.slug === slug && c.isActive);
    return c ? toCategory(c) : null;
  },

  async listProducts({ categoryId, q, sort = "new", maxPrice, limit = 48 } = {}) {
    const needle = q?.trim().toLowerCase();
    // shortcut: substring match instead of MongoDB $text; fine for mock data, MongoDB mode uses the text index.
    const matches = (p: MockProduct) =>
      !needle ||
      [p.title, p.description, ...p.tags].some((s) => s.toLowerCase().includes(needle));
    const order = (a: MockProduct, b: MockProduct) =>
      sort === "price_asc"
        ? a.price - b.price
        : sort === "price_desc"
          ? b.price - a.price
          : b.createdAt.localeCompare(a.createdAt);

    return visibleProducts()
      .filter((p) => (!categoryId || p.category === categoryId) && (!maxPrice || p.price <= maxPrice) && matches(p))
      .sort(order)
      .slice(0, limit)
      .map((p) => ({
        id: p._id,
        title: p.title,
        slug: p.slug,
        price: p.price,
        image: p.images[0]?.url ?? null,
        hasVariants: p.variants.length > 0,
        shopName: mockData.shops.find((s) => s._id === p.shop)?.name ?? "",
      }));
  },

  async getProduct(slug) {
    const p = visibleProducts().find((p) => p.slug === slug);
    if (!p) return null;
    const shop = mockData.shops.find((s) => s._id === p.shop)!;
    const category = mockData.categories.find((c) => c._id === p.category);
    if (!category) return null;
    return {
      id: p._id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      tags: p.tags,
      images: p.images.map((i) => i.url),
      price: p.price,
      stock: p.stock,
      options: p.options,
      variants: p.variants.map((v) => ({ id: v._id, optionValues: v.optionValues, price: v.price, stock: v.stock })),
      personalization: p.personalization,
      shop: { name: shop.name, slug: shop.slug, shipping: shop.shipping },
      category: toCategory(category),
    };
  },
};

function toCategory(c: MockCategory) {
  return { id: c._id, name: c.name, slug: c.slug };
}

/** Active products whose shop is approved. */
function visibleProducts() {
  const approved = new Set(mockData.shops.filter((s) => s.status === "approved").map((s) => s._id));
  return mockData.products.filter((p) => p.status === "active" && approved.has(p.shop));
}
