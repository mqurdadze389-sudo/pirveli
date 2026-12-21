"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { t } from "@/i18n/ka";

const arrow =
  "inline-flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-sand-deep focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35";

/** Horizontal snap-scrolling row with prev/next buttons (buttons from sm up; phones swipe). */
export function ScrollRow({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const start = el.scrollLeft <= 1;
        const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
        setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
      });
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, []);

  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: dir * el.clientWidth * 0.8,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  return (
    <section aria-label={title}>
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl leading-none sm:text-3xl">
          {title}
        </h2>
        <div className="hidden gap-2 sm:flex">
          <button type="button" className={arrow} aria-label={t.home.prev} disabled={edges.start} onClick={() => scroll(-1)}>
            <ChevronLeftIcon className="size-5" aria-hidden />
          </button>
          <button type="button" className={arrow} aria-label={t.home.next} disabled={edges.end} onClick={() => scroll(1)}>
            <ChevronRightIcon className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <ul
        ref={ref}
        className="-mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-width:thin]"
      >
        {children}
      </ul>
    </section>
  );
}
