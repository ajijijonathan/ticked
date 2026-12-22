"use client";

import React, { useEffect, useRef, useState } from "react";
import { CloudRain, Sparkles, Timer } from "lucide-react";

interface Hero3DCardStageProps {
  children: React.ReactNode;
}

/**
 * Tactile 3D layered depth stage for the hero preview card.
 * Uses rAF-damped perspective tilt, a dynamic pointer-tracked specular sheen,
 * and floating Z-depth companion badges with zero external 3D bundle cost.
 * Automatically disables motion on coarse pointers or prefers-reduced-motion.
 */
export function Hero3DCardStage({ children }: Hero3DCardStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const targetRef = useRef({ rx: 0, ry: 0, gx: 50, gy: 25, active: false });
  const currentRef = useRef({ rx: 0, ry: 0, gx: 50, gy: 25 });

  const [canTilt, setCanTilt] = useState(false);
  const [pose, setPose] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 25,
    active: false,
  });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");
    const sync = () => setCanTilt(!reduced.matches && finePointer.matches);
    sync();
    reduced.addEventListener("change", sync);
    finePointer.addEventListener("change", sync);
    return () => {
      reduced.removeEventListener("change", sync);
      finePointer.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!canTilt) return;

    const tick = () => {
      const curr = currentRef.current;
      const tgt = targetRef.current;
      const ease = 0.14;

      curr.rx += (tgt.rx - curr.rx) * ease;
      curr.ry += (tgt.ry - curr.ry) * ease;
      curr.gx += (tgt.gx - curr.gx) * ease;
      curr.gy += (tgt.gy - curr.gy) * ease;

      const settled =
        Math.abs(tgt.rx - curr.rx) < 0.02 &&
        Math.abs(tgt.ry - curr.ry) < 0.02 &&
        Math.abs(tgt.gx - curr.gx) < 0.1 &&
        Math.abs(tgt.gy - curr.gy) < 0.1;

      setPose({
        rx: curr.rx,
        ry: curr.ry,
        gx: curr.gx,
        gy: curr.gy,
        active: tgt.active,
      });

      if (!settled || tgt.active) {
        frameRef.current = window.requestAnimationFrame(tick);
      } else {
        frameRef.current = null;
      }
    };

    const startLoop = () => {
      if (frameRef.current === null) {
        frameRef.current = window.requestAnimationFrame(tick);
      }
    };

    const el = stageRef.current;
    if (!el) return;

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const clampedX = Math.max(0, Math.min(1, px));
      const clampedY = Math.max(0, Math.min(1, py));

      targetRef.current = {
        rx: (0.5 - clampedY) * 11,
        ry: (clampedX - 0.5) * 13,
        gx: clampedX * 100,
        gy: clampedY * 100,
        active: true,
      };
      startLoop();
    };

    const onPointerLeave = () => {
      targetRef.current = { rx: 0, ry: 0, gx: 50, gy: 25, active: false };
      startLoop();
    };

    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerleave", onPointerLeave);

    return () => {
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [canTilt]);

  return (
    <div
      ref={stageRef}
      className="relative py-3 sm:py-5"
      style={{ perspective: "1150px" }}
    >
      {/* 3D Tilting Container */}
      <div
        className="relative mx-auto max-w-lg will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          transform: canTilt
            ? `rotateX(${pose.rx.toFixed(2)}deg) rotateY(${pose.ry.toFixed(2)}deg)`
            : undefined,
        }}
      >
        {/* Back Depth Shadow Plate (Negative Z-Layer) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-[34px] bg-gradient-to-br from-ember-500/20 via-amber-400/10 to-sage-500/20 opacity-80 blur-2xl transition-opacity duration-500 dark:from-ember-500/25 dark:via-amber-500/10 dark:to-sage-400/20"
          style={{ transform: "translateZ(-32px)" }}
        />

        {/* Main Interactive Card + Subtle Dynamic Specular Sheen */}
        <div className="relative" style={{ transform: "translateZ(0px)" }}>
          {children}

          {canTilt && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[26px] transition-opacity duration-300"
              style={{
                opacity: pose.active ? 1 : 0,
                background: `radial-gradient(360px circle at ${pose.gx.toFixed(1)}% ${pose.gy.toFixed(1)}%, rgba(255, 250, 244, 0.22), transparent 62%)`,
              }}
            />
          )}
        </div>

        {/* Floating Top-Right Z-Depth Focus Studio Pill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-3 -top-4 hidden items-center gap-2 rounded-2xl border border-stone-900/10 bg-paper-elevated/95 px-3 py-2 shadow-atelier-md backdrop-blur-md sm:flex dark:border-white/15 dark:bg-obsidian-card/95 dark:shadow-obsidian-card"
          style={{ transform: "translateZ(38px)" }}
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sage-500/15 text-sage-500 dark:bg-sage-400/20 dark:text-sage-400">
            <Timer className="h-3.5 w-3.5" />
          </span>
          <div className="leading-tight">
            <p className="font-mono text-[11px] font-bold tabular-nums text-ink dark:text-[#FAF7F2]">
              25:00
            </p>
            <p className="inline-flex items-center gap-1 font-mono text-[9.5px] text-ink-muted dark:text-[#9C958B]">
              <CloudRain className="h-2.5 w-2.5 text-sky-600 dark:text-sky-400" />
              Soft Rain
            </p>
          </div>
        </div>

        {/* Floating Bottom-Left Z-Depth Streak Pill */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-4 -left-3 hidden items-center gap-2 rounded-2xl border border-stone-900/10 bg-paper-elevated/95 px-3 py-1.5 shadow-atelier-md backdrop-blur-md sm:flex dark:border-white/15 dark:bg-obsidian-card/95 dark:shadow-obsidian-card"
          style={{ transform: "translateZ(42px)" }}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ember-500/15 text-ember-600 dark:bg-ember-400/20 dark:text-ember-300">
            <Sparkles className="h-3 w-3" />
          </span>
          <span className="font-mono text-[10.5px] font-semibold text-ink dark:text-[#FAF7F2]">
            4-day calm streak
          </span>
        </div>
      </div>
    </div>
  );
}
