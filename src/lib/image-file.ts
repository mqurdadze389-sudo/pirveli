/** Upload rules shared by the browser (quick feedback) and the server (enforcement). */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const HEIF_BRANDS = ["avif", "heic", "heix", "mif1"];

/**
 * True if the file's first bytes are those of a JPEG, PNG, WebP, AVIF or HEIC photo. File names and MIME
 * types are not trusted: a renamed script passes those. SVG is left out because it can carry scripts.
 */
export function isPhoto(bytes: Uint8Array): boolean {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  return (
    text(0, 3) === "\xff\xd8\xff" ||
    text(0, 8) === "\x89PNG\r\n\x1a\n" ||
    (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") ||
    (text(4, 8) === "ftyp" && HEIF_BRANDS.includes(text(8, 12)))
  );
}
