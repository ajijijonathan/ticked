"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Command,
  Download,
  Keyboard,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
  Timer,
  Users,
} from "lucide-react";
import { Hero3DCardStage } from "./Hero3DCardStage";
import { HorizonFlourish } from "./HorizonFlourish";
import { InteractivePreviewCard } from "./InteractivePreviewCard";
import {
  LandingFaqSection,
  LiveCaptureBentoCard,
  SoundscapeSamplerStrip,
  StudioShowcaseFrame,
} from "./LandingShowcases";
import { PwaInstallButton } from "./PwaManager";
import { SkyBackdrop } from "./SkyBackdrop";
import { ThemeToggle } from "./ThemeProvider";
import { TickedBrand } from "./TickedLogo";

const DAY_RHYTHM = [
  {
    step: "01",
    phase: "Morning Capture",
    icon: Sun,
    accent:
      "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    title: "Dump what's on your mind in plain English",
    description:
      'Open My Day, press "/", and type naturally — dates, priorities, and multi-line notes fall into place without modal clutter.',
  },
  {
    step: "02",
    phase: "Midday Deep Work",
    icon: Timer,
    accent:
      "bg-sage-500/15 text-sage-500 dark:bg-sage-400/15 dark:text-sage-400",
    title: "Pick one task and turn on gentle rain",
    description:
      "Launch a 25-minute Focus Sprint with procedural Rain, Brown Noise, or Fireplace audio so you finish one meaningful thing at a time.",
  },
  {
    step: "03",
    phase: "Evening Shutdown",
    icon: Sunset,
    accent:
      "bg-ember-500/15 text-ember-600 dark:bg-ember-400/15 dark:text-ember-300",
    title: "Celebrate wins and close the day cleanly",
    description:
      "Review everything you ticked, then roll unfinished tasks to tomorrow in one click so your evening actually feels like yours.",
  },
] as const;

export function LandingPage() {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden">
      <SkyBackdrop />
      <HorizonFlourish />

      {/* Top Frosted Navigation */}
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
              href="#preview"
              className="transition-colors hover:text-ink dark:hover:text-white"
            >
              Preview
            </a>
            <a
              href="#features"
              className="transition-colors hover:text-ink dark:hover:text-white"
            >
              Features
            </a>
            <a
              href="#soundscapes"
              className="transition-colors hover:text-ink dark:hover:text-white"
            >
              Soundscapes
            </a>
            <a
              href="#faq"
              className="transition-colors hover:text-ink dark:hover:text-white"
            >
              FAQ
            </a>
            <Link
              href="/demo"
              className="transition-colors hover:text-ember-600 dark:hover:text-ember-300"
            >
              Live Demo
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
        {/* 1. Editorial Hero Stage */}
        <section className="mx-auto max-w-7xl px-5 pb-14 pt-12 sm:px-8 sm:pt-16 lg:px-10 lg:pb-20 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_1fr] lg:gap-16">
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
                className="mt-6 text-[2.5rem] font-semibold leading-[1.06] tracking-[-0.038em] text-ink sm:text-[3.35rem] lg:text-[3.85rem] dark:text-[#FAF7F2] animate-rise-in"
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

            <div
              className="mx-auto w-full max-w-lg lg:mx-0 lg:max-w-none animate-rise-in"
              style={{ animationDelay: "160ms" }}
            >
              <Hero3DCardStage>
                <InteractivePreviewCard showOnMobile compactWrapper />
              </Hero3DCardStage>
              <div className="mt-4 flex items-center justify-between px-2 text-xs text-ink-muted dark:text-[#8E877E]">
                <span>Move pointer for subtle depth · tick any task above.</span>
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

        {/* 2. Interactive Studio Preview Frame (Show, Don't Tell) */}
        <section
          id="preview"
          aria-labelledby="preview-heading"
          className="mx-auto max-w-6xl px-5 py-12 sm:px-8 lg:px-10"
        >
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
              Inside the Workspace
            </p>
            <h2
              id="preview-heading"
              className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl dark:text-[#FAF7F2]"
            >
              See how calm{" "}
              <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
                clarity
              </em>{" "}
              looks in motion.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-soft sm:text-base dark:text-[#A39C92]">
              Switch between My Day, the Task Detail Inspector, and the Evening
              Shutdown ritual below — every widget is clickable.
            </p>
          </div>

          <StudioShowcaseFrame />
        </section>

        {/* 3. Asymmetric Feature Bento Grid */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
              Crafted Capabilities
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
          </div>

          {/* Top Asymmetric Row: 7-col Interactive Capture + 5-col Keyboard Velocity */}
          <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <LiveCaptureBentoCard />
            </div>

            <article className="atelier-surface flex flex-col justify-between rounded-[26px] p-6 sm:p-7 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
                    <Keyboard className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                    Keyboard Velocity
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-ink sm:text-xl dark:text-[#FAF7F2]">
                  Instant command palette &amp; calm shortcuts
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                  Jump across collections, search every task and note, or launch
                  a focus sprint without lifting your hands.
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                {[
                  {
                    keys: ["Ctrl", "K"],
                    label: "Global search, views & instant capture",
                  },
                  {
                    keys: ["/"],
                    label: "Focus quick-capture bar in any list",
                  },
                  {
                    keys: ["Enter"],
                    label: "Insert a new line inside task notes",
                  },
                  {
                    keys: ["Ctrl", "Enter"],
                    label: "Save multi-line notes or add task",
                  },
                ].map((shortcut) => (
                  <div
                    key={shortcut.label}
                    className="flex items-center justify-between gap-3 rounded-xl border border-stone-900/[0.07] bg-paper/75 px-3.5 py-2.5 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]"
                  >
                    <span className="text-ink-soft dark:text-[#C4BDB3]">
                      {shortcut.label}
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      {shortcut.keys.map((k) => (
                        <kbd
                          key={k}
                          className="inline-flex items-center gap-0.5 rounded-md border border-stone-900/15 bg-paper-elevated px-2 py-0.5 font-mono text-[10.5px] font-semibold text-ink shadow-atelier-xs dark:border-white/15 dark:bg-white/[0.06] dark:text-[#FAF7F2]"
                        >
                          {k === "Ctrl" && (
                            <Command className="h-2.5 w-2.5" aria-hidden="true" />
                          )}
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </div>

          {/* Bottom 3-Column Supporting Row */}
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            <article className="atelier-surface rounded-[24px] p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ember-500/15 text-ember-600 dark:bg-ember-400/15 dark:text-ember-300">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                  Collaboration
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                Shared collections with roles
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                Keep lists private by default, or invite teammates and family as{" "}
                <strong className="font-semibold text-ink dark:text-[#FAF7F2]">
                  Editors
                </strong>{" "}
                or read-only{" "}
                <strong className="font-semibold text-ink dark:text-[#FAF7F2]">
                  Viewers
                </strong>
                .
              </p>
            </article>

            <article className="atelier-surface rounded-[24px] p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sage-500/15 text-sage-500 dark:bg-sage-400/15 dark:text-sage-400">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                  Security
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                Strict tenant isolation
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                Signed HttpOnly sessions, PKCE Google OAuth, verified recovery
                flows, and Row-Level Security keep every workspace private.
              </p>
            </article>

            <article className="atelier-surface rounded-[24px] p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                  <Download className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                  Data Ownership
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                Zero lock-in, 1-click export
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                Your notes belong to you. Export every collection, note, and
                subtask anytime as{" "}
                <span className="font-mono text-xs text-ink dark:text-[#FAF7F2]">
                  Markdown
                </span>
                ,{" "}
                <span className="font-mono text-xs text-ink dark:text-[#FAF7F2]">
                  CSV
                </span>
                , or{" "}
                <span className="font-mono text-xs text-ink dark:text-[#FAF7F2]">
                  JSON
                </span>
                .
              </p>
            </article>
          </div>
        </section>

        {/* 4. Playable Ambient Soundscapes Section */}
        <section
          id="soundscapes"
          aria-label="Playable Focus Soundscapes"
          className="mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10"
        >
          <SoundscapeSamplerStrip />
        </section>

        {/* 5. Three-Beat Editorial Rhythm: A Calm Day in Ticked */}
        <section
          aria-labelledby="rhythm-heading"
          className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Daily Cadence
            </p>
            <h2
              id="rhythm-heading"
              className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-4xl dark:text-[#FAF7F2]"
            >
              A calm rhythm from{" "}
              <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
                morning
              </em>{" "}
              to shutdown.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {DAY_RHYTHM.map((beat) => {
              const Icon = beat.icon;
              return (
                <div
                  key={beat.step}
                  className="atelier-surface relative rounded-[24px] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl ${beat.accent}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold tracking-[0.14em] text-ink-muted/70 dark:text-[#7E786F]">
                      {beat.step} · {beat.phase.toUpperCase()}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                    {beat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                    {beat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. Lightweight FAQ Accordion */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="mx-auto max-w-3xl px-5 py-12 sm:px-8"
        >
          <div className="mb-8 text-center">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
              Questions &amp; Answers
            </p>
            <h2
              id="faq-heading"
              className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl dark:text-[#FAF7F2]"
            >
              Good to know before you start.
            </h2>
          </div>

          <LandingFaqSection />
        </section>

        {/* 7. Bottom CTA Section */}
        <section className="mx-auto max-w-5xl px-5 pb-20 pt-10 sm:px-8">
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

      {/* Minimal Editorial Footer */}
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
