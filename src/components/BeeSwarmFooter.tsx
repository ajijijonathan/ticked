"use client";

import React, { useEffect, useRef } from "react";

interface Bee {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  wingPhase: number;
  wingSpeed: number;
  orbitAngle: number;
  orbitRadius: number;
  orbitSpeed: number;
  scatterX: number;
  scatterY: number;
  hueShift: number;
  trail: Array<{ x: number; y: number }>;
}

/**
 * Organic, 60fps canvas swarm of sculpted golden-amber bees at the bottom of the login page
 * that rhythmically converges into a shimmering orbiting cluster and diverges outward across
 * the warm horizon. Respects dark mode, tab visibility, and prefers-reduced-motion.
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

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(320, rect.width);
      height = Math.max(160, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const BEE_COUNT = width < 640 ? 18 : 30;
    const bees: Bee[] = Array.from({ length: BEE_COUNT }, (_, i) => {
      const angle = (i / BEE_COUNT) * Math.PI * 2 + Math.random() * 0.4;
      return {
        x: Math.random() * width,
        y: height * (0.28 + Math.random() * 0.62),
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 0.8,
        size: 3.4 + Math.random() * 2.1,
        wingPhase: Math.random() * Math.PI * 2,
        wingSpeed: 0.42 + Math.random() * 0.2,
        orbitAngle: angle,
        orbitRadius: 18 + Math.random() * 58,
        orbitSpeed: (0.018 + Math.random() * 0.02) * (i % 2 === 0 ? 1 : -1),
        scatterX: 0.06 + Math.random() * 0.88,
        scatterY: 0.24 + Math.random() * 0.64,
        hueShift: (Math.random() - 0.5) * 12,
        trail: [],
      };
    });

    // Cycle timing (seconds): converge -> orbit -> diverge -> drift -> pick new focal point
    const CYCLE_SECONDS = 9.6;
    let elapsed = 0;
    let lastTime = performance.now();
    let focalIndex = 0;
    const focalAnchors = [0.5, 0.28, 0.72, 0.42, 0.62];

    const reassignScatterTargets = () => {
      for (const bee of bees) {
        bee.scatterX = 0.05 + Math.random() * 0.9;
        bee.scatterY = 0.22 + Math.random() * 0.66;
        bee.orbitRadius = 16 + Math.random() * 62;
      }
    };

    const drawBee = (bee: Bee, isDark: boolean) => {
      const heading = Math.atan2(bee.vy, bee.vx);
      const s = bee.size;

      // Soft warm pollen trail
      if (bee.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(bee.trail[0].x, bee.trail[0].y);
        for (let t = 1; t < bee.trail.length; t++) {
          ctx.lineTo(bee.trail[t].x, bee.trail[t].y);
        }
        ctx.strokeStyle = isDark
          ? "rgba(245, 178, 86, 0.14)"
          : "rgba(217, 138, 28, 0.14)";
        ctx.lineWidth = Math.max(1, s * 0.26);
        ctx.lineCap = "round";
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(bee.x, bee.y);
      ctx.rotate(heading);

      // Subtle warm golden aura in dark mode (firefly-honey sheen)
      if (isDark) {
        const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 3.1);
        aura.addColorStop(0, "rgba(255, 186, 92, 0.26)");
        aura.addColorStop(1, "rgba(255, 186, 92, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, s * 3.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fluttering translucent wings
      const wingFlutter = Math.sin(bee.wingPhase) * 0.48;
      ctx.fillStyle = isDark
        ? "rgba(255, 248, 236, 0.52)"
        : "rgba(255, 252, 245, 0.78)";
      ctx.strokeStyle = isDark
        ? "rgba(255, 240, 214, 0.22)"
        : "rgba(45, 38, 30, 0.18)";
      ctx.lineWidth = 0.6;

      // Upper wing
      ctx.save();
      ctx.translate(-s * 0.1, -s * 0.35);
      ctx.rotate(-0.65 + wingFlutter);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.62, s * 0.46, s * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Lower wing
      ctx.save();
      ctx.translate(-s * 0.1, s * 0.35);
      ctx.rotate(0.65 - wingFlutter);
      ctx.beginPath();
      ctx.ellipse(0, s * 0.62, s * 0.46, s * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Honey-gold rounded bee body
      const bodyGrad = ctx.createLinearGradient(-s * 1.15, 0, s * 1.15, 0);
      bodyGrad.addColorStop(0, isDark ? "#F7B955" : "#E59A2B");
      bodyGrad.addColorStop(0.65, isDark ? "#E88B38" : "#D97B29");
      bodyGrad.addColorStop(1, isDark ? "#2A231E" : "#1D1916");

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.18, s * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp dark charcoal stripes clipped cleanly inside the body
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.18, s * 0.72, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = isDark ? "#1C1714" : "#1A1613";
      ctx.fillRect(-s * 0.58, -s, s * 0.28, s * 2);
      ctx.fillRect(-s * 0.06, -s, s * 0.3, s * 2);
      ctx.fillRect(s * 0.56, -s, s * 0.55, s * 2);
      ctx.restore();

      ctx.restore();
    };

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
        for (const bee of bees) {
          drawBee(bee, isDark);
        }
        return;
      }

      const prevCycle = Math.floor(elapsed / CYCLE_SECONDS);
      elapsed += dt;
      const curCycle = Math.floor(elapsed / CYCLE_SECONDS);
      if (curCycle !== prevCycle) {
        focalIndex = (focalIndex + 1) % focalAnchors.length;
        reassignScatterTargets();
      }

      const phaseT = (elapsed % CYCLE_SECONDS) / CYCLE_SECONDS;
      // 0.00 -> 0.44: Converge tightly toward focal point
      // 0.44 -> 0.58: Shimmering tight orbit cluster
      // 0.58 -> 0.92: Diverge outward across full horizon
      // 0.92 -> 1.00: Gentle glide before next convergence
      const isConverging = phaseT < 0.58;
      const isTightOrbit = phaseT >= 0.36 && phaseT < 0.58;

      const focalX =
        width * focalAnchors[focalIndex] + Math.sin(elapsed * 0.7) * 32;
      const focalY = height * 0.56 + Math.cos(elapsed * 0.9) * 14;

      // Soft warm convergence glow pulsing subtly as the swarm gathers
      const clusterGlowStrength = isConverging
        ? Math.sin(Math.min(1, phaseT / 0.58) * Math.PI) * 0.22
        : 0.04;
      if (clusterGlowStrength > 0.01) {
        const g = ctx.createRadialGradient(
          focalX,
          focalY,
          0,
          focalX,
          focalY,
          130
        );
        g.addColorStop(
          0,
          isDark
            ? `rgba(242, 165, 74, ${clusterGlowStrength})`
            : `rgba(232, 152, 54, ${clusterGlowStrength * 0.9})`
        );
        g.addColorStop(1, "rgba(232, 152, 54, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(focalX, focalY, 130, 0, Math.PI * 2);
        ctx.fill();
      }

      const dtScale = dt * 60;

      for (let i = 0; i < bees.length; i++) {
        const bee = bees[i];
        bee.wingPhase += bee.wingSpeed * dtScale;
        bee.orbitAngle += bee.orbitSpeed * dtScale;

        let targetX: number;
        let targetY: number;
        let steerStrength: number;

        if (isConverging) {
          const radiusScale = isTightOrbit ? 0.65 : 1.0;
          targetX =
            focalX + Math.cos(bee.orbitAngle) * bee.orbitRadius * radiusScale;
          targetY =
            focalY +
            Math.sin(bee.orbitAngle) * bee.orbitRadius * 0.55 * radiusScale;
          steerStrength = isTightOrbit ? 0.065 : 0.042;
        } else {
          // Diverge gracefully outward across the horizon
          targetX = width * bee.scatterX + Math.cos(bee.orbitAngle) * 24;
          targetY = height * bee.scatterY + Math.sin(bee.orbitAngle) * 16;
          steerStrength = 0.036;
        }

        const dx = targetX - bee.x;
        const dy = targetY - bee.y;

        // Gentle buzzing organic jitter
        const buzzX = Math.cos(bee.wingPhase * 0.25 + i) * 0.09;
        const buzzY = Math.sin(bee.wingPhase * 0.31 + i) * 0.09;

        bee.vx += (dx * 0.0024 * steerStrength * 22 + buzzX) * dtScale;
        bee.vy += (dy * 0.0024 * steerStrength * 22 + buzzY) * dtScale;

        // Soft separation so bees form a natural 3D-like cloud instead of overlapping
        for (let j = i + 1; j < bees.length; j++) {
          const other = bees[j];
          const sx = bee.x - other.x;
          const sy = bee.y - other.y;
          const distSq = sx * sx + sy * sy;
          if (distSq > 0.01 && distSq < 380) {
            const dist = Math.sqrt(distSq);
            const push = ((19.5 - dist) / 19.5) * 0.14 * dtScale;
            const nx = sx / dist;
            const ny = sy / dist;
            bee.vx += nx * push;
            bee.vy += ny * push;
            other.vx -= nx * push;
            other.vy -= ny * push;
          }
        }

        // Smooth velocity damping & speed cap
        const damping = Math.pow(0.955, dtScale);
        bee.vx *= damping;
        bee.vy *= damping;

        const speed = Math.hypot(bee.vx, bee.vy);
        const maxSpeed = isConverging ? 3.2 : 3.8;
        if (speed > maxSpeed) {
          bee.vx = (bee.vx / speed) * maxSpeed;
          bee.vy = (bee.vy / speed) * maxSpeed;
        }

        bee.x += bee.vx * dtScale;
        bee.y += bee.vy * dtScale;

        // Keep comfortably inside bottom horizon band
        if (bee.y < 14) {
          bee.y = 14;
          bee.vy = Math.abs(bee.vy) * 0.5;
        } else if (bee.y > height - 14) {
          bee.y = height - 14;
          bee.vy = -Math.abs(bee.vy) * 0.5;
        }
        if (bee.x < -20) bee.x = width + 18;
        if (bee.x > width + 20) bee.x = -18;

        bee.trail.push({ x: bee.x, y: bee.y });
        if (bee.trail.length > 7) bee.trail.shift();

        drawBee(bee, isDark);
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      mqReduced.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-44 overflow-hidden select-none sm:h-52"
    >
      {/* Soft warm honey-gold horizon mist grounding the swarm */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-amber-300/[0.16] via-amber-200/[0.06] to-transparent dark:from-amber-500/[0.11] dark:via-ember-500/[0.04] dark:to-transparent" />
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
