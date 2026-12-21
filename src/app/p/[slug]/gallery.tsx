"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Main square image plus thumbnails that swap it in. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const main = images[index];
  if (!main) return <div className="aspect-square w-full rounded-2xl bg-sand-deep" />;

  return (
    <div className="grid gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary loader lands in Phase 4 */}
      <img
        src={main}
        alt={index === 0 ? title : `${title}, ფოტო ${index + 1}`}
        className="aspect-square w-full overflow-hidden rounded-2xl bg-sand-deep object-cover"
      />
      {images.length > 1 && (
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-5">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                aria-pressed={i === index}
                aria-label={`ფოტო ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "block w-full overflow-hidden rounded-xl border transition focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
                  i === index ? "border-olive-soft" : "border-border opacity-70 hover:opacity-100",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" loading="lazy" className="aspect-square w-full bg-sand-deep object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
