import type { UserRole } from "@/models/User";
import type { ProductStatus } from "@/models/Product";
import type { ShopStatus } from "@/models/Shop";
import type { AuthTokenType } from "@/models/AuthToken";

/**
 * Data access contract, implemented by ./mongo (MongoDB via Mongoose).
 */

export type UserRecord = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  emailVerified: boolean;
  status: "active" | "banned";
  phone: string | null;
};

export type UserWithPassword = UserRecord & { passwordHash: string | null };

export class DuplicateEmailError extends Error {
  constructor() {
    super("Email already registered");
  }
}

export interface AuthRepo {
  findUserById(id: string): Promise<UserRecord | null>;
  findUserByEmail(email: string): Promise<UserWithPassword | null>;
  emailExists(email: string): Promise<boolean>;
  /** Throws DuplicateEmailError if the email is taken. */
  createUser(input: { name: string; email: string; passwordHash: string }): Promise<UserRecord>;
  /**
   * The user for a Google account whose email Google has verified: found by Google id,
   * else linked to the account with that email, else created.
   */
  findOrCreateGoogleUser(input: { googleId: string; email: string; name: string }): Promise<UserRecord>;
  /** Updates an active user; returns null if not found or banned. */
  updateUser(id: string, patch: { passwordHash?: string; emailVerified?: boolean }): Promise<UserRecord | null>;

  /** Store a hashed refresh-token id, dropping expired ones and keeping at most `max`. */
  addRefreshToken(userId: string, hash: string, expiresAt: Date, max: number): Promise<void>;
  /** Atomically remove the hash; returns the (active) user if it was present. */
  consumeRefreshToken(userId: string, hash: string): Promise<UserRecord | null>;
  removeRefreshToken(userId: string, hash: string): Promise<void>;
  clearRefreshTokens(userId: string): Promise<void>;

  /** Replace any existing token of this type for the user. */
  saveOneTimeToken(userId: string, type: AuthTokenType, tokenHash: string, expiresAt: Date): Promise<void>;
  /** Atomically delete a valid token; returns its user id. */
  consumeOneTimeToken(tokenHash: string, type: AuthTokenType): Promise<string | null>;
  oneTimeTokenExists(tokenHash: string, type: AuthTokenType): Promise<boolean>;

  /** Fixed-window counter; returns the count including this hit. */
  hitRateLimit(key: string, windowSeconds: number): Promise<number>;
}

export type HomeCategory = { id: string; name: string; slug: string };
export type HomeProduct = {
  id: string;
  title: string;
  slug: string;
  price: number;
  image: string | null;
  hasVariants: boolean;
  shopName: string;
};

export type ProductSort = "new" | "price_asc" | "price_desc";

export type ProductDetail = {
  id: string;
  title: string;
  slug: string;
  description: string;
  tags: string[];
  images: string[];
  price: number; // tetri; base price when there are no variants
  stock: number | null; // null = made to order
  options: { name: string; values: string[] }[];
  variants: { id: string; optionValues: Record<string, string>; price: number; stock: number | null }[];
  personalization: { enabled: boolean; label: string | null; maxLength: number; required: boolean };
  shop: { name: string; slug: string; logo: string | null; shipping: { tbilisi: number; regions: number; processingDays: number } };
  category: HomeCategory;
};

/**
 * Only active products from approved shops are ever returned to buyers.
 */
export interface CatalogRepo {
  listCategories(): Promise<HomeCategory[]>;
  getCategory(slug: string): Promise<HomeCategory | null>;
  listProducts(opts?: {
    categoryId?: string;
    shopId?: string;
    q?: string;
    sort?: ProductSort;
    maxPrice?: number; // tetri
    limit?: number;
  }): Promise<HomeProduct[]>;
  getProduct(slug: string): Promise<ProductDetail | null>;
  getShop(slug: string): Promise<PublicShop | null>;
}

export type StoredImage = { url: string; publicId: string };

export type PublicShop = { id: string; name: string; bio: string; logo: string | null; banner: string | null };

export type SellerShop = {
  id: string;
  name: string;
  slug: string;
  bio: string;
  status: ShopStatus;
  logo: StoredImage | null;
  banner: StoredImage | null;
  shipping: { tbilisi: number; regions: number; processingDays: number };
};
export type ShopInput = Pick<SellerShop, "name" | "bio" | "shipping">;

export type SellerProduct = {
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  price: number;
  stock: number | null;
  images: StoredImage[];
  status: ProductStatus;
};
export type ProductInput = Pick<SellerProduct, "title" | "description" | "categoryId" | "price" | "stock" | "images">;

/** A merchant's own data. Product calls take the shop id so nobody can reach another shop's products. */
export interface SellerRepo {
  getOwnShop(ownerId: string): Promise<SellerShop | null>;
  /** Opens a pending shop and makes a buyer a seller. Does nothing more if the user already has one. */
  openShop(ownerId: string, input: ShopInput): Promise<void>;
  updateOwnShop(ownerId: string, input: ShopInput & Pick<SellerShop, "logo" | "banner">): Promise<void>;
  listOwnProducts(shopId: string): Promise<SellerProduct[]>;
  getOwnProduct(shopId: string, id: string): Promise<SellerProduct | null>;
  createProduct(shopId: string, input: ProductInput): Promise<void>;
  /** False if the shop has no such product. */
  updateOwnProduct(shopId: string, id: string, input: ProductInput): Promise<boolean>;
}

export type Repo = AuthRepo & CatalogRepo & SellerRepo;
