"use client";

import React, { useEffect, useRef } from "react";

interface Point {
  x: number;
  y: number;
}

interface Bee {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  wingPhase: number;
  wingSpeed: number;
  buzzPhase: number;
  targetX: number;
  targetY: number;
  scatterX: number;
  scatterY: number;
  scatterAngle: number;
  scatterSpeed: number;
  trail: Point[];
}

const SWARM_WORDS = ["TICKED", "FOCUS", "DONE", "CALM", "PLAN"] as const;

/**
 * Samples evenly distributed points along the rendered strokes of a word
 * so the bee swarm can form clean, unmistakably readable letterforms.
 */
function sampleWordPoints(
  word: string,
  width: number,
  height: number,
  targetCount: number
): Point[] {
  const off = document.createElement("canvas");
  const w = Math.max(320, Math.floor(width));
  const h = Math.max(160, Math.floor(height));
  off.width = w;
  off.height = h;
  const octx = off.getContext("2d");
  if (!octx) return [];

  // Scale typography cleanly to viewport width & word length
  const maxWordWidth = Math.min(w * 0.78, 720);
  const baseFontSize = Math.min(h * 0.56, maxWordWidth / Math.max(word.length * 0.78, 3.2));
  const fontSize = Math.max(42, Math.min(96, Math.round(baseFontSize)));
  const letterSpacing = Math.round(fontSize * 0.14);

  octx.clearRect(0, 0, w, h);
  octx.fillStyle = "#000000";
  octx.textAlign = "center";
  octx.textBaseline = "middle";
  octx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Inter, sans-serif`;

  // Measure individual glyphs with custom tracking so letters have airy breathing room
  const chars = word.split("");
  const widths = chars.map((ch) => octx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, cw) => sum + cw, 0) +
    letterSpacing * Math.max(0, chars.length - 1);

  let cursorX = (w - totalWidth) / 2;
  const centerY = h * 0.56;

  for (let i = 0; i < chars.length; i++) {
    const cw = widths[i];
    octx.fillText(chars[i], cursorX + cw / 2, centerY);
    cursorX += cw + letterSpacing;
  }

  const imageData = octx.getImageData(0, 0, w, h).data;
  const candidates: Point[] = [];
  const step = Math.max(3, Math.round(fontSize / 17));

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const alpha = imageData[(y * w + x) * 4 + 3];
      if (alpha > 130) {
        candidates.push({ x, y });
      }
    }
  }

  if (candidates.length === 0) return [];

  // Evenly pick targetCount points across candidates so every letter gets balanced coverage
  if (candidates.length <= targetCount) {
    const result: Point[] = [];
    for (let i = 0; i < targetCount; i++) {
      const base = candidates[i % candidates.length];
      result.push({
        x: base.x + (Math.random() - 0.5) * 2,
        y: base.y + (Math.random() - 0.5) * 2,
      });
    }
    return result;
  }

  // Sort by x (column-major) then subsample uniformly for crisp stroke density across all letters
  candidates.sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  const sampled: Point[] = [];
  const stride = candidates.length / targetCount;
  for (let i = 0; i < targetCount; i++) {
    const idx = Math.min(
      candidates.length - 1,
      Math.floor(i * stride + stride * 0.5)
    );
    sampled.push(candidates[idx]);
  }
  return sampled;
}

/**
 * Organic 60fps canvas swarm of honey-gold & charcoal bees at the bottom of the login page.
 * Periodically converges from across the horizon to spell "TICKED", "FOCUS", "DONE", "CALM",
 * and "PLAN" in living, wing-fluttering bee formations before diverging outward again.
 */
export function BeeSwarmFooter() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = mqReduced.matches;
    const onMotionChange = () => {
      reducedMotion = mqReduced.matches;
    };
    mqReduced.addEventListener("change", onMotionChange);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let beeCount = 108;
    let bees: Bee[] = [];
    let wordPointCache: Point[][] = [];
    let wordIndex = 0;

    const assignWordTargets = (idx: number) => {
      const pts = wordPointCache[idx];
      if (!pts || pts.length === 0) return;
      // Pair bees to targets sorted by X so the swarm flows naturally without chaotic crossing
      const sortedBees = [...bees].sort((a, b) => a.x - b.x);
      const sortedPts = [...pts].sort((a, b) => a.x - b.x);
      for (let i = 0; i < sortedBees.length; i++) {
        const pt = sortedPts[i % sortedPts.length];
        sortedBees[i].targetX = pt.x;
        sortedBees[i].targetY = pt.y;
      }
    };

    const assignScatterTargets = () => {
      for (const bee of bees) {
        bee.scatterX = width * (0.04 + Math.random() * 0.92);
        bee.scatterY = height * (0.14 + Math.random() * 0.74);
      }
    };

    const rebuildScene = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(320, rect.width);
      height = Math.max(176, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      beeCount = width < 640 ? 68 : width < 1024 ? 92 : 114;
      wordPointCache = SWARM_WORDS.map((word) =>
        sampleWordPoints(word, width, height, beeCount)
      );

      if (bees.length !== beeCount) {
        const initialPts = wordPointCache[wordIndex] ?? [];
        bees = Array.from({ length: beeCount }, (_, i) => {
          const pt = initialPts[i % Math.max(1, initialPts.length)] ?? {
            x: width * 0.5,
            y: height * 0.56,
          };
          return {
            x: reducedMotion ? pt.x : Math.random() * width,
            y: reducedMotion
              ? pt.y
              : height * (0.18 + Math.random() * 0.7),
            vx: (Math.random() - 0.5) * 1.4,
            vy: (Math.random() - 0.5) * 0.8,
            size: (width < 640 ? 2.3 : 2.6) + Math.random() * 1.15,
            wingPhase: Math.random() * Math.PI * 2,
            wingSpeed: 0.48 + Math.random() * 0.24,
            buzzPhase: Math.random() * Math.PI * 2,
            targetX: pt.x,
            targetY: pt.y,
            scatterX: width * (0.04 + Math.random() * 0.92),
            scatterY: height * (0.14 + Math.random() * 0.74),
            scatterAngle: Math.random() * Math.PI * 2,
            scatterSpeed: (0.02 + Math.random() * 0.025) * (i % 2 === 0 ? 1 : -1),
            trail: [],
          };
        });
      } else {
        assignWordTargets(wordIndex);
        assignScatterTargets();
      }
    };

    rebuildScene();
    window.addEventListener("resize", rebuildScene);

    const drawBee = (bee: Bee, isDark: boolean, isHoldingWord: boolean) => {
      const speed = Math.hypot(bee.vx, bee.vy);
      // When settled in a letterform, orient gently upward-right so the silhouette reads cleanly
      const heading =
        isHoldingWord && speed < 0.7
          ? -0.25 + Math.sin(bee.buzzPhase) * 0.18
          : Math.atan2(bee.vy, bee.vx);
      const s = bee.size;

      // Soft warm pollen trail only while actively flying
      if (!isHoldingWord && bee.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(bee.trail[0].x, bee.trail[0].y);
        for (let t = 1; t < bee.trail.length; t++) {
          ctx.lineTo(bee.trail[t].x, bee.trail[t].y);
        }
        ctx.strokeStyle = isDark
          ? "rgba(245, 178, 86, 0.14)"
          : "rgba(217, 138, 28, 0.13)";
        ctx.lineWidth = Math.max(0.9, s * 0.28);
        ctx.lineCap = "round";
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(bee.x, bee.y);
      ctx.rotate(heading);

      // Subtle warm firefly-honey aura in dark mode
      if (isDark) {
        const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.8);
        aura.addColorStop(0, "rgba(255, 190, 96, 0.28)");
        aura.addColorStop(1, "rgba(255, 190, 96, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, s * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fluttering translucent wings
      const wingFlutter = Math.sin(bee.wingPhase) * 0.52;
      ctx.fillStyle = isDark
        ? "rgba(255, 248, 236, 0.52)"
        : "rgba(255, 252, 245, 0.82)";
      ctx.strokeStyle = isDark
        ? "rgba(255, 240, 214, 0.2)"
        : "rgba(45, 38, 30, 0.16)";
      ctx.lineWidth = 0.5;

      ctx.save();
      ctx.translate(-s * 0.08, -s * 0.34);
      ctx.rotate(-0.62 + wingFlutter);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.62, s * 0.44, s * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(-s * 0.08, s * 0.34);
      ctx.rotate(0.62 - wingFlutter);
      ctx.beginPath();
      ctx.ellipse(0, s * 0.62, s * 0.44, s * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Honey-gold rounded bee body
      const bodyGrad = ctx.createLinearGradient(-s * 1.15, 0, s * 1.15, 0);
      bodyGrad.addColorStop(0, isDark ? "#F8BE5C" : "#E59A2B");
      bodyGrad.addColorStop(0.62, isDark ? "#E88B38" : "#D97524");
      bodyGrad.addColorStop(1, isDark ? "#2A231E" : "#1D1916");

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.18, s * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp charcoal stripes clipped inside the body
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.18, s * 0.72, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = isDark ? "#1B1613" : "#191512";
      ctx.fillRect(-s * 0.56, -s, s * 0.28, s * 2);
      ctx.fillRect(-s * 0.04, -s, s * 0.28, s * 2);
      ctx.fillRect(s * 0.54, -s, s * 0.58, s * 2);
      ctx.restore();

      ctx.restore();
    };

    // Soft glowing ghost echo of the formed word during the peak hold phase
    const drawWordAura = (word: string, alpha: number, isDark: boolean) => {
      if (alpha <= 0.004) return;
      const maxWordWidth = Math.min(width * 0.78, 720);
      const baseFontSize = Math.min(
        height * 0.56,
        maxWordWidth / Math.max(word.length * 0.78, 3.2)
      );
      const fontSize = Math.max(42, Math.min(96, Math.round(baseFontSize)));
      const letterSpacing = Math.round(fontSize * 0.14);

      ctx.save();
      ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isDark
        ? `rgba(248, 190, 92, ${alpha})`
        : `rgba(217, 138, 28, ${alpha * 0.85})`;
      ctx.shadowColor = isDark
        ? `rgba(248, 174, 72, ${alpha * 2.2})`
        : `rgba(217, 138, 28, ${alpha * 1.8})`;
      ctx.shadowBlur = 18;

      const chars = word.split("");
      const widths = chars.map((ch) => ctx.measureText(ch).width);
      const totalWidth =
        widths.reduce((sum, cw) => sum + cw, 0) +
        letterSpacing * Math.max(0, chars.length - 1);

      let cursorX = (width - totalWidth) / 2;
      const centerY = height * 0.56;
      for (let i = 0; i < chars.length; i++) {
        const cw = widths[i];
        ctx.fillText(chars[i], cursorX + cw / 2, centerY);
        cursorX += cw + letterSpacing;
      }
      ctx.restore();
    };

    // Cycle per word (~10.4s):
    // 0.00 -> 0.30: Converge into word
    // 0.30 -> 0.66: Hold & hum as crisp spelled word
    // 0.66 -> 0.90: Diverge burst across the horizon
    // 0.90 -> 1.00: Organic swarm drift before converging into next word
    const CYCLE_SECONDS = 10.4;
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);
      if (document.visibilityState === "hidden") {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const isDark = document.documentElement.classList.contains("dark");

      ctx.clearRect(0, 0, width, height);

      if (reducedMotion) {
        drawWordAura(SWARM_WORDS[0], 0.1, isDark);
        for (const bee of bees) {
          drawBee(bee, isDark, true);
        }
        return;
      }

      const prevCycle = Math.floor(elapsed / CYCLE_SECONDS);
      elapsed += dt;
      const curCycle = Math.floor(elapsed / CYCLE_SECONDS);

      if (curCycle !== prevCycle) {
        wordIndex = (wordIndex + 1) % SWARM_WORDS.length;
        assignWordTargets(wordIndex);
        assignScatterTargets();
      }

      const phaseT = (elapsed % CYCLE_SECONDS) / CYCLE_SECONDS;
      const isConverging = phaseT < 0.66;
      const isHolding = phaseT >= 0.28 && phaseT < 0.66;
      const isDivergeBurst = phaseT >= 0.66 && phaseT < 0.72;

      // Smooth fade-in / fade-out honey aura behind the formed letters during hold
      let auraAlpha = 0;
      if (phaseT >= 0.24 && phaseT < 0.68) {
        const holdProgress = (phaseT - 0.24) / (0.68 - 0.24);
        auraAlpha = Math.sin(holdProgress * Math.PI) * 0.12;
      }
      drawWordAura(SWARM_WORDS[wordIndex], auraAlpha, isDark);

      const dtScale = dt * 60;

      for (let i = 0; i < bees.length; i++) {
        const bee = bees[i];
        bee.wingPhase += bee.wingSpeed * dtScale;
        bee.buzzPhase += 0.08 * dtScale;
        bee.scatterAngle += bee.scatterSpeed * dtScale;

        if (isConverging) {
          // Delicate hover buzz while locked into the letterforms so text stays crystal clear
          const buzzAmp = isHolding ? 1.15 : 0.4;
          const goalX = bee.targetX + Math.cos(bee.buzzPhase + i) * buzzAmp;
          const goalY =
            bee.targetY + Math.sin(bee.buzzPhase * 1.17 + i) * buzzAmp;

          const dx = goalX - bee.x;
          const dy = goalY - bee.y;

          const pull = isHolding ? 0.18 : 0.095;
          bee.vx += dx * pull * dtScale;
          bee.vy += dy * pull * dtScale;

          const damp = Math.pow(isHolding ? 0.72 : 0.82, dtScale);
          bee.vx *= damp;
          bee.vy *= damp;
        } else {
          // Initial outward impulse right as the word breaks apart
          if (isDivergeBurst) {
            const outX = bee.x - width * 0.5;
            const outY = bee.y - height * 0.56;
            const outDist = Math.max(20, Math.hypot(outX, outY));
            bee.vx += ((outX / outDist) * 0.55 + Math.cos(i * 1.7) * 0.35) * dtScale;
            bee.vy += ((outY / outDist) * 0.45 + Math.sin(i * 1.3) * 0.3) * dtScale;
          }

          const goalX = bee.scatterX + Math.cos(bee.scatterAngle) * 32;
          const goalY = bee.scatterY + Math.sin(bee.scatterAngle) * 18;
          const dx = goalX - bee.x;
          const dy = goalY - bee.y;

          bee.vx +=
            (dx * 0.012 + Math.cos(bee.wingPhase * 0.22 + i) * 0.12) * dtScale;
          bee.vy +=
            (dy * 0.012 + Math.sin(bee.wingPhase * 0.27 + i) * 0.12) * dtScale;

          const damp = Math.pow(0.935, dtScale);
          bee.vx *= damp;
          bee.vy *= damp;
        }

        const speed = Math.hypot(bee.vx, bee.vy);
        const maxSpeed = isHolding ? 4.5 : 8.5;
        if (speed > maxSpeed) {
          bee.vx = (bee.vx / speed) * maxSpeed;
          bee.vy = (bee.vy / speed) * maxSpeed;
        }

        bee.x += bee.vx * dtScale;
        bee.y += bee.vy * dtScale;

        // Soft vertical guard rails
        if (bee.y < 10) {
          bee.y = 10;
          bee.vy = Math.abs(bee.vy) * 0.4;
        } else if (bee.y > height - 10) {
          bee.y = height - 10;
          bee.vy = -Math.abs(bee.vy) * 0.4;
        }

        if (isHolding) {
          bee.trail.length = 0;
        } else {
          bee.trail.push({ x: bee.x, y: bee.y });
          if (bee.trail.length > 6) bee.trail.shift();
        }

        drawBee(bee, isDark, isHolding);
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", rebuildScene);
      mqReduced.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-44 overflow-hidden select-none sm:h-52"
    >
      {/* Soft warm honey-gold horizon mist grounding the swarm */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-amber-300/[0.16] via-amber-200/[0.06] to-transparent dark:from-amber-500/[0.11] dark:via-ember-500/[0.04] dark:to-transparent" />
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
