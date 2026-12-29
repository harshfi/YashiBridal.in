"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

export type InfiniteCarouselMode = "marquee" | "snap";
export type InfiniteCarouselDirection = "left" | "right";

export interface InfiniteCarouselProps {
  children: React.ReactNode;
  label: string;
  mode?: InfiniteCarouselMode;
  direction?: InfiniteCarouselDirection;
  /** Pixels per second for continuous marquee mode */
  speedPxPerSec?: number;
  /** Milliseconds between card steps for snap mode when autoPlay is enabled */
  autoPlayMs?: number;
  /** Enable or disable automatic scrolling while still supporting manual infinite loop */
  autoPlay?: boolean;
  /** Card wrapper Tailwind sizing classes */
  itemClassName?: string;
  /** Soft edge fade mask */
  showEdgeMasks?: boolean;
  /** Optional subtle prev/next edge controls */
  showArrows?: boolean;
  /** Gap class applied between cards inside each cloned period set */
  gapClassName?: string;
  className?: string;
}

const DEFAULT_ITEM_CLASS = "w-[78cqw] sm:w-[45cqw] md:w-[30.5cqw] lg:w-[27.5cqw] shrink-0";

/**
 * Reusable 60 FPS GPU-composited infinite carousel supporting both:
 * - `marquee`: continuous slow silk scroll with alternating directions
 * - `snap`: card-stepped auto-advance & magnetic deceleration after manual drag
 *
 * Uses repeated track sets inside a single transform-driven strip (`translate3d`)
 * normalized seamlessly across exact DOM `periodWidth`, eliminating jump resets,
 * subpixel `scrollLeft` jitter, duplicate screen-reader announcements, and visual clutter.
 */
export function InfiniteCarousel({
  children,
  label,
  mode = "marquee",
  direction = "left",
  speedPxPerSec = 32,
  autoPlayMs = 3800,
  autoPlay = true,
  itemClassName = DEFAULT_ITEM_CLASS,
  showEdgeMasks = true,
  showArrows = true,
  gapClassName = "gap-5 sm:gap-6 pr-5 sm:pr-6",
  className = "",
}: InfiniteCarouselProps) {
  const items = useMemo(() => React.Children.toArray(children), [children]);
  const count = items.length;
  const shouldLoop = count >= 2;

  // Repeat enough full cycles so wide 1920px+ viewports never show empty edges even for 2-item rows.
  const setCount = !shouldLoop ? 1 : count <= 2 ? 6 : count <= 4 ? 4 : 3;
  const primarySetIndex = shouldLoop ? 1 : 0;

  const regionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const primarySetRef = useRef<HTMLDivElement>(null);

  const periodWidthRef = useRef(0);
  const stepWidthRef = useRef(320);
  const offsetRef = useRef(0);
  const velocityRef = useRef(0);
  const tweenRef = useRef<{
    startX: number;
    targetX: number;
    startTime: number;
    duration: number;
  } | null>(null);

  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const isInViewRef = useRef(true);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartYRef = useRef(0);
  const dragOriginOffsetRef = useRef(0);
  const dragAxisRef = useRef<"none" | "horizontal" | "vertical">("none");
  const dragExceededRef = useRef(false);
  const lastPointerXRef = useRef(0);
  const lastPointerTimeRef = useRef(0);
  const interactionCooldownUntilRef = useRef(0);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const wrapOffset = useCallback((x: number): number => {
    const period = periodWidthRef.current;
    if (period <= 0) return x;
    let next = x;
    while (next > -period) next -= period;
    while (next <= -2 * period) next += period;
    return next;
  }, []);

  const applyTransform = useCallback(
    (rawX: number) => {
      const wrapped = wrapOffset(rawX);
      offsetRef.current = wrapped;
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${wrapped}px, 0, 0)`;
      }
      return wrapped;
    },
    [wrapOffset]
  );

  // Respect prefers-reduced-motion dynamically
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Prevent keyboard Tab focus inside duplicated sets while preserving mouse/touch clicks
  useEffect(() => {
    if (!shouldLoop || !trackRef.current) return;
    const clones = trackRef.current.querySelectorAll("[data-yb-carousel-clone='true']");
    clones.forEach((cloneRoot) => {
      const focusables = cloneRoot.querySelectorAll<HTMLElement>(
        "a, button, input, select, textarea, [tabindex]"
      );
      focusables.forEach((el) => {
        el.tabIndex = -1;
      });
    });
  }, [shouldLoop, setCount, items]);

  // Observe container visibility so offscreen carousels spend 0% CPU/GPU
  useEffect(() => {
    const region = regionRef.current;
    if (!region || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          isInViewRef.current = entry.isIntersecting;
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(region);
    return () => observer.disconnect();
  }, []);

  // Measure period width and card step width accurately on mount & resize
  useEffect(() => {
    const setEl = primarySetRef.current;
    if (!shouldLoop || !setEl) return;

    const measure = () => {
      const totalPeriod = setEl.getBoundingClientRect().width;
      if (totalPeriod > 0) {
        const prevPeriod = periodWidthRef.current;
        periodWidthRef.current = totalPeriod;
        stepWidthRef.current = totalPeriod / count;
        if (prevPeriod === 0) {
          applyTransform(-totalPeriod);
        } else {
          applyTransform(offsetRef.current);
        }
      }
    };

    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(setEl);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [shouldLoop, count, applyTransform]);

  const startTweenTo = useCallback(
    (targetOffset: number, duration = 440) => {
      if (reducedMotion) {
        tweenRef.current = null;
        applyTransform(targetOffset);
        return;
      }
      tweenRef.current = {
        startX: offsetRef.current,
        targetX: targetOffset,
        startTime: performance.now(),
        duration,
      };
    },
    [applyTransform, reducedMotion]
  );

  const stepBy = useCallback(
    (stepDelta: -1 | 1) => {
      if (!shouldLoop) return;
      const step = stepWidthRef.current || 320;
      const base = tweenRef.current ? tweenRef.current.targetX : offsetRef.current;
      // stepDelta = 1 moves track left (reveals next card on right)
      const snappedTarget =
        Math.round((base - stepDelta * step) / step) * step;
      velocityRef.current = 0;
      startTweenTo(snappedTarget, 460);
    },
    [shouldLoop, startTweenTo]
  );

  // Unified 60 FPS GPU ticker for smooth marquee glide, snap tweens, and drag momentum
  useEffect(() => {
    if (!shouldLoop) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dtMs = Math.min(48, Math.max(0, now - lastTs));
      const dtSec = dtMs / 1000;
      lastTs = now;

      const tabVisible = typeof document === "undefined" || !document.hidden;
      const activeMotion =
        autoPlay &&
        !reducedMotion &&
        !userPaused &&
        isInViewRef.current &&
        tabVisible &&
        !isHoveredRef.current &&
        !isFocusedRef.current &&
        !isDraggingRef.current &&
        now >= interactionCooldownUntilRef.current;

      if (tweenRef.current) {
        const { startX, targetX, startTime, duration } = tweenRef.current;
        const progress = Math.min(1, (now - startTime) / duration);
        // Luxury exponential ease-out curve
        const eased = 1 - Math.pow(1 - progress, 3);
        const nextX = startX + (targetX - startX) * eased;
        applyTransform(nextX);
        if (progress >= 1) {
          tweenRef.current = null;
        }
      } else if (!isDraggingRef.current && Math.abs(velocityRef.current) > 0.02) {
        // Natural momentum deceleration after manual drag/swipe release
        const nextX = offsetRef.current + velocityRef.current * dtMs;
        applyTransform(nextX);
        velocityRef.current *= Math.pow(0.92, dtMs / 16.67);
        if (Math.abs(velocityRef.current) <= 0.04) {
          velocityRef.current = 0;
          if (mode === "snap" && stepWidthRef.current > 0) {
            const step = stepWidthRef.current;
            const nearest = Math.round(offsetRef.current / step) * step;
            startTweenTo(nearest, 300);
          }
        }
      } else if (activeMotion && mode === "marquee" && tabVisible) {
        const sign = direction === "left" ? -1 : 1;
        applyTransform(offsetRef.current + sign * speedPxPerSec * dtSec);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    shouldLoop,
    autoPlay,
    reducedMotion,
    userPaused,
    mode,
    direction,
    speedPxPerSec,
    applyTransform,
    startTweenTo,
  ]);

  // Snap mode periodic interval step (respects pause, hover, focus, viewport, reduced motion)
  useEffect(() => {
    if (!shouldLoop || mode !== "snap" || !autoPlay || reducedMotion || userPaused) {
      return;
    }
    const id = window.setInterval(() => {
      if (
        typeof document !== "undefined" &&
        !document.hidden &&
        isInViewRef.current &&
        !isHoveredRef.current &&
        !isFocusedRef.current &&
        !isDraggingRef.current &&
        performance.now() >= interactionCooldownUntilRef.current
      ) {
        stepBy(direction === "left" ? 1 : -1);
      }
    }, autoPlayMs);
    return () => window.clearInterval(id);
  }, [shouldLoop, mode, autoPlay, autoPlayMs, direction, reducedMotion, userPaused, stepBy]);

  // Manual pointer drag + touch swipe support without hijacking vertical page scroll
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!shouldLoop || e.button > 0) return;
    isDraggingRef.current = true;
    tweenRef.current = null;
    velocityRef.current = 0;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragOriginOffsetRef.current = offsetRef.current;
    dragAxisRef.current = "none";
    dragExceededRef.current = false;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = performance.now();
  };

  useEffect(() => {
    if (!shouldLoop) return;

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragStartXRef.current;
      const dy = e.clientY - dragStartYRef.current;

      if (dragAxisRef.current === "none") {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        dragAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? "horizontal" : "vertical";
      }

      if (dragAxisRef.current === "vertical") {
        isDraggingRef.current = false;
        return;
      }

      if (Math.abs(dx) > 8) {
        dragExceededRef.current = true;
      }

      const now = performance.now();
      const dt = Math.max(4, now - lastPointerTimeRef.current);
      const instantVel = (e.clientX - lastPointerXRef.current) / dt;
      velocityRef.current = velocityRef.current * 0.4 + instantVel * 0.6;
      lastPointerXRef.current = e.clientX;
      lastPointerTimeRef.current = now;

      applyTransform(dragOriginOffsetRef.current + dx);
    };

    const onPointerUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      interactionCooldownUntilRef.current = performance.now() + 900;

      if (Math.abs(velocityRef.current) < 0.08 && mode === "snap" && stepWidthRef.current > 0) {
        const step = stepWidthRef.current;
        const nearest = Math.round(offsetRef.current / step) * step;
        startTweenTo(nearest, 320);
      }

      window.setTimeout(() => {
        dragExceededRef.current = false;
      }, 60);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [shouldLoop, mode, applyTransform, startTweenTo]);

  // Trackpad two-finger horizontal wheel support
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!shouldLoop) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1) {
      e.preventDefault();
      tweenRef.current = null;
      velocityRef.current = 0;
      interactionCooldownUntilRef.current = performance.now() + 1000;
      applyTransform(offsetRef.current - e.deltaX);
    }
  };

  if (count === 0) return null;

  return (
    <div
      ref={regionRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      data-carousel-mode={mode}
      data-carousel-direction={direction}
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
      onFocusCapture={() => {
        isFocusedRef.current = true;
      }}
      onBlurCapture={() => {
        isFocusedRef.current = false;
      }}
      onTouchStart={() => {
        interactionCooldownUntilRef.current = performance.now() + 1500;
      }}
      onKeyDown={(e) => {
        if (!shouldLoop) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          stepBy(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepBy(-1);
        }
      }}
      className={`relative group/carousel select-none ${className}`}
    >
      {/* Accessible Pause/Resume control — visually unobtrusive unless focused or hovered */}
      {shouldLoop && autoPlay && !reducedMotion ? (
        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? `Resume ${label} auto-play` : `Pause ${label} auto-play`}
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:right-2 focus:z-30 focus:inline-flex focus:items-center focus:gap-1.5 focus:rounded-full focus:bg-[#2C1810] focus:px-3 focus:py-1.5 focus:text-xs focus:font-medium focus:text-white focus:shadow-lg"
        >
          {userPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          <span>{userPaused ? "Resume" : "Pause"}</span>
        </button>
      ) : null}

      {/* Edge-masked GPU viewport (`container-type: inline-size` resolves responsive cqw cards accurately inside flex w-max strip) */}
      <div
        onPointerDown={handlePointerDown}
        onWheel={handleWheel}
        onClickCapture={(e) => {
          if (dragExceededRef.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className="overflow-x-hidden -my-3 py-3 cursor-grab active:cursor-grabbing touch-pan-y"
        style={{
          containerType: "inline-size",
          ...(showEdgeMasks && shouldLoop
            ? {
                maskImage:
                  "linear-gradient(to right, transparent 0%, black 3.5%, black 96.5%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, black 3.5%, black 96.5%, transparent 100%)",
              }
            : {}),
        }}
      >
        <div
          ref={trackRef}
          className="flex w-max will-change-transform"
          style={{ transform: "translate3d(0px, 0, 0)" }}
        >
          {Array.from({ length: setCount }).map((_, setIdx) => {
            const isPrimary = setIdx === primarySetIndex;
            return (
              <div
                key={setIdx}
                ref={isPrimary ? primarySetRef : undefined}
                aria-hidden={!isPrimary ? "true" : undefined}
                data-yb-carousel-clone={!isPrimary ? "true" : undefined}
                className={`flex shrink-0 w-max ${gapClassName}`}
              >
                {items.map((child, itemIdx) => (
                  <div
                    key={`${setIdx}-${itemIdx}`}
                    className={`${itemClassName} transition-transform duration-500 ease-out hover:-translate-y-1.5 hover:scale-[1.012]`}
                  >
                    {child}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Minimal hovering navigation arrows (no length bars or pagination dots) */}
      {showArrows && shouldLoop ? (
        <>
          <button
            type="button"
            onClick={() => {
              interactionCooldownUntilRef.current = performance.now() + 900;
              stepBy(-1);
            }}
            aria-label={`Previous ${label}`}
            className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/92 backdrop-blur-sm border border-[#E7E1D8] shadow-lg items-center justify-center text-[#1C1917] opacity-0 group-hover/carousel:opacity-100 focus-visible:opacity-100 hover:bg-[#2C1810] hover:text-white hover:border-[#2C1810] transition-all duration-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              interactionCooldownUntilRef.current = performance.now() + 900;
              stepBy(1);
            }}
            aria-label={`Next ${label}`}
            className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/92 backdrop-blur-sm border border-[#E7E1D8] shadow-lg items-center justify-center text-[#1C1917] opacity-0 group-hover/carousel:opacity-100 focus-visible:opacity-100 hover:bg-[#2C1810] hover:text-white hover:border-[#2C1810] transition-all duration-300"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      ) : null}
    </div>
  );
}
