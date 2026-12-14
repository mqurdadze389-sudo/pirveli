import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const AUTH_TOKEN_TYPES = ["verify_email", "reset_password"] as const;
export type AuthTokenType = (typeof AUTH_TOKEN_TYPES)[number];

/** One-time tokens sent by email. Only the SHA-256 hash is stored. */
const authTokenSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: AUTH_TOKEN_TYPES, required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// MongoDB deletes expired tokens automatically.
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type AuthTokenDoc = InferSchemaType<typeof authTokenSchema>;

export const AuthToken: Model<AuthTokenDoc> =
  models.AuthToken || model<AuthTokenDoc>("AuthToken", authTokenSchema);
