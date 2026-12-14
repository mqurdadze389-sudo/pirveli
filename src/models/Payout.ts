import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** A manual bank transfer from the platform to a seller, covering delivered sub-orders. */
const payoutSchema = new Schema(
  {
    shop: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    subOrders: [{ type: Schema.Types.ObjectId, ref: "SubOrder", required: true }],
    amount: { type: Number, required: true, min: 0 }, // tetri
    status: { type: String, enum: ["pending", "paid"], default: "pending" },
    reference: { type: String, trim: true }, // bank transfer reference
    paidAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

export type PayoutDoc = InferSchemaType<typeof payoutSchema>;

export const Payout: Model<PayoutDoc> = models.Payout || model<PayoutDoc>("Payout", payoutSchema);
