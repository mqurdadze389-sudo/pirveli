import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Singleton document holding platform-wide settings. */
const settingsSchema = new Schema(
  {
    key: { type: String, default: "global", unique: true },
    commissionRate: { type: Number, required: true, min: 0, max: 1, default: 0.1 },
    supportEmail: { type: String, default: "" },
  },
  { timestamps: true },
);

export type SettingsDoc = InferSchemaType<typeof settingsSchema>;

export const Settings: Model<SettingsDoc> =
  models.Settings || model<SettingsDoc>("Settings", settingsSchema);

export async function getSettings() {
  return Settings.findOneAndUpdate(
    { key: "global" },
    { $setOnInsert: { key: "global" } },
    { upsert: true, returnDocument: "after", lean: true },
  );
}
