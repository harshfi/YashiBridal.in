"use client";

import React from "react";
import {
  InfiniteCarousel,
  type InfiniteCarouselDirection,
  type InfiniteCarouselMode,
} from "./InfiniteCarousel";

interface EditorialCarouselProps {
  children: React.ReactNode[];
  label: string;
  itemClassName?: string;
  autoPlayMs?: number;
  mode?: InfiniteCarouselMode;
  direction?: InfiniteCarouselDirection;
  speedPxPerSec?: number;
}

/**
 * Backward-compatible alias wrapping InfiniteCarousel with snap defaults.
 */
export function EditorialCarousel({
  children,
  label,
  itemClassName = "w-[78cqw] sm:w-[45cqw] lg:w-[29.5cqw] shrink-0",
  autoPlayMs = 3800,
  mode = "snap",
  direction = "left",
  speedPxPerSec = 32,
}: EditorialCarouselProps) {
  return (
    <InfiniteCarousel
      label={label}
      itemClassName={itemClassName}
      autoPlayMs={autoPlayMs}
      mode={mode}
      direction={direction}
      speedPxPerSec={speedPxPerSec}
    >
      {children}
    </InfiniteCarousel>
  );
}
