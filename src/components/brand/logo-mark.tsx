import { cn } from "@/lib/utils";

/**
 * Minimalist logo: a single thread drawn as one loop on a soft olive tile.
 * Decorative SVG; the wrapping link carries the accessible name.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("size-9", className)}>
      <rect width="40" height="40" rx="12" fill="var(--olive-deep)" />
      <path
        d="M11 29 C 11 18, 16 11, 22 11 C 27.5 11, 29.5 17, 25 20 C 20.5 23, 15.5 19.5, 18 15.5 C 20.5 11.5, 29 14, 29 29"
        fill="none"
        stroke="var(--sand-light)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="29" cy="29" r="1.9" fill="var(--olive-soft)" />
    </svg>
  );
}
