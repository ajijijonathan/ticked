"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { HorizonFlourish } from "./HorizonFlourish";
import { PwaInstallButton } from "./PwaManager";
import { SkyBackdrop } from "./SkyBackdrop";
import { ThemeToggle } from "./ThemeProvider";
import { TickedBrand } from "./TickedLogo";
import { useToast } from "./ToastProvider";

interface ResetPasswordFormProps {
  token?: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const { showError, showSuccess } = useToast();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isResetComplete, setIsResetComplete] = useState(false);

  const trimmedToken = token?.trim() ?? "";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      const msg = "Password must be at least 8 characters long.";
      setErrorMessage(msg);
      return;
    }

    if (password !== confirmPassword) {
      const msg = "Passwords do not match. Please check and try again.";
      setErrorMessage(msg);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: trimmedToken, password }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg =
          typeof data.error === "string"
            ? data.error
            : "This reset link is invalid or has expired.";
        setErrorMessage(msg);
        showError(msg);
        setIsSubmitting(false);
        return;
      }

      setIsResetComplete(true);
      showSuccess("Password updated. You can now sign in.");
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
            {!trimmedToken ? (
              <div className="space-y-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300">
                  <AlertCircle className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
                    Invalid reset link
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                    This password reset URL is missing its security token or has
                    been cut off. Please request a fresh link.
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 pt-2">
                  <Link
                    href="/forgot-password"
                    className="btn-ink group w-full gap-2 rounded-2xl px-5 py-3.5 text-sm"
                  >
                    Request a new reset link
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-xl py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink dark:text-[#A39C92] dark:hover:text-white"
                  >
                    Back to sign in
                  </Link>
                </div>
              </div>
            ) : isResetComplete ? (
              <div className="space-y-5 text-center animate-fade-in">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-500/15 text-sage-500 dark:bg-sage-400/20 dark:text-sage-400">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
                    Password updated
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                    Your new password has been saved securely. You can sign in
                    to your Ticked workspace right away.
                  </p>
                </div>
                <Link
                  href="/login"
                  className="btn-ink group mt-2 w-full gap-2 rounded-2xl px-5 py-4 text-base"
                >
                  Sign in with new password
                  <ArrowRight
                    className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            ) : (
              <>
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
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[1.65rem] dark:text-[#FAF7F2]">
                      Choose a new password
                    </h1>
                    <p className="mt-0.5 text-sm text-ink-soft dark:text-[#A39C92]">
                      Make it at least 8 characters long.
                    </p>
                  </div>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/[0.09] px-4 py-3 text-sm font-medium text-rose-700 animate-fade-in dark:text-rose-300"
                  >
                    <p>{errorMessage}</p>
                    {errorMessage.toLowerCase().includes("expired") && (
                      <Link
                        href="/forgot-password"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold underline hover:opacity-80"
                      >
                        Request a fresh reset link
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className="mt-6 space-y-5"
                  noValidate
                >
                  <div>
                    <label
                      htmlFor="reset-password"
                      className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft sm:text-[13px] dark:text-[#B5AEA4]"
                    >
                      New password
                    </label>
                    <div className="relative mt-2">
                      <Lock
                        className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="reset-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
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
                          <EyeOff
                            className="h-[18px] w-[18px]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Eye
                            className="h-[18px] w-[18px]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reset-confirm-password"
                      className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft sm:text-[13px] dark:text-[#B5AEA4]"
                    >
                      Confirm new password
                    </label>
                    <div className="relative mt-2">
                      <Lock
                        className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="reset-confirm-password"
                        name="confirmPassword"
                        type={showConfirm ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your new password"
                        className="block w-full rounded-2xl border border-stone-900/15 bg-paper/75 py-3.5 pl-11 pr-12 text-base text-ink placeholder-ink-muted transition-all focus:border-ember-500/80 focus:bg-paper-elevated focus:outline-none focus:ring-4 focus:ring-ember-500/15 dark:border-white/15 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:placeholder-[#7A746B] dark:focus:border-ember-400/80 dark:focus:bg-white/[0.06] dark:focus:ring-ember-400/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((prev) => !prev)}
                        aria-label={
                          showConfirm
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        {showConfirm ? (
                          <EyeOff
                            className="h-[18px] w-[18px]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Eye
                            className="h-[18px] w-[18px]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || !password || !confirmPassword}
                    className="btn-ink group w-full gap-2.5 rounded-2xl px-5 py-4 text-base disabled:opacity-55"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2
                          className="h-5 w-5 animate-spin"
                          aria-hidden="true"
                        />
                        Saving password...
                      </>
                    ) : (
                      <>
                        Update password
                        <ArrowRight
                          className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
