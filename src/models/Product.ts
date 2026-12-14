import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { imageSchema } from "./shared";

export const PRODUCT_STATUSES = ["active", "draft", "hidden_by_admin"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

const optionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true }, // e.g. "ზომა"
    values: { type: [String], required: true },
  },
  { _id: false },
);

const variantSchema = new Schema({
  // e.g. { "ზომა": "M", "ფერი": "წითელი" }
  optionValues: { type: Map, of: String, required: true },
  price: { type: Number, required: true, min: 0 }, // tetri
  stock: { type: Number, min: 0, default: null }, // null = made to order
  sku: { type: String, trim: true },
});

const productSchema = new Schema(
  {
    shop: { type: Schema.Types.ObjectId, ref: "Shop", required: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 5000, default: "" },
    tags: { type: [String], default: [] },
    images: {
      type: [imageSchema],
      validate: {
        validator: (v: unknown[]) => v.length >= 1 && v.length <= 10,
        message: "A product needs 1–10 images",
      },
    },
    price: { type: Number, required: true, min: 0 }, // tetri; base/"from" price
    stock: { type: Number, min: 0, default: null }, // used when there are no variants
    options: {
      type: [optionSchema],
      default: [],
      validate: { validator: (v: unknown[]) => v.length <= 2, message: "At most 2 option types" },
    },
    variants: { type: [variantSchema], default: [] },
    personalization: {
      enabled: { type: Boolean, default: false },
      label: { type: String, trim: true },
      maxLength: { type: Number, default: 100 },
      required: { type: Boolean, default: false },
    },
    status: { type: String, enum: PRODUCT_STATUSES, default: "active" },
    salesCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// Georgian has no MongoDB stemmer, so use language "none" (exact-token matching).
productSchema.index(
  { title: "text", description: "text", tags: "text" },
  { default_language: "none", language_override: "_lang", weights: { title: 10, tags: 5, description: 1 } },
);
productSchema.index({ category: 1, status: 1, price: 1 });
productSchema.index({ shop: 1, status: 1 });
productSchema.index({ status: 1, createdAt: -1 });

export type ProductDoc = InferSchemaType<typeof productSchema>;

export const Product: Model<ProductDoc> =
  models.Product || model<ProductDoc>("Product", productSchema);
