"use client";

import React, { useEffect, useState } from "react";

export type SkyPhase = "dawn" | "day" | "sunset" | "night";

export function getSkyPhaseForHour(hour: number): SkyPhase {
  if (hour >= 5 && hour < 9) return "dawn";
  if (hour >= 9 && hour < 17) return "day";
  if (hour >= 17 && hour < 21) return "sunset";
  return "night";
}

interface SkyPalette {
  lightSky: string;
  darkSky: string;
  orbTopClass: string;
  orbBottomClass: string;
  showLightStars: boolean;
}

const SKY_PALETTES: Record<SkyPhase, SkyPalette> = {
  dawn: {
    lightSky:
      "linear-gradient(180deg, #C7D4EA 0%, #E2D9E3 28%, #F3DDD0 60%, #F7E7DA 84%, #F5F2EB 100%)",
    darkSky:
      "linear-gradient(180deg, #0B0E1A 0%, #17182B 36%, #261D28 68%, #2E1B16 90%, #110E0D 100%)",
    orbTopClass: "bg-rose-200/55 dark:bg-rose-400/[0.14]",
    orbBottomClass: "bg-amber-300/25 dark:bg-ember-500/[0.22]",
    showLightStars: false,
  },
  day: {
    lightSky:
      "linear-gradient(180deg, #C4DDF0 0%, #DEECF6 28%, #EFECE8 62%, #F6ECE1 86%, #F5F2EB 100%)",
    darkSky:
      "linear-gradient(180deg, #070A12 0%, #0E1524 36%, #181B26 68%, #221714 90%, #110E0D 100%)",
    orbTopClass: "bg-amber-200/55 dark:bg-indigo-500/[0.14]",
    orbBottomClass: "bg-ember-400/[0.16] dark:bg-ember-500/[0.18]",
    showLightStars: false,
  },
  sunset: {
    lightSky:
      "linear-gradient(180deg, #C7CFE4 0%, #E3C9C0 30%, #F1C9AC 60%, #F6DFC9 84%, #F5F2EB 100%)",
    darkSky:
      "linear-gradient(180deg, #090B15 0%, #161425 34%, #28191B 68%, #341A12 90%, #110E0D 100%)",
    orbTopClass: "bg-ember-300/45 dark:bg-ember-400/[0.16]",
    orbBottomClass: "bg-ember-500/25 dark:bg-ember-500/[0.24]",
    showLightStars: false,
  },
  night: {
    lightSky:
      "linear-gradient(180deg, #BBC7DC 0%, #D2DBE7 30%, #E6E6E8 62%, #EFECE8 85%, #F5F2EB 100%)",
    darkSky:
      "linear-gradient(180deg, #050810 0%, #0B1120 38%, #131724 70%, #1B1513 92%, #110E0D 100%)",
    orbTopClass: "bg-indigo-200/45 dark:bg-indigo-400/[0.16]",
    orbBottomClass: "bg-amber-300/15 dark:bg-ember-500/[0.14]",
    showLightStars: true,
  },
};

interface BirdSpec {
  id: string;
  top: string;
  size: number;
  variant: "a" | "b";
  flightDuration: string;
  flightDelay: string;
  flapDuration: string;
  flapDelay: string;
  opacity: string;
}

const FLOCK: BirdSpec[] = [
  {
    id: "bird-1",
    top: "14%",
    size: 36,
    variant: "a",
    flightDuration: "26s",
    flightDelay: "-3s",
    flapDuration: "0.74s",
    flapDelay: "0s",
    opacity: "opacity-55 dark:opacity-50",
  },
  {
    id: "bird-2",
    top: "18%",
    size: 27,
    variant: "a",
    flightDuration: "26s",
    flightDelay: "-1.4s",
    flapDuration: "0.68s",
    flapDelay: "-0.22s",
    opacity: "opacity-45 dark:opacity-40",
  },
  {
    id: "bird-3",
    top: "11%",
    size: 22,
    variant: "a",
    flightDuration: "28s",
    flightDelay: "-4.6s",
    flapDuration: "0.64s",
    flapDelay: "-0.4s",
    opacity: "opacity-40 dark:opacity-35",
  },
  {
    id: "bird-4",
    top: "27%",
    size: 30,
    variant: "b",
    flightDuration: "32s",
    flightDelay: "-14s",
    flapDuration: "0.8s",
    flapDelay: "-0.15s",
    opacity: "opacity-45 dark:opacity-40",
  },
  {
    id: "bird-5",
    top: "21%",
    size: 18,
    variant: "b",
    flightDuration: "40s",
    flightDelay: "-24s",
    flapDuration: "0.6s",
    flapDelay: "-0.1s",
    opacity: "opacity-30 dark:opacity-[0.28]",
  },
];

interface PaperPlaneSpec {
  id: string;
  top: string;
  scale: number;
  variant: "a" | "b";
  duration: string;
  delay: string;
  opacity: string;
}

const PAPER_PLANES: PaperPlaneSpec[] = [
  {
    id: "plane-1",
    top: "20%",
    scale: 1,
    variant: "a",
    duration: "36s",
    delay: "-9s",
    opacity: "opacity-55 dark:opacity-50",
  },
  {
    id: "plane-2",
    top: "68%",
    scale: 0.86,
    variant: "b",
    duration: "48s",
    delay: "-26s",
    opacity: "opacity-45 dark:opacity-40",
  },
  {
    id: "plane-3",
    top: "42%",
    scale: 0.72,
    variant: "a",
    duration: "56s",
    delay: "-41s",
    opacity: "opacity-35 dark:opacity-30",
  },
];

interface CloudSpec {
  id: string;
  top: string;
  width: number;
  duration: string;
  delay: string;
  opacity: string;
}

const CLOUDS: CloudSpec[] = [
  {
    id: "cloud-1",
    top: "8%",
    width: 340,
    duration: "82s",
    delay: "-18s",
    opacity: "opacity-75 dark:opacity-[0.12]",
  },
  {
    id: "cloud-2",
    top: "22%",
    width: 260,
    duration: "68s",
    delay: "-46s",
    opacity: "opacity-65 dark:opacity-[0.09]",
  },
  {
    id: "cloud-3",
    top: "52%",
    width: 420,
    duration: "96s",
    delay: "-62s",
    opacity: "opacity-55 dark:opacity-[0.08]",
  },
  {
    id: "cloud-4",
    top: "14%",
    width: 210,
    duration: "58s",
    delay: "-5s",
    opacity: "opacity-50 dark:opacity-[0.08]",
  },
];

const STARS = [
  { left: "9%", top: "10%", size: 2.5, duration: "3.6s", delay: "0s" },
  { left: "18%", top: "22%", size: 2, duration: "4.4s", delay: "-1.2s" },
  { left: "27%", top: "8%", size: 3, duration: "5.1s", delay: "-2.5s" },
  { left: "39%", top: "16%", size: 2, duration: "3.9s", delay: "-0.6s" },
  { left: "51%", top: "9%", size: 2.5, duration: "4.8s", delay: "-3.1s" },
  { left: "63%", top: "19%", size: 2, duration: "3.5s", delay: "-1.9s" },
  { left: "74%", top: "11%", size: 3, duration: "5.4s", delay: "-0.4s" },
  { left: "86%", top: "15%", size: 2, duration: "4.1s", delay: "-2.2s" },
  { left: "92%", top: "26%", size: 2.5, duration: "4.6s", delay: "-1.5s" },
  { left: "14%", top: "36%", size: 2, duration: "5.2s", delay: "-2.8s" },
  { left: "44%", top: "29%", size: 1.8, duration: "3.8s", delay: "-0.9s" },
  { left: "79%", top: "31%", size: 2, duration: "4.3s", delay: "-3.4s" },
];

function FlyingBird({ bird }: { bird: BirdSpec }) {
  const flightStyle = {
    top: bird.top,
    "--flight-duration": bird.flightDuration,
    "--flight-delay": bird.flightDelay,
  } as React.CSSProperties;

  const wingStyle = {
    "--flap-duration": bird.flapDuration,
    "--flap-delay": bird.flapDelay,
  } as React.CSSProperties;

  return (
    <div
      style={flightStyle}
      className={`absolute left-0 ${
        bird.variant === "a" ? "sky-bird-a" : "sky-bird-b"
      } ${bird.opacity}`}
    >
      <svg
        width={bird.size}
        height={Math.round(bird.size * 0.56)}
        viewBox="0 0 64 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible text-[#2E2A26] dark:text-[#EADCD0]"
      >
        <g style={wingStyle} className="sky-wing-left">
          <path
            d="M32 23 C25 14, 14 11, 3 15 C11 16.5, 20 19.5, 29.5 25.5 Z"
            fill="currentColor"
          />
        </g>
        <g style={wingStyle} className="sky-wing-right">
          <path
            d="M32 23 C39 14, 50 11, 61 15 C53 16.5, 44 19.5, 34.5 25.5 Z"
            fill="currentColor"
          />
        </g>
        <ellipse cx="32" cy="24.2" rx="3.2" ry="1.8" fill="currentColor" />
      </svg>
    </div>
  );
}

/**
 * Editorial origami paper plane with a delicate fading dashed ink contrail.
 */
function OrigamiPaperPlane({ plane }: { plane: PaperPlaneSpec }) {
  const style = {
    top: plane.top,
    "--plane-duration": plane.duration,
    "--plane-delay": plane.delay,
  } as React.CSSProperties;

  const width = Math.round(138 * plane.scale);
  const height = Math.round(38 * plane.scale);

  return (
    <div
      style={style}
      className={`absolute left-0 ${
        plane.variant === "a" ? "sky-plane-a" : "sky-plane-b"
      } ${plane.opacity}`}
    >
      <svg
        width={width}
        height={height}
        viewBox="0 0 138 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        <defs>
          <linearGradient
            id={`trail-${plane.id}`}
            x1="0"
            y1="24"
            x2="94"
            y2="16"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#D95D39" stopOpacity="0" />
            <stop offset="65%" stopColor="#D95D39" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#D95D39" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {/* Fading dashed paper-ink trail */}
        <path
          d="M2 27 C28 31, 60 22, 95 16"
          stroke={`url(#trail-${plane.id})`}
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeDasharray="4 6"
        />

        {/* Crisp folded origami paper plane */}
        <g transform="translate(96, 4)">
          {/* Upper sunlit wing */}
          <path
            d="M36 9 L1 2 L9 14 Z"
            className="fill-[#FFFDF9] stroke-[#2C2622]/30 dark:fill-[#FAF6F0]/90 dark:stroke-white/30"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Inner crease shadow */}
          <path
            d="M36 9 L9 14 L12 22 Z"
            className="fill-[#E7DDD0] dark:fill-[#B8ADA2]"
          />
          {/* Lower wing */}
          <path
            d="M36 9 L12 22 L19 16.5 Z"
            className="fill-[#F3ECE2] stroke-[#2C2622]/25 dark:fill-[#E6DED3]/85 dark:stroke-white/25"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          {/* Ember accent fold line */}
          <path
            d="M36 9 L9 14"
            stroke="#D95D39"
            strokeOpacity="0.55"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}

function SoftCloud({ cloud }: { cloud: CloudSpec }) {
  const style = {
    top: cloud.top,
    width: `${cloud.width}px`,
    "--cloud-duration": cloud.duration,
    "--cloud-delay": cloud.delay,
  } as React.CSSProperties;

  return (
    <div style={style} className={`sky-cloud absolute left-0 ${cloud.opacity}`}>
      <svg
        viewBox="0 0 360 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full text-white dark:text-[#D9C7BA]"
      >
        <defs>
          <linearGradient
            id={`grad-${cloud.id}`}
            x1="180"
            y1="10"
            x2="180"
            y2="115"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.95" />
            <stop offset="75%" stopColor="currentColor" stopOpacity="0.52" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M38 96 C20 96, 8 84, 12 70 C15 58, 28 52, 42 54 C48 34, 70 22, 95 26 C112 10, 146 6, 174 18 C196 4, 236 8, 254 28 C276 24, 302 36, 308 56 C328 56, 346 68, 346 84 C346 95, 334 102, 318 102 L48 102 Z"
          fill={`url(#grad-${cloud.id})`}
        />
      </svg>
    </div>
  );
}

/**
 * Time-of-day living sky synced to the visitor's real local clock (Dawn, Day, Sunset, Night),
 * featuring slow parallax clouds, twinkling twilight stars, calm gliding birds, and
 * editorial origami paper planes drifting lazily with fading dashed ink trails.
 */
export function SkyBackdrop() {
  const [phase, setPhase] = useState<SkyPhase>("day");

  useEffect(() => {
    const syncPhase = () => {
      setPhase(getSkyPhaseForHour(new Date().getHours()));
    };
    syncPhase();
    const timer = window.setInterval(syncPhase, 10 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const palette = SKY_PALETTES[phase];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Light-mode time-of-day living sky */}
      <div
        className="absolute inset-0 transition-all duration-1000 dark:opacity-0"
        style={{ background: palette.lightSky }}
      />

      {/* Dark-mode time-of-day living sky */}
      <div
        className="absolute inset-0 opacity-0 transition-all duration-1000 dark:opacity-100"
        style={{ background: palette.darkSky }}
      />

      {/* Living sun / dusk / moonlit atmosphere orbs */}
      <div
        className={`absolute -right-[8%] -top-[14%] h-[36rem] w-[36rem] rounded-full blur-[110px] transition-colors duration-1000 ${palette.orbTopClass}`}
      />
      <div
        className={`absolute -bottom-[18%] left-[12%] h-[30rem] w-[48rem] rounded-full blur-[120px] transition-colors duration-1000 ${palette.orbBottomClass}`}
      />

      {/* Twinkling stars (always in dark mode, softly visible in light mode at night) */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${
          palette.showLightStars
            ? "opacity-45 dark:opacity-100"
            : "opacity-0 dark:opacity-100"
        }`}
      >
        {STARS.map((star, idx) => (
          <span
            key={idx}
            style={
              {
                left: star.left,
                top: star.top,
                width: `${star.size}px`,
                height: `${star.size}px`,
                "--twinkle-duration": star.duration,
                "--twinkle-delay": star.delay,
              } as React.CSSProperties
            }
            className="sky-star absolute rounded-full bg-[#FAF6F0] shadow-[0_0_8px_rgba(250,246,240,0.65)]"
          />
        ))}
      </div>

      {/* Drifting parallax clouds */}
      <div className="absolute inset-0">
        {CLOUDS.map((cloud) => (
          <SoftCloud key={cloud.id} cloud={cloud} />
        ))}
      </div>

      {/* Calm gliding flock of birds */}
      <div className="absolute inset-0">
        {FLOCK.map((bird) => (
          <FlyingBird key={bird.id} bird={bird} />
        ))}
      </div>

      {/* Minimalist origami paper planes with fading dashed ink trails */}
      <div className="absolute inset-0">
        {PAPER_PLANES.map((plane) => (
          <OrigamiPaperPlane key={plane.id} plane={plane} />
        ))}
      </div>

      {/* Subtle fine grain for tactile depth */}
      <div className="atelier-grain absolute inset-0 opacity-[0.025] mix-blend-multiply dark:opacity-[0.04] dark:mix-blend-soft-light" />
    </div>
  );
}
