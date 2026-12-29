"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ENTRANCE_DURATION_MS, markHomepageEntranceSeen } from "@/lib/entrance-gate";

/**
 * Ensures internal navigation never replays the homepage entrance animation
 * and cleanly settles `data-yb-entrance` to `"done"` at 900ms.
 */
export function EntranceSessionGuard() {
  const pathname = usePathname();

  useEffect(() => {
    try {
      markHomepageEntranceSeen(window.sessionStorage);
    } catch {
      // Ignore storage restriction
    }
  }, [pathname]);

  useEffect(() => {
    if (document.documentElement.dataset.ybEntrance !== "active") return;
    const timer = window.setTimeout(() => {
      document.documentElement.dataset.ybEntrance = "done";
    }, ENTRANCE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
