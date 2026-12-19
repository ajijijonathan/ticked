"use client";

import React from "react";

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
  // Lead foreground-mid flock gliding across the upper sky
  {
    id: "bird-1",
    top: "14%",
    size: 40,
    variant: "a",
    flightDuration: "24s",
    flightDelay: "-3s",
    flapDuration: "0.72s",
    flapDelay: "0s",
    opacity: "opacity-65 dark:opacity-55",
  },
  {
    id: "bird-2",
    top: "18%",
    size: 30,
    variant: "a",
    flightDuration: "24s",
    flightDelay: "-1.4s",
    flapDuration: "0.66s",
    flapDelay: "-0.22s",
    opacity: "opacity-55 dark:opacity-45",
  },
  {
    id: "bird-3",
    top: "11%",
    size: 24,
    variant: "a",
    flightDuration: "26s",
    flightDelay: "-4.6s",
    flapDuration: "0.62s",
    flapDelay: "-0.4s",
    opacity: "opacity-45 dark:opacity-40",
  },
  // Second graceful thermal flock drifting higher/mid-sky
  {
    id: "bird-4",
    top: "27%",
    size: 34,
    variant: "b",
    flightDuration: "30s",
    flightDelay: "-14s",
    flapDuration: "0.78s",
    flapDelay: "-0.15s",
    opacity: "opacity-55 dark:opacity-45",
  },
  {
    id: "bird-5",
    top: "31%",
    size: 26,
    variant: "b",
    flightDuration: "30s",
    flightDelay: "-12.2s",
    flapDuration: "0.7s",
    flapDelay: "-0.35s",
    opacity: "opacity-45 dark:opacity-35",
  },
  // Distant horizon birds for atmospheric depth
  {
    id: "bird-6",
    top: "21%",
    size: 19,
    variant: "b",
    flightDuration: "38s",
    flightDelay: "-24s",
    flapDuration: "0.58s",
    flapDelay: "-0.1s",
    opacity: "opacity-35 dark:opacity-30",
  },
  {
    id: "bird-7",
    top: "9%",
    size: 21,
    variant: "a",
    flightDuration: "35s",
    flightDelay: "-19s",
    flapDuration: "0.64s",
    flapDelay: "-0.28s",
    opacity: "opacity-35 dark:opacity-30",
  },
  {
    id: "bird-8",
    top: "38%",
    size: 22,
    variant: "a",
    flightDuration: "32s",
    flightDelay: "-28s",
    flapDuration: "0.68s",
    flapDelay: "-0.45s",
    opacity: "opacity-35 dark:opacity-[0.28]",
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
        {/* Left articulated wing */}
        <g style={wingStyle} className="sky-wing-left">
          <path
            d="M32 23 C25 14, 14 11, 3 15 C11 16.5, 20 19.5, 29.5 25.5 Z"
            fill="currentColor"
          />
        </g>

        {/* Right articulated wing */}
        <g style={wingStyle} className="sky-wing-right">
          <path
            d="M32 23 C39 14, 50 11, 61 15 C53 16.5, 44 19.5, 34.5 25.5 Z"
            fill="currentColor"
          />
        </g>

        {/* Sleek bird body silhouette */}
        <ellipse cx="32" cy="24.2" rx="3.2" ry="1.8" fill="currentColor" />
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
 * Serene, atmospheric sky background with slow parallax clouds, warm sun/dusk horizon glow,
 * twilight stars (dark mode), and a gliding flock of wing-flapping birds.
 */
export function SkyBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Light-mode serene morning-to-golden-hour sky */}
      <div
        className="absolute inset-0 transition-opacity duration-700 dark:opacity-0"
        style={{
          background:
            "linear-gradient(180deg, #C7DFF0 0%, #DFECF6 28%, #EFECE8 62%, #F6E9DC 86%, #F5F2EB 100%)",
        }}
      />

      {/* Dark-mode deep twilight & ember dusk horizon sky */}
      <div
        className="absolute inset-0 opacity-0 transition-opacity duration-700 dark:opacity-100"
        style={{
          background:
            "linear-gradient(180deg, #070A12 0%, #0E1524 36%, #181B26 68%, #221714 90%, #110E0D 100%)",
        }}
      />

      {/* Warm sunlit glow (light mode) / subtle dusk ember horizon glow (dark mode) */}
      <div className="absolute -right-[8%] -top-[14%] h-[36rem] w-[36rem] rounded-full bg-amber-200/55 blur-[110px] dark:bg-indigo-500/[0.14]" />
      <div className="absolute -bottom-[18%] left-[12%] h-[30rem] w-[48rem] rounded-full bg-ember-400/[0.16] blur-[120px] dark:bg-ember-500/[0.18]" />

      {/* Gentle twilight stars (visible in dark mode only) */}
      <div className="absolute inset-0 hidden dark:block">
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

      {/* Gliding & wing-flapping flock of birds */}
      <div className="absolute inset-0">
        {FLOCK.map((bird) => (
          <FlyingBird key={bird.id} bird={bird} />
        ))}
      </div>

      {/* Subtle fine grain for tactile depth */}
      <div className="atelier-grain absolute inset-0 opacity-[0.025] mix-blend-multiply dark:opacity-[0.04] dark:mix-blend-soft-light" />
    </div>
  );
}
