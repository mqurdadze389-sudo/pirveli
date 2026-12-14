import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const cartItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  variantId: { type: Schema.Types.ObjectId, default: null },
  qty: { type: Number, required: true, min: 1 },
  personalization: { type: String, trim: true },
});

const cartSchema = new Schema(
  {
    // Exactly one of user / guestId is set. Guest carts merge into the user's cart on login.
    user: { type: Schema.Types.ObjectId, ref: "User", unique: true, sparse: true },
    guestId: { type: String, unique: true, sparse: true },
    items: { type: [cartItemSchema], default: [] },
    // Guest carts expire 30 days after their last update.
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type CartDoc = InferSchemaType<typeof cartSchema>;

export const Cart: Model<CartDoc> = models.Cart || model<CartDoc>("Cart", cartSchema);
