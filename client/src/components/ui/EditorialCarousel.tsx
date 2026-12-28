"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

interface EditorialCarouselProps {
  children: React.ReactNode[];
  label: string;
  itemClassName?: string;
  autoPlayMs?: number;
  headerRight?: React.ReactNode;
}

/**
 * Accessible, auto-moving horizontal scroll-snap carousel with animated slide progress,
 * Ken Burns subtle depth hover, edge gradient fades, keyboard arrows, and
 * prefers-reduced-motion compliance.
 */
export function EditorialCarousel({
  children,
  label,
  itemClassName = "w-[82%] sm:w-[46%] lg:w-[30.5%] shrink-0 snap-start",
  autoPlayMs = 3800,
  headerRight,
}: EditorialCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canScroll, setCanScroll] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [progressKey, setProgressKey] = useState(0);

  const count = children.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el || count === 0) return;

    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScroll(maxScroll > 8);

    const firstChild = el.firstElementChild as HTMLElement | null;
    if (!firstChild) return;

    const secondChild = el.children[1] as HTMLElement | undefined;
    const step = secondChild
      ? Math.max(1, secondChild.offsetLeft - firstChild.offsetLeft)
      : firstChild.offsetWidth + 24;
    if (step > 0) {
      const idx = Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / step)));
      setActiveIndex(idx);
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

  const scrollToSlide = useCallback(
    (idx: number) => {
      const el = trackRef.current;
      if (!el || count === 0) return;
      const wrapped = ((idx % count) + count) % count;
      const target = el.children[wrapped] as HTMLElement | undefined;
      if (!target) return;

      el.scrollTo({
        left: target.offsetLeft,
        behavior: reducedMotion ? "auto" : "smooth",
      });
      setActiveIndex(wrapped);
      setProgressKey((k) => k + 1);
    },
    [count, reducedMotion]
  );

  const stepBy = useCallback(
    (direction: -1 | 1) => {
      const el = trackRef.current;
      if (!el || count <= 1) return;

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      if (maxScroll <= 4) return;

      if (direction === 1) {
        if (el.scrollLeft >= maxScroll - 16) {
          scrollToSlide(0);
        } else {
          const nextIdx = Math.min(count - 1, activeIndex + 1);
          const target = el.children[nextIdx] as HTMLElement | undefined;
          if (target) {
            el.scrollTo({
              left: Math.min(maxScroll, target.offsetLeft),
              behavior: reducedMotion ? "auto" : "smooth",
            });
            setActiveIndex(nextIdx);
            setProgressKey((k) => k + 1);
          }
        }
      } else {
        if (el.scrollLeft <= 16) {
          el.scrollTo({
            left: maxScroll,
            behavior: reducedMotion ? "auto" : "smooth",
          });
          setActiveIndex(count - 1);
          setProgressKey((k) => k + 1);
        } else {
          const prevIdx = Math.max(0, activeIndex - 1);
          scrollToSlide(prevIdx);
        }
      }
    },
    [activeIndex, count, reducedMotion, scrollToSlide]
  );

  const autoActive = Boolean(
    autoPlayMs && canScroll && count > 1 && !isHovered && !userPaused && !reducedMotion
  );

  useEffect(() => {
    if (!autoActive) return;
    const id = setInterval(() => {
      if (!document.hidden) {
        stepBy(1);
      }
    }, autoPlayMs);
    return () => clearInterval(id);
  }, [autoActive, autoPlayMs, stepBy]);

  if (count === 0) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsHovered(true)}
      onBlurCapture={() => setIsHovered(false)}
      onKeyDown={(e) => {
        if (!canScroll) return;
        if (e.key === "ArrowRight") stepBy(1);
        else if (e.key === "ArrowLeft") stepBy(-1);
      }}
      className="space-y-5 relative group/carousel"
    >
      {/* Controls & Animated Progress Dots (hidden cleanly when all items fit) */}
      {canScroll || headerRight ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          {canScroll ? (
            <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label={`Previous ${label}`}
            className="w-9 h-9 inline-flex items-center justify-center border border-[#E7E1D8] bg-white text-[#1C1917] hover:border-[#2C1810] hover:bg-[#2C1810] hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label={`Next ${label}`}
            className="w-9 h-9 inline-flex items-center justify-center border border-[#E7E1D8] bg-white text-[#1C1917] hover:border-[#2C1810] hover:bg-[#2C1810] hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {autoPlayMs && count > 1 && !reducedMotion ? (
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? `Resume ${label} auto-play` : `Pause ${label} auto-play`}
              className="w-9 h-9 inline-flex items-center justify-center border border-[#E7E1D8] bg-white text-[#57534E] hover:border-[#2C1810] hover:text-[#1C1917] transition-colors"
            >
              {userPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          ) : null}

          <div className="hidden sm:flex items-center gap-1.5 pl-2">
            {children.map((_, idx) => {
              const isActive = activeIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Go to ${label} slide ${idx + 1}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative overflow-hidden h-1.5 rounded-full transition-all ${
                    isActive
                      ? "w-8 bg-[#E7E1D8]"
                      : "w-2 bg-[#D6CFC5] hover:bg-[#A67C52]"
                  }`}
                >
                  {isActive ? (
                    <span
                      key={`${idx}-${progressKey}`}
                      className="block h-full bg-[#2C1810] rounded-full"
                      style={{
                        width: autoActive ? "100%" : "100%",
                        animation: autoActive
                          ? `carouselFill ${autoPlayMs}ms linear forwards`
                          : undefined,
                      }}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
            </div>
          ) : (
            <div />
          )}

          {headerRight ? <div>{headerRight}</div> : null}
        </div>
      ) : null}

      {/* Carousel Track + Subtle Floating Edge Controls */}
      <div className="relative">
        <div
          ref={trackRef}
          className="relative flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar py-2"
        >
          {children.map((child, idx) => (
            <div
              key={idx}
              className={`${itemClassName} transition-transform duration-500 ease-out hover:-translate-y-1`}
            >
              {child}
            </div>
          ))}
        </div>

        {/* Desktop floating hover controls */}
        {canScroll && count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => stepBy(-1)}
              aria-label={`Slide ${label} left`}
              className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 backdrop-blur border border-[#E7E1D8] shadow-lg items-center justify-center text-[#1C1917] opacity-0 group-hover/carousel:opacity-100 hover:bg-[#2C1810] hover:text-white transition-all duration-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepBy(1)}
              aria-label={`Slide ${label} right`}
              className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 backdrop-blur border border-[#E7E1D8] shadow-lg items-center justify-center text-[#1C1917] opacity-0 group-hover/carousel:opacity-100 hover:bg-[#2C1810] hover:text-white transition-all duration-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
