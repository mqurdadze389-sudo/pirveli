import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { imageSchema } from "./shared";

export const SHOP_STATUSES = ["pending", "approved", "rejected", "suspended"] as const;
export type ShopStatus = (typeof SHOP_STATUSES)[number];

const shopSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    bio: { type: String, trim: true, maxlength: 2000, default: "" },
    logo: { type: imageSchema },
    banner: { type: imageSchema },
    status: { type: String, enum: SHOP_STATUSES, default: "pending", index: true },
    rejectionReason: { type: String },
    // Flat shipping fees in tetri.
    shipping: {
      tbilisi: { type: Number, required: true, min: 0, default: 0 },
      regions: { type: Number, required: true, min: 0, default: 0 },
      processingDays: { type: Number, min: 0, default: 3 },
    },
    // Used by the admin for manual bank payouts.
    payout: {
      bankName: { type: String, trim: true },
      iban: { type: String, trim: true, uppercase: true },
      accountHolder: { type: String, trim: true },
    },
    approvedAt: { type: Date },
  },
  { timestamps: true },
);

export type ShopDoc = InferSchemaType<typeof shopSchema>;

export const Shop: Model<ShopDoc> = models.Shop || model<ShopDoc>("Shop", shopSchema);
