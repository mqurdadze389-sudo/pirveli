import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const USER_ROLES = ["buyer", "seller", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

const addressSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    region: { type: String, trim: true },
    line1: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true },
);

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Optional: Google-only accounts have no password.
    passwordHash: { type: String, select: false },
    // Google account id (the ID token's `sub`); set once the user signs in with Google.
    googleId: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    role: { type: String, enum: USER_ROLES, default: "buyer", index: true },
    emailVerified: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "banned"], default: "active" },
    addresses: { type: [addressSchema], default: [] },
    // Hashed refresh-token ids (one per signed-in device), so sessions can be revoked individually.
    refreshTokens: {
      type: [{ hash: String, expiresAt: Date, _id: false }],
      default: [],
      select: false,
    },
  },
  { timestamps: true },
);

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> = models.User || model<UserDoc>("User", userSchema);
