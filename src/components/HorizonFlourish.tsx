"use client";

import React from "react";

/**
 * One-shot editorial fountain-pen ink stroke along the bottom horizon.
 * Gently draws a calm horizon line with a minimalist checkmark flourish once on load,
 * then rests completely still — zero ongoing motion competing with the auth form.
 */
export function HorizonFlourish() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-20 overflow-hidden select-none sm:h-24"
    >
      <svg
        viewBox="0 0 1440 110"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        <defs>
          <linearGradient
            id="horizon-ink-grad"
            x1="0"
            y1="0"
            x2="1440"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#D95D39" stopOpacity="0" />
            <stop offset="18%" stopColor="#D95D39" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#D95D39" stopOpacity="0.58" />
            <stop offset="56%" stopColor="#D95D39" stopOpacity="0.62" />
            <stop offset="84%" stopColor="#D95D39" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#D95D39" stopOpacity="0" />
          </linearGradient>

          <linearGradient
            id="horizon-paper-echo"
            x1="0"
            y1="0"
            x2="1440"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
            <stop offset="25%" stopColor="currentColor" stopOpacity="0.11" />
            <stop offset="75%" stopColor="currentColor" stopOpacity="0.11" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Whisper-soft secondary horizon echo */}
        <path
          d="M0 86 Q 360 72, 720 82 T 1440 78"
          stroke="url(#horizon-paper-echo)"
          strokeWidth="1"
          className="text-ink dark:text-[#FAF6F0]"
        />

        {/* Primary one-shot calligraphic horizon line with centered checkmark flourish */}
        <path
          d="M 40 82 C 260 80, 480 84, 676 76 C 692 75.5, 702 80, 712 91 C 722 76, 738 56, 760 44 C 750 61, 756 76, 782 78 C 960 86, 1180 74, 1400 79"
          stroke="url(#horizon-ink-grad)"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ "--ink-length": 1520 } as React.CSSProperties}
          className="horizon-ink-stroke"
        />

        {/* Delicate resting ink accent dot beside the checkmark crest */}
        <circle
          cx="774"
          cy="43"
          r="2.4"
          className="horizon-ink-dot fill-ember-500/75 dark:fill-ember-400/80"
        />
      </svg>
    </div>
  );
}
