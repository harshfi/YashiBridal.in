import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="text-xs uppercase tracking-[0.2em] text-[#A67C52] font-semibold">404</p>
      <h1 className="font-editorial text-4xl sm:text-5xl text-[#1C1917]">
        Piece Not Found
      </h1>
      <p className="text-sm text-[#57534E]">
        The couture piece or page you requested is currently unavailable or has been archived.
      </p>
      <Link
        href="/products"
        className="inline-block px-6 py-3 bg-[#2C1810] text-white text-sm font-medium"
      >
        Explore Full Catalogue
      </Link>
    </div>
  );
}
