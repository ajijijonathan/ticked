"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CloudRain,
  Flame,
  PanelRight,
  Play,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
  Timer,
  Users,
  Waves,
} from "lucide-react";
import { HorizonFlourish } from "./HorizonFlourish";
import { InteractivePreviewCard } from "./InteractivePreviewCard";
import { PwaInstallButton } from "./PwaManager";
import { SkyBackdrop } from "./SkyBackdrop";
import { ThemeToggle } from "./ThemeProvider";
import { TickedBrand } from "./TickedLogo";

const FEATURE_CARDS = [
  {
    icon: Sparkles,
    accent:
      "bg-ember-500/15 text-ember-600 dark:bg-ember-400/15 dark:text-ember-300",
    eyebrow: "Natural Capture",
    title: "Write naturally, organize automatically",
    description:
      'Type phrases like "Send brief tomorrow !high weekly" to auto-set due dates, priority, and recurrence — plus spacious multi-line notes underneath.',
  },
  {
    icon: Sun,
    accent:
      "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    eyebrow: "Daily Clarity",
    title: "My Day & 7-Day Upcoming queues",
    description:
      "Overdue and due-today tasks automatically gather in My Day, while Upcoming gives you a clean 7-day horizon across every collection.",
  },
  {
    icon: Timer,
    accent:
      "bg-sage-500/15 text-sage-500 dark:bg-sage-400/15 dark:text-sage-400",
    eyebrow: "Focus Studio",
    title: "Pomodoro timer & ambient soundscapes",
    description:
      "Lock in on a single task with a built-in focus timer and procedural Rain, Brown Noise, or Fireplace audio on both desktop and mobile.",
  },
  {
    icon: Sunset,
    accent:
      "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    eyebrow: "Calm Closure",
    title: "Evening Shutdown ritual",
    description:
      "Wrap up your day by reviewing what you finished and rolling unfinished tasks cleanly to tomorrow in one click — zero guilt.",
  },
  {
    icon: PanelRight,
    accent:
      "bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
    eyebrow: "Deep Detail",
    title: "Slide-over task inspector & checklists",
    description:
      "Click any task to expand multi-line notes, nested subtasks with progress tracking, and custom date, priority, and repeat pickers.",
  },
  {
    icon: Users,
    accent:
      "bg-ember-500/15 text-ember-600 dark:bg-ember-400/15 dark:text-ember-300",
    eyebrow: "Private & Portable",
    title: "Shared collections & full export",
    description:
      "Keep lists private or invite collaborators as editors or viewers. Install as a PWA and export everything to Markdown, CSV, or JSON anytime.",
  },
] as const;

export function LandingPage() {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden">
      <SkyBackdrop />
      <HorizonFlourish />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-stone-900/[0.06] bg-paper/75 backdrop-blur-xl dark:border-white/[0.06] dark:bg-obsidian/75">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-5 sm:px-8 lg:px-10">
          <Link
            href="/"
            className="flex items-center transition-opacity hover:opacity-90"
          >
            <TickedBrand size="sm" />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-xs font-semibold text-ink-soft md:flex dark:text-[#C4BDB3]"
          >
            <a
              href="#features"
              className="transition-colors hover:text-ink dark:hover:text-white"
            >
              Features
            </a>
            <Link
              href="/demo"
              className="transition-colors hover:text-ember-600 dark:hover:text-ember-300"
            >
              Interactive Demo
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <PwaInstallButton />
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-xl border border-stone-900/10 bg-paper-elevated px-3.5 text-xs font-semibold text-ink-soft shadow-atelier-xs transition-all hover:border-stone-900/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="btn-ink h-9 gap-1.5 px-3.5 text-xs sm:px-4"
            >
              <span>Get started</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:px-10 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_1fr] lg:gap-16">
            {/* Left Copy & Primary CTAs */}
            <div className="mx-auto max-w-xl text-center lg:mx-0 lg:max-w-none lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-stone-900/10 bg-paper-elevated/85 px-3.5 py-1.5 shadow-atelier-xs backdrop-blur-md animate-rise-in dark:border-white/10 dark:bg-white/[0.05]">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-ember-500" />
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft dark:text-[#C4BDB3]">
                  Calm, Private Task Studio
                </span>
              </div>

              <h1
                className="mt-6 text-[2.5rem] font-semibold leading-[1.06] tracking-[-0.038em] text-ink sm:text-[3.35rem] lg:text-[3.8rem] dark:text-[#FAF7F2] animate-rise-in"
                style={{ animationDelay: "70ms" }}
              >
                A calmer way to{" "}
                <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
                  finish
                </em>{" "}
                what matters.
              </h1>

              <p
                className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg dark:text-[#B5AEA4] animate-rise-in"
                style={{ animationDelay: "130ms" }}
              >
                Organize your day with natural-language capture, multi-line task
                notes, a built-in Pomodoro studio with ambient soundscapes, and
                a peaceful evening shutdown ritual.
              </p>

              {/* CTA Pair */}
              <div
                className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start animate-rise-in"
                style={{ animationDelay: "190ms" }}
              >
                <Link
                  href="/demo"
                  className="btn-ink group w-full justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm sm:w-auto"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Try live demo</span>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider">
                    No sign-up
                  </span>
                </Link>

                <Link
                  href="/signup"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-900/15 bg-paper-elevated/90 px-6 py-3.5 text-sm font-semibold text-ink shadow-atelier-xs transition-all hover:border-ember-500/50 hover:text-ember-600 sm:w-auto dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:border-ember-400/50 dark:hover:text-ember-300"
                >
                  <span>Create free account</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {/* Quiet Reassurance Strip */}
              <div
                className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-ink-muted lg:justify-start animate-rise-in dark:text-[#8E877E]"
                style={{ animationDelay: "240ms" }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-sage-500 dark:text-sage-400"
                    aria-hidden="true"
                  />
                  Private &amp; isolated per account
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-sage-500 dark:text-sage-400"
                    aria-hidden="true"
                  />
                  Google or Email sign-in
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays
                    className="h-3.5 w-3.5 text-sage-500 dark:text-sage-400"
                    aria-hidden="true"
                  />
                  Installable PWA
                </span>
              </div>
            </div>

            {/* Right Interactive Live Preview */}
            <div
              className="mx-auto w-full max-w-lg lg:mx-0 lg:max-w-none animate-rise-in"
              style={{ animationDelay: "160ms" }}
            >
              <InteractivePreviewCard />
              <div className="mt-3 flex items-center justify-between px-2 text-xs text-ink-muted dark:text-[#8E877E]">
                <span>Try ticking a task or typing one above.</span>
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-1 font-semibold text-ember-600 hover:underline dark:text-ember-400"
                >
                  Open full sandbox
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Bento Grid */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
              Thoughtful Workflow
            </p>
            <h2
              id="features-heading"
              className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl dark:text-[#FAF7F2]"
            >
              Everything you need for{" "}
              <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
                deep focus,
              </em>{" "}
              nothing you don&rsquo;t.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base dark:text-[#A39C92]">
              Designed to feel like warm paper and quiet ink — fast with
              keyboard shortcuts, gentle on mobile, and ready for real work.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className="atelier-surface group rounded-[24px] p-6 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl ${card.accent}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                      {card.eyebrow}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                    {card.description}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Ambient Soundscapes Spotlight Strip */}
          <div className="atelier-surface mt-8 flex flex-col items-start justify-between gap-6 rounded-[26px] p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-sage-500 dark:text-sage-400">
                Built-In Focus Atmosphere
              </p>
              <h3 className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                Leave noisy browser tabs behind.
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                Start a 25-minute focus sprint on any task and blend procedural
                ambient audio right inside Ticked — no external apps required.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-2xl border border-stone-900/10 bg-paper/80 px-4 py-2.5 text-xs font-semibold text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2]">
                <CloudRain
                  className="h-4 w-4 text-sky-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                Rain
              </span>
              <span className="inline-flex items-center gap-2 rounded-2xl border border-stone-900/10 bg-paper/80 px-4 py-2.5 text-xs font-semibold text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2]">
                <Waves
                  className="h-4 w-4 text-sage-500 dark:text-sage-400"
                  aria-hidden="true"
                />
                Brown Noise
              </span>
              <span className="inline-flex items-center gap-2 rounded-2xl border border-stone-900/10 bg-paper/80 px-4 py-2.5 text-xs font-semibold text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2]">
                <Flame
                  className="h-4 w-4 text-ember-600 dark:text-ember-400"
                  aria-hidden="true"
                />
                Fireplace
              </span>
            </div>
          </div>
        </section>

        {/* Bottom CTA Section */}
        <section className="mx-auto max-w-5xl px-5 pb-20 pt-8 sm:px-8">
          <div className="atelier-surface relative overflow-hidden rounded-[30px] px-6 py-12 text-center sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-ember-500/15 blur-3xl dark:bg-ember-500/20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-sage-500/15 blur-3xl dark:bg-sage-500/20"
            />

            <div className="relative">
              <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl dark:text-[#FAF7F2]">
                Try Ticked in{" "}
                <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
                  five seconds.
                </em>
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-base dark:text-[#B5AEA4]">
                Jump straight into a private, browser-local sandbox with sample
                tasks — or create your free account to sync everywhere.
              </p>

              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/demo"
                  className="btn-ink w-full justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm sm:w-auto"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  <span>Launch interactive demo</span>
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-900/15 bg-paper px-6 py-3.5 text-sm font-semibold text-ink transition-all hover:border-ember-500/50 hover:text-ember-600 sm:w-auto dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:text-ember-300"
                >
                  <span>Create free account</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-stone-900/[0.07] bg-paper/60 backdrop-blur-md dark:border-white/[0.07] dark:bg-obsidian/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-7 text-xs text-ink-muted sm:flex-row sm:px-8 lg:px-10 dark:text-[#8E877E]">
          <div className="flex items-center gap-3">
            <TickedBrand size="sm" />
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">
              Private by design · Isolated per account
            </span>
          </div>
          <div className="flex items-center gap-5 font-medium">
            <Link
              href="/demo"
              className="transition-colors hover:text-ink dark:hover:text-white"
            >
              Live Demo
            </Link>
            <Link
              href="/login"
              className="transition-colors hover:text-ink dark:hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="transition-colors hover:text-ink dark:hover:text-white"
            >
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
