import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Fixed-window counters for rate limiting (no Redis needed on Vercel). */
const rateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  expiresAt: { type: Date, required: true },
});

rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RateLimitDoc = InferSchemaType<typeof rateLimitSchema>;

export const RateLimit: Model<RateLimitDoc> =
  models.RateLimit || model<RateLimitDoc>("RateLimit", rateLimitSchema);
