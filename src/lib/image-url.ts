/** A stored Cloudinary photo at display size, as WebP. Other URLs pass through. */
export function imageUrl(url: string, width: number): string {
  if (!url.startsWith("https://res.cloudinary.com/")) return url;
  return url.replace("/image/upload/", `/image/upload/f_webp,q_auto,c_limit,w_${width}/`);
}
