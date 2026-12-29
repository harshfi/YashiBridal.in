import React from "react";
import { buildCloudinaryUrl } from "@repo/utils";

interface HomepageEntranceProps {
  brandName: string;
  logoUrl?: string | null;
}

/**
 * Pure GPU-composited curtain reveal shown strictly on first session visit to `/`.
 * `pointer-events-none` guarantees zero blocked interaction or delayed SSR painting.
 */
export function HomepageEntrance({ brandName, logoUrl }: HomepageEntranceProps) {
  return (
    <div
      aria-hidden="true"
      className="yb-entrance-curtain fixed inset-0 z-[60] pointer-events-none items-center justify-center bg-[#FAF8F5]"
    >
      <div className="yb-entrance-logo flex flex-col items-center gap-3 px-6 text-center">
        {logoUrl ? (
          <img
            src={buildCloudinaryUrl(logoUrl, 400, "1:1")}
            alt=""
            fetchPriority="high"
            loading="eager"
            decoding="sync"
            className="h-14 w-14 sm:h-16 sm:w-16 rounded-full object-cover ring-1 ring-[#A67C52]/65 shadow-sm"
          />
        ) : null}
        <span className="font-editorial text-3xl sm:text-4xl font-semibold tracking-[0.06em] text-[#1C1917]">
          {brandName}
        </span>
        <span className="h-px w-12 bg-[#A67C52]/70" />
      </div>
    </div>
  );
}
