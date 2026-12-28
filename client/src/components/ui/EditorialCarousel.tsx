"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface EditorialCarouselProps {
  children: React.ReactNode[];
  label: string;
  itemClassName?: string;
  autoPlayMs?: number;
  headerRight?: React.ReactNode;
}

/**
 * Accessible horizontal scroll-snap carousel with keyboard controls, Prev/Next buttons,
 * active dot indicators, touch swipe, and prefers-reduced-motion compliance.
 */
export function EditorialCarousel({
  children,
  label,
  itemClassName = "w-[82%] sm:w-[47%] lg:w-[31.8%] shrink-0 snap-start",
  autoPlayMs,
  headerRight,
}: EditorialCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(children.length > 1);
  const [paused, setPaused] = useState(false);

  const count = children.length;

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft < maxScroll - 8);

    const firstChild = el.firstElementChild as HTMLElement | null;
    if (firstChild) {
      const step = firstChild.offsetWidth + 24;
      if (step > 0) {
        const idx = Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / step)));
        setActiveIndex(idx);
      }
    }
  }, [count]);

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState]);

  const scrollToSlide = useCallback((idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const target = el.children[idx] as HTMLElement | undefined;
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      left: target.offsetLeft,
      behavior: reduced ? "auto" : "smooth",
    });
  }, []);

  const stepBy = useCallback(
    (direction: -1 | 1) => {
      const el = trackRef.current;
      if (!el) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const firstChild = el.firstElementChild as HTMLElement | null;
      const step = firstChild ? firstChild.offsetWidth + 24 : el.clientWidth * 0.8;
      if (direction === 1 && !canNext) {
        el.scrollTo({ left: 0, behavior: reduced ? "auto" : "smooth" });
        return;
      }
      if (direction === -1 && !canPrev) {
        el.scrollTo({ left: el.scrollWidth, behavior: reduced ? "auto" : "smooth" });
        return;
      }
      el.scrollBy({
        left: direction * step,
        behavior: reduced ? "auto" : "smooth",
      });
    },
    [canNext, canPrev]
  );

  useEffect(() => {
    if (!autoPlayMs || count <= 1 || paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = setInterval(() => {
      if (!document.hidden) {
        stepBy(1);
      }
    }, autoPlayMs);
    return () => clearInterval(id);
  }, [autoPlayMs, count, paused, stepBy]);

  if (count === 0) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") stepBy(1);
        else if (e.key === "ArrowLeft") stepBy(-1);
      }}
      className="space-y-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label={`Previous ${label}`}
            className="w-9 h-9 inline-flex items-center justify-center border border-[#E7E1D8] bg-white text-[#1C1917] hover:border-[#2C1810] hover:bg-[#FAF8F5] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label={`Next ${label}`}
            className="w-9 h-9 inline-flex items-center justify-center border border-[#E7E1D8] bg-white text-[#1C1917] hover:border-[#2C1810] hover:bg-[#FAF8F5] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div className="hidden sm:flex items-center gap-1.5 pl-2">
            {children.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Go to ${label} slide ${idx + 1}`}
                aria-current={activeIndex === idx ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all ${
                  activeIndex === idx
                    ? "w-6 bg-[#2C1810]"
                    : "w-1.5 bg-[#D6CFC5] hover:bg-[#A67C52]"
                }`}
              />
            ))}
          </div>
        </div>
        {headerRight ? <div>{headerRight}</div> : null}
      </div>

      <div
        ref={trackRef}
        className="relative flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2"
      >
        {children.map((child, idx) => (
          <div key={idx} className={itemClassName}>
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
