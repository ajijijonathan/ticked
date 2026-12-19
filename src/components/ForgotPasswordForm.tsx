"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Sparkles,
} from "lucide-react";
import { HorizonFlourish } from "./HorizonFlourish";
import { PwaInstallButton } from "./PwaManager";
import { SkyBackdrop } from "./SkyBackdrop";
import { ThemeToggle } from "./ThemeProvider";
import { TickedBrand } from "./TickedLogo";
import { useToast } from "./ToastProvider";

function toLocalHref(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

export function ForgotPasswordForm() {
  const { showError, showSuccess } = useToast();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedState, setSubmittedState] = useState<{
    message: string;
    sent: boolean;
    fallbackUrl?: string;
  } | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg =
          typeof data.error === "string"
            ? data.error
            : "Could not process your request. Please try again.";
        setErrorMessage(msg);
        showError(msg);
        setIsSubmitting(false);
        return;
      }

      const fallbackUrl =
        typeof data.fallbackUrl === "string" ? data.fallbackUrl : undefined;
      const message =
        typeof data.message === "string"
          ? data.message
          : "If an account exists for that email, a password reset link has been sent.";

      setSubmittedState({
        message,
        sent: Boolean(data.sent),
        fallbackUrl,
      });
      showSuccess(
        fallbackUrl
          ? "One-time reset link ready."
          : "Check your email for reset instructions."
      );
    } catch {
      const msg = "Network error. Please check your connection and try again.";
      setErrorMessage(msg);
      showError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden">
      <SkyBackdrop />
      <HorizonFlourish />

      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-6 animate-fade-in sm:px-10 sm:pt-8">
        <Link
          href="/login"
          aria-label="Back to Ticked sign in"
          className="transition-opacity hover:opacity-90"
        >
          <TickedBrand size="md" />
        </Link>

        <div className="flex items-center gap-2.5">
          <PwaInstallButton />
          <ThemeToggle />
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-6 py-10 sm:px-10 sm:py-14"
      >
        <section className="w-full max-w-[490px]">
          <div className="atelier-surface w-full rounded-[30px] border-stone-900/[0.11] p-7 shadow-atelier-lg animate-rise-in sm:p-10 dark:border-[#FAF6F0]/[0.11]">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft transition-colors hover:text-ember-600 dark:text-[#A39C92] dark:hover:text-ember-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to sign in
            </Link>

            <div className="mt-5 flex items-center gap-3.5">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ember-500/[0.12] text-ember-600 dark:bg-ember-400/15 dark:text-ember-300"
                aria-hidden="true"
              >
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[1.65rem] dark:text-[#FAF7F2]">
                  Reset your password
                </h1>
                <p className="mt-0.5 text-sm text-ink-soft dark:text-[#A39C92]">
                  We&apos;ll send a secure, one-time link to your email.
                </p>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/[0.09] px-4 py-3 text-sm font-medium text-rose-700 animate-fade-in dark:text-rose-300"
              >
                {errorMessage}
              </div>
            )}

            {submittedState ? (
              <div className="mt-6 space-y-5 animate-fade-in">
                <div className="rounded-2xl border border-sage-500/25 bg-sage-500/10 p-4 dark:border-sage-400/25 dark:bg-sage-400/10">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-sage-500 dark:text-sage-400"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink dark:text-[#FAF7F2]">
                        {submittedState.fallbackUrl
                          ? "Reset link generated"
                          : "Check your inbox"}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft dark:text-[#C4BDB3]">
                        {submittedState.message}
                      </p>
                    </div>
                  </div>
                </div>

                {submittedState.fallbackUrl && (
                  <div className="rounded-2xl border border-ember-500/30 bg-ember-500/[0.08] p-4 dark:border-ember-400/30 dark:bg-ember-400/10">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ember-700 dark:text-ember-300">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Direct one-time reset link
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-soft dark:text-[#B5AEA4]">
                      Valid for 1 hour. Add{" "}
                      <code className="rounded bg-stone-900/10 px-1 py-0.5 font-mono text-[11px] dark:bg-white/10">
                        RESEND_API_KEY
                      </code>{" "}
                      to deliver these links by email automatically.
                    </p>
                    <Link
                      href={toLocalHref(submittedState.fallbackUrl)}
                      className="btn-ink group mt-3.5 w-full gap-2 rounded-xl px-4 py-3 text-sm"
                    >
                      Open reset link
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-900/[0.08] pt-4 text-sm dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedState(null);
                      setErrorMessage(null);
                    }}
                    className="font-medium text-ink-soft transition-colors hover:text-ink dark:text-[#A39C92] dark:hover:text-white"
                  >
                    Try another email
                  </button>
                  <Link
                    href="/login"
                    className="font-semibold text-ember-600 transition-colors hover:text-ember-700 dark:text-ember-400 dark:hover:text-ember-300"
                  >
                    Return to sign in
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft sm:text-[13px] dark:text-[#B5AEA4]"
                  >
                    Account email
                  </label>
                  <div className="relative mt-2">
                    <Mail
                      className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="forgot-email"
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

                <button
                  type="submit"
                  disabled={isSubmitting || !email.trim()}
                  className="btn-ink group w-full gap-2.5 rounded-2xl px-5 py-4 text-base disabled:opacity-55"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        className="h-5 w-5 animate-spin"
                        aria-hidden="true"
                      />
                      Sending reset link...
                    </>
                  ) : (
                    <>
                      Send reset link
                      <ArrowRight
                        className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
