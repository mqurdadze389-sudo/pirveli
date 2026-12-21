import raw from "./data.json";
import type { UserRole } from "@/models/User";

/** Shapes of src/data/data.json (ids are 24-hex strings so the same file can seed MongoDB). */
export type MockImage = { url: string; publicId: string };

export type MockUser = {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  passwordHash: string;
  status: "active" | "banned";
  createdAt: string;
};

export type MockCategory = {
  _id: string;
  name: string;
  slug: string;
  parent: string | null;
  order: number;
  isActive: boolean;
};

export type MockShop = {
  _id: string;
  owner: string;
  name: string;
  slug: string;
  bio: string;
  logo: MockImage;
  banner: MockImage;
  status: "pending" | "approved" | "rejected" | "suspended";
  shipping: { tbilisi: number; regions: number; processingDays: number };
  payout: { bankName: string; iban: string; accountHolder: string };
  approvedAt: string | null;
  createdAt: string;
};

export type MockProduct = {
  _id: string;
  shop: string;
  category: string;
  title: string;
  slug: string;
  description: string;
  tags: string[];
  images: MockImage[];
  price: number;
  stock: number | null;
  options: { name: string; values: string[] }[];
  variants: {
    _id: string;
    optionValues: Record<string, string>;
    price: number;
    stock: number | null;
    sku: string | null;
  }[];
  personalization: { enabled: boolean; label: string | null; maxLength: number; required: boolean };
  status: "active" | "draft" | "hidden_by_admin";
  salesCount: number;
  createdAt: string;
};

export type MockData = {
  users: MockUser[];
  categories: MockCategory[];
  shops: MockShop[];
  products: MockProduct[];
};

export const mockData = raw as unknown as MockData;
