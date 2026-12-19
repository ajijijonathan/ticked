"use client";

import React, { useEffect, useRef } from "react";

interface Point {
  x: number;
  y: number;
}

interface Bee {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  heading: number;
  scale: number;
  wingPhase: number;
  wingSpeed: number;
  buzzPhase: number;
  stagger: number;
  arcBend: number;
  // Smooth parametric endpoints
  fromX: number;
  fromY: number;
  wordX: number;
  wordY: number;
  scatterX: number;
  scatterY: number;
  driftPhase: number;
  driftRadiusX: number;
  driftRadiusY: number;
}

const SWARM_WORDS = ["TICKED", "FOCUS", "DONE", "CALM", "PLAN"] as const;
const SPRITE_FRAMES = 6;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** C2-continuous smootherstep for silky zero-jerk acceleration & deceleration */
function smootherstep(t: number): number {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Shortest-angle interpolation so bee headings turn smoothly without spinning */
function lerpAngle(current: number, target: number, factor: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

/**
 * Pre-renders crisp retina bee sprites (multiple wing-flap angles) once into offscreen canvases
 * so the 60fps animation loop does pure GPU drawImage blits with zero gradients/clipping per frame.
 */
function buildBeeSprites(isDark: boolean, dpr: number): HTMLCanvasElement[] {
  const baseSize = 26;
  const pxSize = Math.round(baseSize * dpr);
  const half = baseSize / 2;
  const s = 4.2;

  return Array.from({ length: SPRITE_FRAMES }, (_, frameIdx) => {
    const c = document.createElement("canvas");
    c.width = pxSize;
    c.height = pxSize;
    const g = c.getContext("2d");
    if (!g) return c;

    g.scale(dpr, dpr);
    g.translate(half, half);

    // Subtle warm honey glow in dark mode baked right into sprite (zero per-frame gradient cost!)
    if (isDark) {
      const aura = g.createRadialGradient(0, 0, 0, 0, 0, s * 2.5);
      aura.addColorStop(0, "rgba(255, 192, 98, 0.34)");
      aura.addColorStop(1, "rgba(255, 192, 98, 0)");
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, 0, s * 2.5, 0, Math.PI * 2);
      g.fill();
    }

    const wingFlutter =
      Math.sin((frameIdx / SPRITE_FRAMES) * Math.PI * 2) * 0.55;
    g.fillStyle = isDark
      ? "rgba(255, 249, 238, 0.62)"
      : "rgba(255, 253, 248, 0.86)";
    g.strokeStyle = isDark
      ? "rgba(255, 240, 214, 0.24)"
      : "rgba(42, 36, 30, 0.2)";
    g.lineWidth = 0.55;

    // Upper wing
    g.save();
    g.translate(-s * 0.08, -s * 0.34);
    g.rotate(-0.62 + wingFlutter);
    g.beginPath();
    g.ellipse(0, -s * 0.64, s * 0.45, s * 0.85, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();

    // Lower wing
    g.save();
    g.translate(-s * 0.08, s * 0.34);
    g.rotate(0.62 - wingFlutter);
    g.beginPath();
    g.ellipse(0, s * 0.64, s * 0.45, s * 0.85, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();

    // Honey-gold rounded bee body
    const bodyGrad = g.createLinearGradient(-s * 1.15, 0, s * 1.15, 0);
    bodyGrad.addColorStop(0, isDark ? "#F9C462" : "#EA9E2B");
    bodyGrad.addColorStop(0.65, isDark ? "#E88B38" : "#D97524");
    bodyGrad.addColorStop(1, isDark ? "#26201B" : "#1B1714");

    g.fillStyle = bodyGrad;
    g.beginPath();
    g.ellipse(0, 0, s * 1.18, s * 0.72, 0, 0, Math.PI * 2);
    g.fill();

    // Crisp charcoal stripes baked once inside sprite
    g.save();
    g.beginPath();
    g.ellipse(0, 0, s * 1.18, s * 0.72, 0, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = isDark ? "#1B1613" : "#181411";
    g.fillRect(-s * 0.56, -s, s * 0.28, s * 2);
    g.fillRect(-s * 0.04, -s, s * 0.28, s * 2);
    g.fillRect(s * 0.54, -s, s * 0.6, s * 2);
    g.restore();

    return c;
  });
}

interface WordAsset {
  points: Point[];
  glowLight: HTMLCanvasElement;
  glowDark: HTMLCanvasElement;
}

/**
 * Samples balanced letter points and pre-renders soft glow bitmaps ONCE per word/resize
 * so zero shadowBlur or text rasterization ever runs during animation frames.
 */
function buildWordAsset(
  word: string,
  width: number,
  height: number,
  targetCount: number
): WordAsset {
  const w = Math.max(320, Math.floor(width));
  const h = Math.max(176, Math.floor(height));

  const maxWordWidth = Math.min(w * 0.78, 700);
  const baseFontSize = Math.min(
    h * 0.56,
    maxWordWidth / Math.max(word.length * 0.78, 3.2)
  );
  const fontSize = Math.max(42, Math.min(92, Math.round(baseFontSize)));
  const letterSpacing = Math.round(fontSize * 0.15);
  const fontSpec = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Inter, sans-serif`;

  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const octx = off.getContext("2d");

  const drawTrackedText = (
    ctx: CanvasRenderingContext2D,
    fillStyle: string,
    shadowColor?: string,
    shadowBlur = 0
  ) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = fontSpec;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fillStyle;
    if (shadowColor && shadowBlur > 0) {
      ctx.shadowColor = shadowColor;
      ctx.shadowBlur = shadowBlur;
    }
    const chars = word.split("");
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const totalWidth =
      widths.reduce((sum, cw) => sum + cw, 0) +
      letterSpacing * Math.max(0, chars.length - 1);
    let cursorX = (w - totalWidth) / 2;
    const centerY = h * 0.56;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cursorX + widths[i] / 2, centerY);
      cursorX += widths[i] + letterSpacing;
    }
  };

  const candidates: Point[] = [];
  if (octx) {
    drawTrackedText(octx, "#000000");
    const imageData = octx.getImageData(0, 0, w, h).data;
    const step = Math.max(3, Math.round(fontSize / 16));
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        if (imageData[(y * w + x) * 4 + 3] > 130) {
          candidates.push({ x, y });
        }
      }
    }
  }

  let points: Point[] = [];
  if (candidates.length > 0) {
    candidates.sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
    if (candidates.length <= targetCount) {
      points = Array.from({ length: targetCount }, (_, i) => {
        const base = candidates[i % candidates.length];
        return { x: base.x, y: base.y };
      });
    } else {
      const stride = candidates.length / targetCount;
      points = Array.from({ length: targetCount }, (_, i) => {
        const idx = Math.min(
          candidates.length - 1,
          Math.floor(i * stride + stride * 0.5)
        );
        return candidates[idx];
      });
    }
  }

  const glowLight = document.createElement("canvas");
  glowLight.width = w;
  glowLight.height = h;
  const gl = glowLight.getContext("2d");
  if (gl) {
    drawTrackedText(
      gl,
      "rgba(217, 138, 28, 0.95)",
      "rgba(217, 138, 28, 0.9)",
      16
    );
  }

  const glowDark = document.createElement("canvas");
  glowDark.width = w;
  glowDark.height = h;
  const gd = glowDark.getContext("2d");
  if (gd) {
    drawTrackedText(
      gd,
      "rgba(248, 190, 92, 0.95)",
      "rgba(248, 174, 72, 0.95)",
      18
    );
  }

  return { points, glowLight, glowDark };
}

interface BeeSwarmFooterProps {
  paused?: boolean;
}

/**
 * Silky-smooth, zero-lag canvas bee swarm along the bottom of wide-desktop auth pages.
 * Automatically stays off on screens under 1280px (zero GPU/battery cost), uses subtle
 * opacity and smaller bee scale, and smoothly eases to rest whenever a user focuses a form input.
 */
export function BeeSwarmFooter({ paused = false }: BeeSwarmFooterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedPropRef = useRef(paused);
  const [isInputFocused, setIsInputFocused] = React.useState(false);

  useEffect(() => {
    pausedPropRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const isEditable = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    };

    const onFocusIn = (e: FocusEvent) => {
      if (isEditable(e.target)) setIsInputFocused(true);
    };
    const onFocusOut = () => {
      // Wait a tick so moving focus from email -> password doesn't flicker
      window.requestAnimationFrame(() => {
        setIsInputFocused(isEditable(document.activeElement));
      });
    };

    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  const inputFocusedRef = useRef(isInputFocused);
  useEffect(() => {
    inputFocusedRef.current = isInputFocused;
  }, [isInputFocused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const mqWide = window.matchMedia("(min-width: 1280px)");
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let isWideDesktop = mqWide.matches;
    let reducedMotion = mqReduced.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let beeCount = 74;
    let bees: Bee[] = [];
    let wordAssets: WordAsset[] = [];
    let lightSprites: HTMLCanvasElement[] = [];
    let darkSprites: HTMLCanvasElement[] = [];
    let wordIndex = 0;
    let rafId = 0;
    let sceneBuilt = false;

    // Track theme via MutationObserver instead of querying classList every frame
    let isDark = document.documentElement.classList.contains("dark");
    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const assignNextWordAndScatter = (idx: number, useCurrentAsFrom: boolean) => {
      const asset = wordAssets[idx];
      if (!asset || asset.points.length === 0) return;

      const sortedBees = [...bees].sort((a, b) => a.x - b.x);
      const sortedPts = [...asset.points].sort((a, b) => a.x - b.x);

      for (let i = 0; i < sortedBees.length; i++) {
        const bee = sortedBees[i];
        const pt = sortedPts[i % sortedPts.length];
        if (useCurrentAsFrom) {
          bee.fromX = bee.x;
          bee.fromY = bee.y;
        }
        bee.wordX = pt.x;
        bee.wordY = pt.y;
        // Spread scatter destinations organically across the whole horizon band
        const normX = i / Math.max(1, sortedBees.length - 1);
        const jitterX = (Math.random() - 0.5) * 0.24;
        bee.scatterX =
          width * Math.max(0.04, Math.min(0.96, 0.06 + normX * 0.88 + jitterX));
        bee.scatterY = height * (0.14 + Math.random() * 0.74);
        // Gentle left-to-right staggered wave (0..0.16)
        bee.stagger = normX * 0.15 + Math.random() * 0.04;
        bee.arcBend = (Math.random() - 0.5) * 76;
      }
    };

    const rebuildScene = () => {
      if (!isWideDesktop) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 100 || rect.height < 60) return;
      width = Math.max(320, rect.width);
      height = Math.max(160, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      lightSprites = buildBeeSprites(false, dpr);
      darkSprites = buildBeeSprites(true, dpr);

      beeCount = 74;
      wordAssets = SWARM_WORDS.map((word) =>
        buildWordAsset(word, width, height, beeCount)
      );

      const firstPts = wordAssets[wordIndex]?.points ?? [];
      bees = Array.from({ length: beeCount }, (_, i) => {
        const pt = firstPts[i % Math.max(1, firstPts.length)] ?? {
          x: width * 0.5,
          y: height * 0.56,
        };
        const startX = reducedMotion
          ? pt.x
          : width * (0.04 + Math.random() * 0.92);
        const startY = reducedMotion
          ? pt.y
          : height * (0.16 + Math.random() * 0.72);
        return {
          x: startX,
          y: startY,
          prevX: startX,
          prevY: startY,
          heading: -0.25,
          scale: 0.56 + Math.random() * 0.22,
          wingPhase: Math.random() * SPRITE_FRAMES,
          wingSpeed: 0.36 + Math.random() * 0.14,
          buzzPhase: Math.random() * Math.PI * 2,
          stagger: 0,
          arcBend: (Math.random() - 0.5) * 64,
          fromX: startX,
          fromY: startY,
          wordX: pt.x,
          wordY: pt.y,
          scatterX: width * (0.04 + Math.random() * 0.92),
          scatterY: height * (0.14 + Math.random() * 0.74),
          driftPhase: Math.random() * Math.PI * 2,
          driftRadiusX: 10 + Math.random() * 14,
          driftRadiusY: 5 + Math.random() * 9,
        };
      });

      assignNextWordAndScatter(wordIndex, false);
      sceneBuilt = true;
    };

    const CYCLE_SECONDS = 13.5;
    const SPRITE_DRAW_SIZE = 26;
    let elapsed = 0;
    let motionFactor = 1;
    let lastTime = performance.now();

    const frame = (now: number) => {
      if (!isWideDesktop) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(frame);
      if (document.visibilityState === "hidden" || !sceneBuilt) {
        lastTime = now;
        return;
      }

      const rawDt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      // Smoothly decelerate to calm rest while typing in an input or externally paused
      const shouldPause = pausedPropRef.current || inputFocusedRef.current;
      const targetMotion = shouldPause ? 0 : 1;
      motionFactor += (targetMotion - motionFactor) * Math.min(1, rawDt * 7);
      const dt = rawDt * motionFactor;

      ctx.clearRect(0, 0, width, height);
      const sprites = isDark ? darkSprites : lightSprites;
      const activeAsset = wordAssets[wordIndex];

      if (reducedMotion) {
        if (activeAsset) {
          ctx.globalAlpha = 0.09;
          ctx.drawImage(
            isDark ? activeAsset.glowDark : activeAsset.glowLight,
            0,
            0,
            width,
            height
          );
          ctx.globalAlpha = 1;
        }
        const staticSprite = sprites[0];
        for (let i = 0; i < bees.length; i++) {
          const bee = bees[i];
          const drawSize = SPRITE_DRAW_SIZE * bee.scale;
          ctx.drawImage(
            staticSprite,
            bee.wordX - drawSize * 0.5,
            bee.wordY - drawSize * 0.5,
            drawSize,
            drawSize
          );
        }
        return;
      }

      const prevCycle = Math.floor(elapsed / CYCLE_SECONDS);
      elapsed += dt;
      const curCycle = Math.floor(elapsed / CYCLE_SECONDS);

      if (curCycle !== prevCycle) {
        wordIndex = (wordIndex + 1) % SWARM_WORDS.length;
        assignNextWordAndScatter(wordIndex, true);
      }

      const phaseT = (elapsed % CYCLE_SECONDS) / CYCLE_SECONDS;

      // Blit pre-rendered soft word glow smoothly during the hold window
      if (activeAsset && phaseT >= 0.28 && phaseT <= 0.68) {
        const glowT = (phaseT - 0.28) / 0.4;
        const glowAlpha = Math.sin(glowT * Math.PI) * (isDark ? 0.11 : 0.09);
        if (glowAlpha > 0.005) {
          ctx.globalAlpha = glowAlpha;
          ctx.drawImage(
            isDark ? activeAsset.glowDark : activeAsset.glowLight,
            0,
            0,
            width,
            height
          );
          ctx.globalAlpha = 1;
        }
      }

      const dtScale = dt * 60;

      for (let i = 0; i < bees.length; i++) {
        const bee = bees[i];
        bee.prevX = bee.x;
        bee.prevY = bee.y;
        bee.wingPhase = (bee.wingPhase + bee.wingSpeed * dtScale) % SPRITE_FRAMES;
        bee.buzzPhase += 0.055 * dtScale;
        bee.driftPhase += 0.018 * dtScale;

        const hoverX = Math.cos(bee.buzzPhase) * 0.85;
        const hoverY = Math.sin(bee.buzzPhase * 1.19) * 0.85;

        const driftX = Math.cos(bee.driftPhase) * bee.driftRadiusX;
        const driftY = Math.sin(bee.driftPhase * 1.13) * bee.driftRadiusY;

        let settled = false;

        if (phaseT < 0.36) {
          const localT = clamp01((phaseT - bee.stagger * 0.72) / 0.23);
          const e = smootherstep(localT);
          const arc = Math.sin(e * Math.PI) * bee.arcBend;

          const dx = bee.wordX - bee.fromX;
          const dy = bee.wordY - bee.fromY;
          const len = Math.max(1, Math.hypot(dx, dy));
          const perpX = -dy / len;
          const perpY = dx / len;

          bee.x = bee.fromX + dx * e + perpX * arc + hoverX * e;
          bee.y = bee.fromY + dy * e + perpY * arc + hoverY * e;
          settled = localT >= 0.98;
        } else if (phaseT < 0.62) {
          bee.x = bee.wordX + hoverX;
          bee.y = bee.wordY + hoverY;
          settled = true;
        } else {
          const localT = clamp01((phaseT - 0.62 - bee.stagger * 0.7) / 0.25);
          const e = smootherstep(localT);
          const arc = Math.sin(e * Math.PI) * -bee.arcBend;

          const destX = bee.scatterX + driftX * e;
          const destY = bee.scatterY + driftY * e;
          const dx = destX - bee.wordX;
          const dy = destY - bee.wordY;
          const len = Math.max(1, Math.hypot(dx, dy));
          const perpX = -dy / len;
          const perpY = dx / len;

          bee.x = bee.wordX + dx * e + perpX * arc + hoverX * (1 - e);
          bee.y = bee.wordY + dy * e + perpY * arc + hoverY * (1 - e);
        }

        const vx = bee.x - bee.prevX;
        const vy = bee.y - bee.prevY;
        const speedSq = vx * vx + vy * vy;
        const desiredHeading =
          settled || speedSq < 0.08
            ? -0.26 + Math.sin(bee.buzzPhase * 0.8) * 0.12
            : Math.atan2(vy, vx);
        bee.heading = lerpAngle(bee.heading, desiredHeading, Math.min(1, 0.2 * dtScale));

        const sprite = sprites[Math.floor(bee.wingPhase) % SPRITE_FRAMES];
        const drawSize = SPRITE_DRAW_SIZE * bee.scale;
        const halfDraw = drawSize * 0.5;

        const cos = Math.cos(bee.heading);
        const sin = Math.sin(bee.heading);
        ctx.setTransform(
          cos * dpr,
          sin * dpr,
          -sin * dpr,
          cos * dpr,
          bee.x * dpr,
          bee.y * dpr
        );
        ctx.drawImage(sprite, -halfDraw, -halfDraw, drawSize, drawSize);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const startIfWide = () => {
      if (!isWideDesktop) return;
      rebuildScene();
      if (!rafId && sceneBuilt) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    };

    const onWideChange = () => {
      isWideDesktop = mqWide.matches;
      if (isWideDesktop) {
        startIfWide();
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onMotionChange = () => {
      reducedMotion = mqReduced.matches;
    };

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (!isWideDesktop) return;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(rebuildScene, 140);
    };

    startIfWide();
    mqWide.addEventListener("change", onWideChange);
    mqReduced.addEventListener("change", onMotionChange);
    window.addEventListener("resize", onResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      mqWide.removeEventListener("change", onWideChange);
      mqReduced.removeEventListener("change", onMotionChange);
      themeObserver.disconnect();
    };
  }, []);

  const isQuiet = paused || isInputFocused;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 bottom-0 -z-10 hidden h-44 overflow-hidden select-none transition-opacity duration-500 xl:block ${
        isQuiet ? "opacity-25 dark:opacity-20" : "opacity-65 dark:opacity-55"
      }`}
    >
      {/* Soft warm honey-gold horizon mist grounding the swarm */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-amber-300/[0.12] via-amber-200/[0.04] to-transparent dark:from-amber-500/[0.09] dark:via-ember-500/[0.03] dark:to-transparent" />
      <canvas ref={canvasRef} className="h-full w-full will-change-transform" />
    </div>
  );
}
