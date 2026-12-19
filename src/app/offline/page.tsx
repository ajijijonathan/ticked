"use client";

import React from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { AmbientCanvas } from "@/components/AmbientCanvas";
import { TickedLogo } from "@/components/TickedLogo";

export default function OfflinePage() {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center px-5 py-12">
      <AmbientCanvas intensity="vivid" />
      <main
        id="main-content"
        className="atelier-surface w-full max-w-md rounded-[26px] p-8 text-center animate-rise-in"
      >
        <div className="mx-auto flex justify-center">
          <TickedLogo size="lg" />
        </div>

        <div className="mx-auto mt-5 inline-flex items-center gap-1.5 rounded-full bg-ember-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-ember-700 dark:text-ember-300">
          <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
          Offline
        </div>

        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
          Connection{" "}
          <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
            paused
          </em>
          .
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
          Ticked needs an active connection to sync your private collections
          securely. Reconnect and try again.
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn-ink mt-6 gap-2 px-5 py-2.5 text-sm"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Reconnect
        </button>
      </main>
    </div>
  );
}
