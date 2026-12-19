import React, { useId } from "react";

interface TickedLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

/**
 * Bespoke geometric emblem for Ticked — an anodized obsidian squircle framing
 * an open precision completion seal pierced by a sculpted two-tone ember tick.
 */
export function TickedLogo({ size = "md", className = "" }: TickedLogoProps) {
  const uid = useId().replace(/:/g, "");

  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-[10px]"
      : size === "lg"
        ? "h-12 w-12 rounded-[16px]"
        : size === "xl"
          ? "h-14 w-14 rounded-[18px]"
          : "h-10 w-10 rounded-[13px]";

  return (
    <span
      className={`group/logo relative inline-flex shrink-0 items-center justify-center overflow-hidden shadow-[0_2px_6px_rgba(12,11,10,0.18),0_8px_18px_-6px_rgba(217,93,57,0.28)] ring-1 ring-inset ring-white/[0.14] transition-transform duration-300 ease-out dark:shadow-[0_2px_10px_rgba(0,0,0,0.55),0_8px_22px_-6px_rgba(232,115,74,0.32)] dark:ring-white/[0.16] ${dims} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 512 512"
        fill="none"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Anodized obsidian surface */}
          <linearGradient
            id={`${uid}-bg`}
            x1="256"
            y1="0"
            x2="256"
            y2="512"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#262320" />
            <stop offset="48%" stopColor="#161412" />
            <stop offset="100%" stopColor="#0C0B0A" />
          </linearGradient>

          {/* Subtle upper-right ember aura */}
          <radialGradient
            id={`${uid}-glow`}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(392 128) rotate(135) scale(290)"
          >
            <stop offset="0%" stopColor="#F27D52" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#D95D39" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#D95D39" stopOpacity="0" />
          </radialGradient>

          {/* Metallic top-edge inner bezel */}
          <linearGradient
            id={`${uid}-bevel`}
            x1="256"
            y1="8"
            x2="256"
            y2="504"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFF9F2" stopOpacity="0.26" />
            <stop offset="35%" stopColor="#FFF9F2" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#FFF9F2" stopOpacity="0.02" />
          </linearGradient>

          {/* Precision completion ring gradient */}
          <linearGradient
            id={`${uid}-ring`}
            x1="112"
            y1="112"
            x2="396"
            y2="396"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FAF6F0" stopOpacity="0.96" />
            <stop offset="60%" stopColor="#E6DFD4" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#B8AFA3" stopOpacity="0.48" />
          </linearGradient>

          {/* Ivory descending arm — subtly shaded as it tucks under the ember blade */}
          <linearGradient
            id={`${uid}-arm-left`}
            x1="170"
            y1="252"
            x2="236"
            y2="318"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFDF9" />
            <stop offset="62%" stopColor="#EBE4DA" />
            <stop offset="100%" stopColor="#A99F94" />
          </linearGradient>

          {/* Molten ember ascending blade */}
          <linearGradient
            id={`${uid}-arm-right`}
            x1="226"
            y1="320"
            x2="408"
            y2="138"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#C44622" />
            <stop offset="48%" stopColor="#E3643B" />
            <stop offset="100%" stopColor="#FF966B" />
          </linearGradient>
        </defs>

        {/* Tile background & subtle ember lighting */}
        <rect width="512" height="512" fill={`url(#${uid}-bg)`} />
        <rect width="512" height="512" fill={`url(#${uid}-glow)`} />

        {/* Subtle inner bevel */}
        <rect
          x="10"
          y="10"
          width="492"
          height="492"
          rx="106"
          stroke={`url(#${uid}-bevel)`}
          strokeWidth="6"
        />

        {/* Open precision completion ring (304 deg arc, symmetric aperture at -62 deg to -6 deg) */}
        <path
          d="M 399.2 241 A 144 144 0 1 1 323.6 128.9"
          stroke={`url(#${uid}-ring)`}
          strokeWidth="28"
          strokeLinecap="round"
        />

        {/* Sculpted two-tone tick: ivory descending stroke */}
        <path
          d="M 170 252 L 232 314"
          stroke={`url(#${uid}-arm-left)`}
          strokeWidth="44"
          strokeLinecap="round"
        />

        {/* Sculpted two-tone tick: molten ember ascending blade piercing the seal */}
        <path
          d="M 232 314 L 404 142"
          stroke={`url(#${uid}-arm-right)`}
          strokeWidth="46"
          strokeLinecap="round"
        />

        {/* Fine enamel specular highlight along upper-left edge of the ember blade */}
        <path
          d="M 244 288 L 392 140"
          stroke="#FFF0E8"
          strokeOpacity="0.28"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

interface TickedBrandProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Full Ticked brand lockup pairing the bespoke emblem with tight-tracked editorial typography.
 */
export function TickedBrand({ size = "sm", className = "" }: TickedBrandProps) {
  const textClass =
    size === "lg"
      ? "text-2xl tracking-[-0.035em]"
      : size === "md"
        ? "text-[19px] tracking-[-0.03em]"
        : "text-[16px] tracking-[-0.03em]";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <TickedLogo size={size} />
      <span
        className={`font-semibold leading-none text-ink dark:text-[#FAF7F2] ${textClass}`}
      >
        Ticked
      </span>
    </span>
  );
}
