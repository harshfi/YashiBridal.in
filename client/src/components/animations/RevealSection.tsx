"use client";

import React from "react";

/**
 * Pure GPU-composited editorial section reveal wrapper using CSS animation
 * (`transform` + `opacity`, 180ms ease-out) with zero JS intersection blocking.
 */
export function RevealSection({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`animate-card-enter ${className}`}>{children}</div>;
}
