"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * Subtle editorial reveal wrapper that stays visible by default (`opacity: 1`)
 * so below-the-fold sections never stall invisible on fast scroll, hash links, or full-page capture.
 */
export function RevealSection({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 1, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
