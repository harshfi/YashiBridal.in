"use client";

import React from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
      <h1 className="text-2xl font-semibold text-slate-900">
        Administrative Action Error
      </h1>
      <p className="text-sm text-slate-600 max-w-md">
        {error.message || "An unexpected error occurred while loading this page."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="px-4 py-2 rounded-md bg-[#2C1810] text-white text-sm font-medium"
      >
        Retry
      </button>
    </div>
  );
}
