"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n/ka";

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
        <h2 className="type-section">
          {title}
        </h2>
        <div className="hidden gap-2 sm:flex">
          <Button variant="outline" size="icon-lg" aria-label={t.home.prev} disabled={edges.start} onClick={() => scroll(-1)}>
            <ChevronLeftIcon aria-hidden />
          </Button>
          <Button variant="outline" size="icon-lg" aria-label={t.home.next} disabled={edges.end} onClick={() => scroll(1)}>
            <ChevronRightIcon aria-hidden />
          </Button>
        </div>
      </div>
      <ul
        ref={ref}
        className="-mx-5 mt-7 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pt-1 pb-4 [scrollbar-width:thin]"
      >
        {children}
      </ul>
    </section>
  );
}
