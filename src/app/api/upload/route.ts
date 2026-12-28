import { t } from "@/i18n/ka";
import { getActionUser } from "@/lib/auth/session";
import { uploadImage } from "@/lib/cloudinary";
import { isPhoto, MAX_IMAGE_BYTES } from "@/lib/image-file";
import { rateLimit } from "@/lib/rate-limit";
import { merchantOrError } from "@/lib/seller/merchant";

const refuse = (status: number, error: string) => Response.json({ error }, { status });

/** POST /api/upload: stores one photo (the raw request body) for the signed-in merchant or admin, as WebP. */
export async function POST(request: Request) {
  try {
    const user = await getActionUser();
    const merchant = user?.role === "admin" ? { user } : await merchantOrError(user);
    if (typeof merchant === "string") return refuse(403, merchant);

    // Counted before the file is checked, so refused files use up the allowance too.
    const { id } = merchant.user;
    const allowed =
      (await rateLimit(`upload:minute:${id}`, 20, 60)) && (await rateLimit(`upload:hour:${id}`, 100, 60 * 60));
    if (!allowed) return refuse(429, t.seller.tooManyUploads);

    const bytes = await readUpTo(request, MAX_IMAGE_BYTES);
    if (!bytes) return refuse(413, t.seller.photoTooBig);
    if (!isPhoto(bytes)) return refuse(415, t.seller.notAPhoto);

    const result = await uploadImage(bytes, id);
    if (result === "off") return refuse(503, t.seller.uploadsOff);
    if (result === "rejected") return refuse(415, t.seller.notAPhoto);
    return Response.json(result);
  } catch (err) {
    console.error("[upload]", err);
    return refuse(500, t.seller.photoFailed);
  }
}

/** The request body, or null as soon as it passes `max` bytes, so a huge file is never held in memory. */
async function readUpTo(request: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get("content-length")) > max) return null;
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  if (request.body) {
    for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array<ArrayBuffer>>) {
      size += chunk.length;
      if (size > max) return null;
      chunks.push(chunk);
    }
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
