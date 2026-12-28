"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="text-xs uppercase tracking-[0.2em] text-[#A67C52] font-semibold">
        Storefront Notice
      </p>
      <h1 className="font-editorial text-4xl text-[#1C1917]">
        Something went wrong while loading this page
      </h1>
      <p className="text-sm text-[#57534E]">
        Please try refreshing the page or return to the couture catalogue.
      </p>
      <div className="flex items-center justify-center gap-4 pt-2">
        <button
          type="button"
          onClick={reset}
          className="px-6 py-3 bg-[#2C1810] text-white text-sm font-medium"
        >
          Try Again
        </button>
        <Link
          href="/products"
          className="px-6 py-3 border border-[#E7E1D8] bg-white text-sm font-medium"
        >
          Browse Catalogue
        </Link>
      </div>
    </div>
  );
}
