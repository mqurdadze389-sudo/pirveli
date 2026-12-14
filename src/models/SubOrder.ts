import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const SUBORDER_STATUSES = [
  "awaiting_payment",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;
export type SubOrderStatus = (typeof SUBORDER_STATUSES)[number];

/** Snapshot of a purchased item: survives later edits/deletion of the product. */
const subOrderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantId: { type: Schema.Types.ObjectId, default: null },
    title: { type: String, required: true },
    image: { type: String },
    optionValues: { type: Map, of: String },
    unitPrice: { type: Number, required: true }, // tetri
    qty: { type: Number, required: true, min: 1 },
    personalization: { type: String },
  },
  { _id: false },
);

/** The part of an Order fulfilled by one shop. */
const subOrderSchema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    shop: { type: Schema.Types.ObjectId, ref: "Shop", required: true },
    items: { type: [subOrderItemSchema], required: true },
    itemsTotal: { type: Number, required: true }, // tetri
    shippingFee: { type: Number, required: true },
    commission: { type: Number, required: true }, // platform's cut of itemsTotal
    sellerEarnings: { type: Number, required: true }, // itemsTotal - commission + shippingFee
    status: { type: String, enum: SUBORDER_STATUSES, default: "awaiting_payment" },
    tracking: {
      carrier: { type: String },
      code: { type: String },
    },
    statusHistory: {
      type: [
        {
          status: { type: String, enum: SUBORDER_STATUSES },
          at: { type: Date, default: Date.now },
          by: { type: Schema.Types.ObjectId, ref: "User" },
          _id: false,
        },
      ],
      default: [],
    },
    payout: { type: Schema.Types.ObjectId, ref: "Payout", default: null },
  },
  { timestamps: true },
);

subOrderSchema.index({ shop: 1, status: 1, createdAt: -1 });
subOrderSchema.index({ shop: 1, payout: 1, status: 1 });

export type SubOrderDoc = InferSchemaType<typeof subOrderSchema>;

export const SubOrder: Model<SubOrderDoc> =
  models.SubOrder || model<SubOrderDoc>("SubOrder", subOrderSchema);
