"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { HorizonFlourish } from "./HorizonFlourish";
import { PwaInstallButton } from "./PwaManager";
import { SkyBackdrop } from "./SkyBackdrop";
import { ThemeToggle } from "./ThemeProvider";
import { TickedBrand } from "./TickedLogo";

interface VerifyEmailViewProps {
  token?: string;
}

type VerifyStatus = "verifying" | "verified" | "error";

interface VerifyResult {
  ok: boolean;
  error?: string;
}

// Deduplicate single-use token verification across React Strict Mode double-mounts
const verificationRequests = new Map<string, Promise<VerifyResult>>();

function verifyTokenOnce(token: string): Promise<VerifyResult> {
  const existing = verificationRequests.get(token);
  if (existing) return existing;

  const promise = fetch("/api/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  })
    .then(async (response) => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          ok: false,
          error:
            typeof data.error === "string"
              ? data.error
              : "This verification link is invalid or has expired.",
        };
      }
      return { ok: true };
    })
    .catch(() => ({
      ok: false,
      error:
        "Network error while verifying your email. Please refresh the page to try again.",
    }));

  verificationRequests.set(token, promise);
  return promise;
}

export function VerifyEmailView({ token }: VerifyEmailViewProps) {
  const trimmedToken = token?.trim() ?? "";
  const [status, setStatus] = useState<VerifyStatus>(
    trimmedToken ? "verifying" : "error"
  );
  const [errorMessage, setErrorMessage] = useState<string>(
    trimmedToken
      ? ""
      : "This verification URL is missing its token. Request a fresh link from your Ticked workspace."
  );

  useEffect(() => {
    if (!trimmedToken) return;
    let active = true;

    void verifyTokenOnce(trimmedToken).then((result) => {
      if (!active) return;
      if (!result.ok) {
        setStatus("error");
        setErrorMessage(
          result.error ?? "This verification link is invalid or has expired."
        );
        return;
      }

      try {
        window.sessionStorage.removeItem("ticked-pending-verify-url");
      } catch {
        // Ignore storage access errors
      }
      setStatus("verified");
    });

    return () => {
      active = false;
    };
  }, [trimmedToken]);

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden">
      <SkyBackdrop />
      <HorizonFlourish />

      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-6 animate-fade-in sm:px-10 sm:pt-8">
        <Link
          href="/"
          aria-label="Go to Ticked"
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
          <div className="atelier-surface w-full rounded-[30px] border-stone-900/[0.11] p-8 text-center shadow-atelier-lg animate-rise-in sm:p-10 dark:border-[#FAF6F0]/[0.11]">
            {status === "verifying" && (
              <div className="space-y-4 py-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-ember-500/[0.12] text-ember-600 dark:bg-ember-400/15 dark:text-ember-300">
                  <Loader2
                    className="h-6 w-6 animate-spin"
                    aria-hidden="true"
                  />
                </div>
                <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
                  Verifying your email...
                </h1>
                <p className="text-sm text-ink-soft dark:text-[#A39C92]">
                  Confirming your one-time verification token.
                </p>
              </div>
            )}

            {status === "verified" && (
              <div className="space-y-5 animate-fade-in">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-500/15 text-sage-500 dark:bg-sage-400/20 dark:text-sage-400">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
                    Email verified
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                    Your Ticked account is now verified. You&apos;re all set to
                    continue organizing your workspace.
                  </p>
                </div>
                <Link
                  href="/"
                  className="btn-ink group mt-2 w-full gap-2 rounded-2xl px-5 py-4 text-base"
                >
                  Continue to workspace
                  <ArrowRight
                    className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            )}

            {status === "error" && (
              <div className="space-y-5 animate-fade-in">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300">
                  <AlertCircle className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
                    Verification link expired
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
                    {errorMessage}
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 pt-2">
                  <Link
                    href="/"
                    className="btn-ink group w-full gap-2 rounded-2xl px-5 py-3.5 text-sm"
                  >
                    Go to workspace
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="/login"
                    className="rounded-xl py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink dark:text-[#A39C92] dark:hover:text-white"
                  >
                    Sign in to request a new link
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
