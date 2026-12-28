import "server-only";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";
import type { StoredImage } from "@/lib/repos/types";

/**
 * Photos go browser → /api/upload (checks) → Cloudinary. Cloudinary's signed reply comes back with the
 * form, so the server can tell a real upload from a made-up one before saving.
 */
function config() {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = env();
  return cloud && key && secret ? { cloud, key, secret } : null;
}

function sign(params: Record<string, string>, secret: string) {
  const text = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(text + secret).digest("hex");
}

/** Every upload lives in its owner's folder, which is how a merchant's photos are told apart. */
export const uploadFolder = (userId: string) => `pirveli/${userId}`;

export type UploadedImage = { publicId: string; version: number; signature: string; url: string };

/**
 * Stores a photo in the user's folder. Cloudinary decodes and re-encodes it as WebP, so nothing but
 * pixels survives: no scripts hidden after the image data, no camera metadata such as GPS.
 */
export async function uploadImage(
  bytes: Uint8Array<ArrayBuffer>,
  userId: string,
): Promise<UploadedImage | "off" | "rejected"> {
  const c = config();
  if (!c) return "off";
  const params = {
    allowed_formats: "jpg,png,webp,avif,heic,heif",
    public_id: `${uploadFolder(userId)}/${randomUUID()}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
    // f_webp sits here because Cloudinary ignores the `format` parameter next to allowed_formats.
    // "best" is the smallest size with no visible quality loss.
    transformation: "c_limit,f_webp,h_2000,q_auto:best,w_2000",
  };
  const body = new FormData();
  for (const [key, value] of Object.entries(params)) body.append(key, value);
  body.append("api_key", c.key);
  body.append("signature", sign(params, c.secret));
  body.append("file", new Blob([bytes]));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/upload`, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(30_000),
  });
  if (res.status === 400) return "rejected";
  if (!res.ok) throw new Error(`Cloudinary upload failed: ${res.status}`);
  const { public_id, version, signature, secure_url } = await res.json();
  return { publicId: public_id, version, signature, url: secure_url };
}

const submittedSchema = z
  .array(
    z.object({
      publicId: z.string().max(200),
      version: z.number().int().positive().optional(),
      signature: z.string().length(40).optional(),
    }),
  )
  .max(10);

/**
 * The photos a form submitted, in order. Each must already belong to this record, or be a fresh upload in
 * the user's own folder carrying Cloudinary's signature. Null if anything else is in there.
 */
export function resolveImages(json: string, userId: string, existing: StoredImage[]): StoredImage[] | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  const parsed = submittedSchema.safeParse(raw);
  if (!parsed.success) return null;

  const images = new Map<string, StoredImage>();
  for (const { publicId, version, signature } of parsed.data) {
    const known = existing.find((e) => e.publicId === publicId);
    if (known) {
      images.set(publicId, known);
      continue;
    }
    const c = config();
    if (!c || !version || !signature || !publicId.startsWith(`${uploadFolder(userId)}/`)) return null;
    const expected = sign({ public_id: publicId, version: String(version) }, c.secret);
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(signature.padEnd(40).slice(0, 40), "latin1"))) return null;
    images.set(publicId, {
      publicId,
      url: `https://res.cloudinary.com/${c.cloud}/image/upload/v${version}/${publicId}`,
    });
  }
  return [...images.values()];
}

/** Deletes photos that were replaced. Best effort: a leftover file must not fail the save. */
export async function deleteImages(images: StoredImage[]) {
  const c = config();
  if (!c) return;
  await Promise.all(
    images.map(async ({ publicId }) => {
      const params = { invalidate: "true", public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
      try {
        const res = await fetch(`https://api.cloudinary.com/v1_1/${c.cloud}/image/destroy`, {
          method: "POST",
          body: new URLSearchParams({ ...params, api_key: c.key, signature: sign(params, c.secret) }),
        });
        if (!res.ok) console.error("[images] delete failed:", res.status);
      } catch (err) {
        console.error("[images] delete failed:", err);
      }
    }),
  );
}
