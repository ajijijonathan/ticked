"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Wind,
} from "lucide-react";
import { BeeSwarmFooter } from "./BeeSwarmFooter";
import { SkyBackdrop } from "./SkyBackdrop";
import { TickedBrand, TickedLogo } from "./TickedLogo";
import { PwaInstallButton } from "./PwaManager";
import { ThemeToggle } from "./ThemeProvider";
import { useToast } from "./ToastProvider";

interface AuthFormProps {
  mode: "login" | "signup";
  oauthError?: string;
  oauthProvider?: string;
  enabledProviders?: {
    google: boolean;
    facebook: boolean;
  };
}

function getOAuthErrorMessage(
  code: string | undefined,
  provider: string | undefined
): string | null {
  if (!code) return null;
  const label =
    provider === "google"
      ? "Google"
      : provider === "facebook"
        ? "Facebook"
        : "Social";

  switch (code) {
    case "not_configured":
      return provider === "google"
        ? "Google sign-in is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your environment variables."
        : provider === "facebook"
          ? "Facebook sign-in is not configured yet. Add FACEBOOK_CLIENT_ID and FACEBOOK_CLIENT_SECRET to your environment variables."
          : "This social sign-in provider is not configured yet.";
    case "cancelled":
      return `${label} sign-in was cancelled.`;
    case "no_email":
      return `${label} did not share an email address for your account. Please allow email access or sign in with email and password.`;
    case "unverified_email":
      return `Please verify your ${label} email address before signing in.`;
    case "invalid_state":
      return "Your sign-in session expired. Please try again.";
    default:
      return `Could not complete ${label} sign-in right now. Please try again.`;
  }
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28a12 12 0 0 0 0 10.76l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#1877F2"
        d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.69.24 2.69.24v2.97h-1.51c-1.5 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z"
      />
    </svg>
  );
}

interface TextSegment {
  text: string;
  accent?: boolean;
}

const LOGIN_SEGMENTS: TextSegment[] = [
  { text: "A calmer way to " },
  { text: "finish", accent: true },
  { text: " what matters." },
];

const SIGNUP_SEGMENTS: TextSegment[] = [
  { text: "Begin your " },
  { text: "quiet", accent: true },
  { text: " workspace." },
];

const PREVIEW_TASKS = [
  {
    title: "Finalize Q4 product roadmap",
    done: true,
  },
  {
    title: "Review design polish & mobile flow",
    done: true,
  },
  {
    title: "Book evening studio session",
    done: false,
    due: "Today",
  },
];

type TypePhase = "typing" | "holding" | "deleting" | "paused";

/**
 * Editorial typewriter headline with zero layout shift (ghost-height locked),
 * preserved italic ember emphasis, and a luminous blinking typing cursor.
 */
function TypewriterHeadline({ segments }: { segments: TextSegment[] }) {
  const fullText = useMemo(
    () => segments.map((s) => s.text).join(""),
    [segments]
  );
  const totalLen = fullText.length;

  const [charCount, setCharCount] = useState(0);
  const [phase, setPhase] = useState<TypePhase>("typing");
  const [reducedMotion, setReducedMotion] = useState(false);

  // Reset cleanly if mode switches between login and signup
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const prefersReduced = mq.matches;
      setReducedMotion(prefersReduced);
      if (prefersReduced) {
        setCharCount(totalLen);
        setPhase("holding");
      } else {
        setCharCount(0);
        setPhase("typing");
      }
    };

    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [fullText, totalLen]);

  useEffect(() => {
    if (reducedMotion) return;

    let timer: ReturnType<typeof setTimeout>;

    if (phase === "typing") {
      if (charCount < totalLen) {
        const nextChar = fullText[charCount];
        const delay =
          nextChar === "." ? 140 : nextChar === " " ? 92 : 56;
        timer = setTimeout(() => setCharCount((c) => c + 1), delay);
      } else {
        timer = setTimeout(() => setPhase("holding"), 140);
      }
    } else if (phase === "holding") {
      timer = setTimeout(() => setPhase("deleting"), 2600);
    } else if (phase === "deleting") {
      if (charCount > 0) {
        timer = setTimeout(() => setCharCount((c) => c - 1), 28);
      } else {
        timer = setTimeout(() => setPhase("paused"), 140);
      }
    } else {
      timer = setTimeout(() => setPhase("typing"), 560);
    }

    return () => clearTimeout(timer);
  }, [charCount, phase, totalLen, fullText, reducedMotion]);

  // Slice styled segments up to charCount so "finish" / "quiet" retains its serif italic styling mid-type
  const renderedSegments = useMemo(() => {
    let remaining = charCount;
    return segments.map((seg, idx) => {
      if (remaining <= 0) return null;
      const slice = seg.text.slice(0, remaining);
      remaining -= seg.text.length;
      if (seg.accent) {
        return (
          <em
            key={idx}
            className="font-serif font-normal italic text-ember-600 dark:text-ember-400"
          >
            {slice}
          </em>
        );
      }
      return <React.Fragment key={idx}>{slice}</React.Fragment>;
    });
  }, [segments, charCount]);

  const isCursorBlinking = phase === "holding" || phase === "paused";

  return (
    <h1
      aria-label={fullText}
      className="relative mt-5 text-[2.35rem] font-semibold leading-[1.08] tracking-[-0.038em] text-ink sm:text-[3.1rem] lg:text-[3.55rem] xl:text-[3.85rem] dark:text-[#FAF7F2]"
    >
      {/* Invisible full phrase locks exact multi-line height so nothing jumps while typing/deleting */}
      <span aria-hidden="true" className="invisible select-none block">
        {segments.map((seg, idx) =>
          seg.accent ? (
            <em key={idx} className="font-serif font-normal italic">
              {seg.text}
            </em>
          ) : (
            <React.Fragment key={idx}>{seg.text}</React.Fragment>
          )
        )}
        <span className="inline-block w-[4px]" />
      </span>

      {/* Live animated typed text + fluid molten-ember cursor */}
      <span aria-hidden="true" className="absolute inset-0 block">
        {"\u200B"}
        {renderedSegments}
        {!reducedMotion && (
          <span
            className={`relative ml-[0.07em] inline-block h-[0.86em] w-[2.5px] translate-y-[0.08em] rounded-full bg-gradient-to-b from-[#FFA074] via-ember-500 to-ember-700 align-baseline transition-shadow duration-300 sm:w-[3px] dark:from-[#FFB590] dark:via-ember-400 dark:to-ember-600 ${isCursorBlinking
              ? "animate-cursor-blink shadow-[0_0_10px_rgba(217,93,57,0.55)] dark:shadow-[0_0_14px_rgba(232,115,74,0.7)]"
              : "opacity-100 shadow-[0_0_16px_rgba(217,93,57,0.8),0_0_4px_rgba(255,160,116,0.9)] dark:shadow-[0_0_18px_rgba(232,115,74,0.9),0_0_5px_rgba(255,181,144,0.95)]"
              }`}
          />
        )}
      </span>
    </h1>
  );
}

export function AuthForm({
  mode,
  oauthError,
  oauthProvider,
  enabledProviders,
}: AuthFormProps) {
  const router = useRouter();
  const { showError, showSuccess } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    getOAuthErrorMessage(oauthError, oauthProvider)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "facebook" | null>(
    null
  );
  const [thirdTaskTicked, setThirdTaskTicked] = useState(false);
  const [todayStamp, setTodayStamp] = useState("");
  const [calmMode, setCalmMode] = useState(false);

  const isSignup = mode === "signup";
  const headlineSegments = isSignup ? SIGNUP_SEGMENTS : LOGIN_SEGMENTS;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ticked-login-calm-mode");
      if (saved === "true") setCalmMode(true);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleCalmMode = () => {
    setCalmMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("ticked-login-calm-mode", String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const oauthMsg = getOAuthErrorMessage(oauthError, oauthProvider);
    if (oauthMsg) {
      setErrorMessage(oauthMsg);
    }
  }, [oauthError, oauthProvider]);

  useEffect(() => {
    try {
      setTodayStamp(
        new Intl.DateTimeFormat("en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
        }).format(new Date())
      );
    } catch {
      setTodayStamp("");
    }
  }, []);

  // Gentle looping completion preview on the third card task (disabled on reduced motion)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const interval = setInterval(() => {
      setThirdTaskTicked((prev) => !prev);
    }, 3600);

    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";
      const payload = isSignup
        ? { name: name.trim() || undefined, email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg =
          typeof data.error === "string"
            ? data.error
            : "Authentication failed. Please check your details.";
        setErrorMessage(msg);
        showError(msg);
        setIsSubmitting(false);
        return;
      }

      if (isSignup) {
        if (typeof data.verificationFallbackUrl === "string") {
          try {
            window.sessionStorage.setItem(
              "ticked-pending-verify-url",
              data.verificationFallbackUrl
            );
          } catch {
            // Ignore storage access errors
          }
        }
        showSuccess(
          data.verificationSent
            ? "Account created. Check your email to verify."
            : "Account created. Verify your email from the workspace banner."
        );
      } else {
        showSuccess("Signed in.");
      }
      router.push("/");
      router.refresh();
    } catch {
      const msg = "Network error. Please check your connection and try again.";
      setErrorMessage(msg);
      showError(msg);
      setIsSubmitting(false);
    }
  };

  const fillDemoAccount = () => {
    setEmail("testuser@example.com");
    setPassword("Password123!");
    setErrorMessage(null);
  };

  const completedPreviewCount = thirdTaskTicked ? 3 : 2;

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden">
      <SkyBackdrop />
      {!calmMode && <BeeSwarmFooter />}

      {/* Spacious Floating Top Bar */}
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-6 animate-fade-in sm:px-10 sm:pt-8">
        <TickedBrand size="md" />

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleCalmMode}
            aria-pressed={calmMode}
            title={
              calmMode
                ? "Switch back to subtle bee swarm on desktop"
                : "Hide bee swarm for pure calm mode"
            }
            className="hidden h-9 items-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper-elevated/85 px-3 text-xs font-semibold text-ink-soft shadow-atelier-xs backdrop-blur-md transition-all hover:border-ember-500/40 hover:text-ink xl:inline-flex dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:border-ember-400/40 dark:hover:text-white"
          >
            {calmMode ? (
              <>
                <Wind className="h-3.5 w-3.5 text-sage-500 dark:text-sage-400" aria-hidden="true" />
                Calm
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                Swarm
              </>
            )}
          </button>
          <PwaInstallButton />
          <ThemeToggle />
        </div>
      </header>

      {/* Bold, Full-Presence Split Editorial Stage */}
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-7xl flex-1 items-center px-6 py-10 sm:px-10 sm:py-12 lg:py-14"
      >
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.08fr_1fr] lg:gap-14 xl:gap-20">
          {/* Left Hero Column — Animated Brand Story & Live Workspace Preview */}
          <section className="mx-auto w-full max-w-[540px] text-center lg:mx-0 lg:max-w-none lg:text-left">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-stone-900/10 bg-paper-elevated/85 px-3.5 py-1.5 shadow-atelier-xs backdrop-blur-md animate-rise-in dark:border-white/10 dark:bg-white/[0.05]">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-ember-500" />
              </span>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft dark:text-[#C4BDB3]">
                {todayStamp || "Private Workspace"}
              </span>
            </div>

            <TypewriterHeadline segments={headlineSegments} />

            <p
              className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg lg:mt-5 animate-rise-in dark:text-[#B5AEA4]"
              style={{ animationDelay: "120ms" }}
            >
              Organize private lists, track due dates at a glance, and move
              through your day with crisp focus — synced and strictly isolated
              to your account.
            </p>

            {/* Floating Desktop Preview Card with Live Ticking Motion */}
            <div
              aria-hidden="true"
              className="mt-8 hidden max-w-lg animate-rise-in lg:block"
              style={{ animationDelay: "220ms" }}
            >
              <div className="atelier-surface animate-float-slow rounded-[26px] p-5 shadow-atelier-md transition-shadow duration-500 hover:shadow-atelier-lg">
                <div className="flex items-center justify-between border-b border-stone-900/[0.08] pb-3.5 dark:border-white/[0.08]">
                  <div className="flex items-center gap-2.5">
                    <TickedLogo size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-ink dark:text-[#FAF7F2]">
                        Today&apos;s Focus
                      </p>
                      <p className="text-xs text-ink-muted dark:text-[#8E877E]">
                        Work Sprint · Personal
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-xs font-semibold tabular-nums transition-colors duration-500 ${thirdTaskTicked
                      ? "bg-sage-500/15 text-sage-500 dark:bg-sage-400/20 dark:text-sage-400"
                      : "bg-ember-500/[0.12] text-ember-700 dark:bg-ember-400/15 dark:text-ember-300"
                      }`}
                  >
                    {completedPreviewCount} / 3 ticked
                  </span>
                </div>

                <ul className="mt-3.5 space-y-2.5">
                  {PREVIEW_TASKS.map((task, idx) => {
                    const isDone = idx === 2 ? thirdTaskTicked : task.done;
                    return (
                      <li
                        key={task.title}
                        style={{ animationDelay: `${280 + idx * 85}ms` }}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-stone-900/[0.06] bg-paper/70 px-3.5 py-2.5 transition-all duration-300 animate-rise-in hover:-translate-y-[1px] hover:border-stone-900/[0.12] dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-white/[0.12]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                            {idx === 2 && isDone && (
                              <span className="animate-ring-burst absolute inset-0 rounded-full border-2 border-ember-500/70" />
                            )}
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all duration-300 ${isDone
                                ? "scale-100 border-ember-500 bg-ember-500 text-white shadow-[0_2px_8px_rgba(217,93,57,0.35)]"
                                : "scale-95 border-stone-900/25 bg-transparent dark:border-white/25"
                                }`}
                            >
                              {isDone && (
                                <svg
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  className="h-3 w-3"
                                >
                                  <path
                                    d="M3.5 8.5L6.5 11.5L12.5 4.5"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeDasharray="24"
                                    className="animate-check-draw"
                                  />
                                </svg>
                              )}
                            </span>
                          </span>
                          <span
                            className={`truncate text-sm font-medium transition-colors duration-300 ${isDone
                              ? "text-ink-muted line-through dark:text-[#7E786F]"
                              : "text-ink dark:text-[#FAF7F2]"
                              }`}
                          >
                            {task.title}
                          </span>
                        </div>

                        {task.due && !isDone ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                            <CalendarClock className="h-3 w-3" />
                            {task.due}
                          </span>
                        ) : (
                          <span className="shrink-0 font-mono text-[11px] text-ink-muted dark:text-[#7E786F]">
                            Done
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Subtle Trust Highlights on Desktop */}
            <div
              className="mt-6 hidden flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-soft animate-rise-in lg:flex dark:text-[#9C958B]"
              style={{ animationDelay: "360ms" }}
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-ember-500 dark:text-ember-400"
                  aria-hidden="true"
                />
                Isolated per account
              </span>
              <span className="inline-flex items-center gap-2">
                <Sparkles
                  className="h-4 w-4 text-ember-500 dark:text-ember-400"
                  aria-hidden="true"
                />
                Live counters &amp; due dates
              </span>
            </div>
          </section>

          {/* Right Auth Column — Spacious, High-Contrast Login/Signup Card */}
          <section className="mx-auto w-full max-w-[520px] lg:ml-auto lg:mr-0">
            <div
              className="atelier-surface w-full rounded-[30px] border-stone-900/[0.11] p-7 shadow-atelier-lg transition-shadow duration-500 hover:shadow-[0_8px_24px_rgba(23,22,20,0.06),0_36px_72px_-16px_rgba(23,22,20,0.2)] sm:p-10 animate-rise-in dark:border-[#FAF6F0]/[0.11]"
              style={{ animationDelay: "120ms" }}
            >
              {/* Card Title */}
              <div className="mb-6">
                <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[1.7rem] dark:text-[#FAF7F2]">
                  {isSignup ? "Create your account" : "Welcome back"}
                </h2>
                <p className="mt-1.5 text-sm text-ink-soft sm:text-[15px] dark:text-[#A39C92]">
                  {isSignup
                    ? "Start organizing your private lists in seconds."
                    : "Sign in to continue to your Ticked workspace."}
                </p>
              </div>

              {/* Generous Mode Switcher Tabs */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 rounded-2xl bg-stone-900/[0.06] p-1.5 dark:bg-white/[0.06]"
              >
                <Link
                  href="/login"
                  role="tab"
                  aria-selected={!isSignup}
                  className={`rounded-xl py-2.5 text-center text-sm font-semibold transition-all duration-200 ${!isSignup
                    ? "bg-paper-elevated text-ink shadow-atelier-sm dark:bg-[#2A2724] dark:text-[#FAF7F2]"
                    : "text-ink-soft hover:text-ink dark:text-[#A39C92] dark:hover:text-white"
                    }`}
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  role="tab"
                  aria-selected={isSignup}
                  className={`rounded-xl py-2.5 text-center text-sm font-semibold transition-all duration-200 ${isSignup
                    ? "bg-paper-elevated text-ink shadow-atelier-sm dark:bg-[#2A2724] dark:text-[#FAF7F2]"
                    : "text-ink-soft hover:text-ink dark:text-[#A39C92] dark:hover:text-white"
                    }`}
                >
                  Create account
                </Link>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/[0.09] px-4 py-3 text-sm font-medium text-rose-700 animate-fade-in dark:text-rose-300"
                >
                  {errorMessage}
                </div>
              )}

              {/* Social OAuth Button(s) — Google primary; Facebook shown only if configured */}
              <div
                className={`mt-6 grid grid-cols-1 gap-2.5 animate-rise-in ${enabledProviders?.facebook ? "sm:grid-cols-2" : ""
                  }`}
                style={{ animationDelay: "145ms" }}
              >
                <a
                  href={`/api/auth/oauth/google?from=${mode}`}
                  onClick={() => setOauthLoading("google")}
                  title={
                    enabledProviders && !enabledProviders.google
                      ? "Configure GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET to enable Google sign-in"
                      : undefined
                  }
                  className={`inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border border-stone-900/15 bg-paper/85 px-4 py-3 text-sm font-semibold text-ink shadow-atelier-xs transition-all hover:border-ember-500/45 hover:bg-paper-elevated active:scale-[0.98] dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:border-ember-400/50 dark:hover:bg-white/[0.09] ${oauthLoading && oauthLoading !== "google"
                      ? "pointer-events-none opacity-60"
                      : ""
                    }`}
                >
                  {oauthLoading === "google" ? (
                    <Loader2
                      className="h-4 w-4 animate-spin text-ember-500"
                      aria-hidden="true"
                    />
                  ) : (
                    <GoogleIcon className="h-[18px] w-[18px] shrink-0" />
                  )}
                  <span>
                    {enabledProviders?.facebook
                      ? "Google"
                      : "Continue with Google"}
                  </span>
                </a>

                {enabledProviders?.facebook && (
                  <a
                    href={`/api/auth/oauth/facebook?from=${mode}`}
                    onClick={() => setOauthLoading("facebook")}
                    className={`inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border border-stone-900/15 bg-paper/85 px-4 py-3 text-sm font-semibold text-ink shadow-atelier-xs transition-all hover:border-ember-500/45 hover:bg-paper-elevated active:scale-[0.98] dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:border-ember-400/50 dark:hover:bg-white/[0.09] ${oauthLoading && oauthLoading !== "facebook"
                        ? "pointer-events-none opacity-60"
                        : ""
                      }`}
                  >
                    {oauthLoading === "facebook" ? (
                      <Loader2
                        className="h-4 w-4 animate-spin text-ember-500"
                        aria-hidden="true"
                      />
                    ) : (
                      <FacebookIcon className="h-[18px] w-[18px] shrink-0" />
                    )}
                    <span>Facebook</span>
                  </a>
                )}
              </div>

              <div
                className="relative my-5 flex items-center animate-fade-in"
                aria-hidden="true"
              >
                <div className="flex-grow border-t border-stone-900/10 dark:border-white/10" />
                <span className="mx-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                  or with email
                </span>
                <div className="flex-grow border-t border-stone-900/10 dark:border-white/10" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {isSignup && (
                  <div
                    className="animate-rise-in"
                    style={{ animationDelay: "160ms" }}
                  >
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft sm:text-[13px] dark:text-[#B5AEA4]"
                    >
                      Name{" "}
                      <span className="font-normal normal-case tracking-normal opacity-70">
                        (optional)
                      </span>
                    </label>
                    <div className="relative mt-2">
                      <User
                        className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Jonathan Ajiji"
                        maxLength={80}
                        className="block w-full rounded-2xl border border-stone-900/15 bg-paper/75 py-3.5 pl-11 pr-4 text-base text-ink placeholder-ink-muted transition-all focus:border-ember-500/80 focus:bg-paper-elevated focus:outline-none focus:ring-4 focus:ring-ember-500/15 dark:border-white/15 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:placeholder-[#7A746B] dark:focus:border-ember-400/80 dark:focus:bg-white/[0.06] dark:focus:ring-ember-400/20"
                      />
                    </div>
                  </div>
                )}

                <div
                  className="animate-rise-in"
                  style={{ animationDelay: "200ms" }}
                >
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft sm:text-[13px] dark:text-[#B5AEA4]"
                  >
                    Email
                  </label>
                  <div className="relative mt-2">
                    <Mail
                      className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@domain.com"
                      aria-invalid={Boolean(errorMessage)}
                      className="block w-full rounded-2xl border border-stone-900/15 bg-paper/75 py-3.5 pl-11 pr-4 text-base text-ink placeholder-ink-muted transition-all focus:border-ember-500/80 focus:bg-paper-elevated focus:outline-none focus:ring-4 focus:ring-ember-500/15 dark:border-white/15 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:placeholder-[#7A746B] dark:focus:border-ember-400/80 dark:focus:bg-white/[0.06] dark:focus:ring-ember-400/20"
                    />
                  </div>
                </div>

                <div
                  className="animate-rise-in"
                  style={{ animationDelay: "250ms" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft sm:text-[13px] dark:text-[#B5AEA4]"
                    >
                      Password
                    </label>
                    {!isSignup && (
                      <Link
                        href="/forgot-password"
                        className="text-xs font-semibold text-ember-600 transition-colors hover:text-ember-700 hover:underline dark:text-ember-400 dark:hover:text-ember-300"
                      >
                        Forgot password?
                      </Link>
                    )}
                  </div>
                  <div className="relative mt-2">
                    <Lock
                      className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        isSignup ? "new-password" : "current-password"
                      }
                      required
                      minLength={isSignup ? 8 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        isSignup ? "Minimum 8 characters" : "Enter your password"
                      }
                      aria-describedby={isSignup ? "password-hint" : undefined}
                      aria-invalid={Boolean(errorMessage)}
                      className="block w-full rounded-2xl border border-stone-900/15 bg-paper/75 py-3.5 pl-11 pr-12 text-base text-ink placeholder-ink-muted transition-all focus:border-ember-500/80 focus:bg-paper-elevated focus:outline-none focus:ring-4 focus:ring-ember-500/15 dark:border-white/15 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:placeholder-[#7A746B] dark:focus:border-ember-400/80 dark:focus:bg-white/[0.06] dark:focus:ring-ember-400/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                      ) : (
                        <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {isSignup && (
                    <p
                      id="password-hint"
                      className="mt-2 text-xs text-ink-muted dark:text-[#8E877E]"
                    >
                      At least 8 characters. Encrypted at rest.
                    </p>
                  )}
                </div>

                <div
                  className="animate-rise-in"
                  style={{ animationDelay: "300ms" }}
                >
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-ink group mt-2 w-full gap-2.5 rounded-2xl px-5 py-4 text-base"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2
                          className="h-5 w-5 animate-spin"
                          aria-hidden="true"
                        />
                        {isSignup
                          ? "Creating workspace..."
                          : "Entering workspace..."}
                      </>
                    ) : (
                      <>
                        {isSignup
                          ? "Create private workspace"
                          : "Enter workspace"}
                        <ArrowRight
                          className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {!isSignup && (
                <div
                  className="mt-6 flex items-center justify-between gap-4 border-t border-stone-900/[0.08] pt-5 animate-rise-in dark:border-white/[0.08]"
                  style={{ animationDelay: "340ms" }}
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft sm:text-[13px] dark:text-[#C4BDB3]">
                      <KeyRound
                        className="h-3.5 w-3.5 text-ember-500 dark:text-ember-400"
                        aria-hidden="true"
                      />
                      Demo account
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs text-ink-muted dark:text-[#8E877E]">
                      testuser@example.com
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fillDemoAccount}
                    className="shrink-0 rounded-xl border border-stone-900/15 bg-paper px-4 py-2 text-sm font-semibold text-ink transition-all hover:border-ember-500/50 hover:text-ember-600 active:scale-[0.97] dark:border-white/15 dark:bg-white/[0.05] dark:text-[#F5F1E8] dark:hover:border-ember-400/50 dark:hover:text-ember-300"
                  >
                    Use demo
                  </button>
                </div>
              )}
            </div>

            <p className="mt-5 text-center font-mono text-xs tracking-[0.04em] text-ink-muted/85 lg:hidden dark:text-[#8E877E]">
              Private by design · Isolated per account
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
