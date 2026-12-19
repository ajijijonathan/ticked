"use client";

import React from "react";

interface AmbientCanvasProps {
  intensity?: "vivid" | "subtle";
  accentColor?: string;
}

/**
 * Living GPU-accelerated atmospheric background with slowly drifting organic aurora orbs,
 * optional collection-reactive accent lighting, an architectural radially-masked dot matrix,
 * and tactile film grain.
 */
export function AmbientCanvas({
  intensity = "subtle",
  accentColor,
}: AmbientCanvasProps) {
  const isVivid = intensity === "vivid";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Primary Reactive Aurora Orb */}
      <div
        style={
          accentColor
            ? {
                backgroundColor: accentColor,
                opacity: isVivid ? 0.22 : 0.14,
              }
            : undefined
        }
        className={`absolute -left-[10%] -top-[16%] h-[42rem] w-[42rem] rounded-full blur-[120px] transition-colors duration-1000 animate-aurora-1 will-change-transform ${
          accentColor
            ? ""
            : isVivid
              ? "bg-ember-400/25 dark:bg-ember-500/[0.22]"
              : "bg-ember-400/[0.14] dark:bg-ember-500/[0.12]"
        }`}
      />

      {/* Secondary Deep Teal / Atmospheric Orb */}
      <div
        className={`absolute -right-[14%] top-[8%] h-[38rem] w-[38rem] rounded-full blur-[125px] animate-aurora-2 will-change-transform ${
          isVivid
            ? "bg-teal-500/20 dark:bg-teal-600/[0.20]"
            : "bg-teal-500/[0.11] dark:bg-teal-600/[0.10]"
        }`}
      />

      {/* Warm Amber Horizon Orb */}
      <div
        className={`absolute -bottom-[22%] left-[22%] h-[36rem] w-[36rem] rounded-full blur-[120px] animate-aurora-3 will-change-transform ${
          isVivid
            ? "bg-amber-400/[0.22] dark:bg-amber-500/[0.16]"
            : "bg-amber-400/[0.12] dark:bg-amber-500/[0.08]"
        }`}
      />

      {/* Radially Masked Dot Grid */}
      <div
        className={`atelier-dot-grid absolute inset-0 ${
          isVivid ? "opacity-80" : "opacity-55"
        }`}
      />

      {/* Tactile Fine Film Grain */}
      <div className="atelier-grain absolute inset-0 opacity-[0.03] mix-blend-multiply dark:opacity-[0.045] dark:mix-blend-soft-light" />
    </div>
  );
}
