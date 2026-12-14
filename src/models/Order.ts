import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** What the buyer pays for. Split into one SubOrder per shop. */
const orderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true }, // e.g. HC-10023
    user: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    // Guests view their order via a secret link: /orders/lookup?token=…
    guestAccessToken: { type: String, unique: true, sparse: true, select: false },
    contact: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true },
      phone: { type: String, required: true },
    },
    shippingAddress: {
      city: { type: String, required: true },
      region: { type: String },
      line1: { type: String, required: true },
      zone: { type: String, enum: ["tbilisi", "regions"], required: true },
    },
    itemsTotal: { type: Number, required: true }, // tetri
    shippingTotal: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "pending", index: true },
    payment: {
      provider: { type: String, required: true },
      providerRef: { type: String, index: true },
      paidAt: { type: Date },
    },
    commissionRate: { type: Number, required: true }, // snapshot at order time
  },
  { timestamps: true },
);

export type OrderDoc = InferSchemaType<typeof orderSchema>;

export const Order: Model<OrderDoc> = models.Order || model<OrderDoc>("Order", orderSchema);
