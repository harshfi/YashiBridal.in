"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { RotateCcw, ZoomIn, ZoomOut, Play, Pause, Maximize2, Box } from "lucide-react";

const LazyThreeCanvas = dynamic(() => import("./ThreeProductCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#F3EFE9] text-xs uppercase tracking-[0.18em] text-[#78716C]">
      Preparing Interactive 3D View...
    </div>
  ),
});

interface Product3DShowcaseProps {
  modelUrl?: string | null;
  posterUrl?: string | null;
  altText: string;
  className?: string;
}

export function Product3DShowcase({
  modelUrl,
  posterUrl,
  altText,
  className = "aspect-[4/5]",
}: Product3DShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [interactiveEnabled, setInteractiveEnabled] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [zoomDelta, setZoomDelta] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (mq.matches) setAutoRotate(false);

    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
          if (entry.isIntersecting) setInteractiveEnabled(true);
        }
      },
      { rootMargin: "120px" }
    );

    if (containerRef.current) observer.observe(containerRef.current);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
    };
  }, []);

  if (!modelUrl) {
    // Layered editorial perspective fallback when no genuine 3D model exists
    return (
      <div
        className={`relative overflow-hidden bg-[#F3EFE9] border border-[#E7E1D8] group ${className}`}
      >
        {posterUrl ? (
          <img
            src={posterUrl}
            alt={altText}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : null}
        <div className="pointer-events-none absolute inset-4 border border-white/30" />
      </div>
    );
  }

  const paused = !inView || tabHidden;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#F3EFE9] border border-[#E7E1D8] ${className}`}
    >
      {interactiveEnabled ? (
        <LazyThreeCanvas
          modelUrl={modelUrl}
          posterUrl={posterUrl}
          altText={altText}
          autoRotate={autoRotate && !reducedMotion}
          resetTrigger={resetTrigger}
          zoomDelta={zoomDelta}
          paused={paused}
        />
      ) : posterUrl ? (
        <img
          src={posterUrl}
          alt={altText}
          className="w-full h-full object-cover"
        />
      ) : null}

      <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-white/90 backdrop-blur px-2.5 py-1 text-[11px] uppercase tracking-[0.14em] text-[#2C1810] border border-[#E7E1D8]">
        <Box className="w-3.5 h-3.5 text-[#A67C52]" />
        Interactive 3D
      </div>

      {/* Accessible alternative controls for keyboard & touch users */}
      <div
        className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-white/92 backdrop-blur p-1.5 border border-[#E7E1D8] shadow-sm"
        role="toolbar"
        aria-label="3D viewer controls"
      >
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          aria-label={autoRotate ? "Pause 3D rotation" : "Resume 3D rotation"}
          title={autoRotate ? "Pause rotation" : "Auto-rotate"}
          className="p-1.5 text-[#1C1917] hover:bg-[#F3EFE9]"
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setZoomDelta((z) => z + 1)}
          aria-label="Zoom in 3D view"
          title="Zoom in"
          className="p-1.5 text-[#1C1917] hover:bg-[#F3EFE9]"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoomDelta((z) => z - 1)}
          aria-label="Zoom out 3D view"
          title="Zoom out"
          className="p-1.5 text-[#1C1917] hover:bg-[#F3EFE9]"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setResetTrigger((r) => r + 1)}
          aria-label="Reset 3D camera"
          title="Reset camera"
          className="p-1.5 text-[#1C1917] hover:bg-[#F3EFE9]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => containerRef.current?.requestFullscreen?.()}
          aria-label="Fullscreen 3D view"
          title="Fullscreen"
          className="p-1.5 text-[#1C1917] hover:bg-[#F3EFE9] hidden sm:inline-flex"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
