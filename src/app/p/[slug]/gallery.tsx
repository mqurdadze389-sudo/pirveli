"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { imageUrl } from "@/lib/image-url";
import { cn } from "@/lib/utils";

/** Main square image plus thumbnails that swap it in. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const main = images[index];
  if (!main) return <div className="aspect-square w-full rounded-3xl bg-sand-deep" />;

  return (
    <div className="grid gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl(main, 1400)}
        alt={index === 0 ? title : `${title}, ფოტო ${index + 1}`}
        className="aspect-square w-full overflow-hidden rounded-3xl bg-sand-deep object-cover"
      />
      {images.length > 1 && (
        <ul className="grid grid-cols-4 gap-4 sm:grid-cols-5">
          {images.map((src, i) => (
            <li key={src}>
              <Button
                variant="outline"
                aria-pressed={i === index}
                aria-label={`ფოტო ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "block h-auto w-full overflow-hidden rounded-2xl p-0",
                  i === index ? "border-olive ring-2 ring-olive" : "opacity-70 hover:opacity-100",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl(src, 300)} alt="" loading="lazy" className="aspect-square w-full bg-sand-deep object-cover" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
