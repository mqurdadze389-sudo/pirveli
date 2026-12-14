import { Schema } from "mongoose";

/** An image stored on Cloudinary. */
export const imageSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false },
);
