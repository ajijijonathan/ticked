"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  CheckCircle2,
  Compass,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Loader2,
  Mail,
  Settings,
  User,
  X,
} from "lucide-react";
import type { UserSummary } from "@/lib/types";
import { useToast } from "./ToastProvider";

interface AccountSettingsModalProps {
  open: boolean;
  user: UserSummary;
  remindersEnabled: boolean;
  verificationFallbackUrl?: string | null;
  isResendingVerification?: boolean;
  onResendVerification?: () => Promise<void>;
  onToggleReminders: (enable: boolean) => Promise<void>;
  onSendTestReminder: () => Promise<void>;
  onReplayWalkthrough?: () => void;
  onUserUpdated: (user: UserSummary) => void;
  onAccountDeleted: () => void;
  onClose: () => void;
}

function toLocalHref(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

export function AccountSettingsModal({
  open,
  user,
  remindersEnabled,
  verificationFallbackUrl,
  isResendingVerification = false,
  onResendVerification,
  onToggleReminders,
  onSendTestReminder,
  onReplayWalkthrough,
  onUserUpdated,
  onAccountDeleted,
  onClose,
}: AccountSettingsModalProps) {
  const { showError, showSuccess } = useToast();
  const [name, setName] = useState(user.name ?? "");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteEmailConfirm, setDeleteEmailConfirm] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isTogglingReminders, setIsTogglingReminders] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(user.name ?? "");
    setCurrentPassword("");
    setNewPassword("");
    setDeletePassword("");
    setDeleteEmailConfirm("");
    setShowDeleteConfirm(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, user.name, onClose]);

  if (!open) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Could not update profile.");
        return;
      }
      onUserUpdated(data.user);
      showSuccess("Profile updated.");
    } catch {
      showError("Network error while updating profile.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) return;
    if (user.hasPassword && !currentPassword) return;
    setIsSavingPassword(true);
    try {
      const payload = user.hasPassword
        ? { currentPassword, newPassword }
        : { newPassword };
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Could not update password.");
        return;
      }
      if (data.user) {
        onUserUpdated(data.user);
      }
      setCurrentPassword("");
      setNewPassword("");
      showSuccess(
        user.hasPassword
          ? "Password updated securely."
          : "Password added to your account."
      );
    } catch {
      showError("Network error while updating password.");
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user.hasPassword && !deletePassword) return;
    if (!user.hasPassword && !deleteEmailConfirm.trim()) return;
    setIsDeletingAccount(true);
    try {
      const payload = user.hasPassword
        ? { password: deletePassword }
        : { confirmEmail: deleteEmailConfirm.trim() };
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Could not delete account.");
        setIsDeletingAccount(false);
        return;
      }
      showSuccess("Account deleted.");
      onAccountDeleted();
    } catch {
      showError("Network error while deleting account.");
      setIsDeletingAccount(false);
    }
  };

  const handleReminderToggle = async () => {
    setIsTogglingReminders(true);
    try {
      await onToggleReminders(!remindersEnabled);
    } finally {
      setIsTogglingReminders(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/70 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-stone-900/10 bg-paper-elevated p-6 shadow-atelier-lg animate-fade-in dark:border-white/10 dark:bg-obsidian-card dark:shadow-obsidian-card"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ember-500/[0.12] text-ember-600 dark:bg-ember-400/15 dark:text-ember-300"
              aria-hidden="true"
            >
              <Settings className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="account-modal-title"
                className="text-base font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]"
              >
                Account, Reminders &amp; Export
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <p className="font-mono text-[11px] text-ink-muted dark:text-[#8E877E]">
                  {user.email}
                </p>
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sage-500 dark:bg-sage-400/20 dark:text-sage-400">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-amber-300">
                    <AlertCircle className="h-3 w-3" aria-hidden="true" />
                    Unverified
                  </span>
                )}
                {user.linkedProviders.map((provider) => (
                  <span
                    key={provider}
                    className="inline-flex items-center rounded-full bg-stone-900/[0.07] px-2 py-0.5 font-mono text-[10px] font-semibold capitalize text-ink-soft dark:bg-white/10 dark:text-[#C4BDB3]"
                  >
                    {provider}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account settings"
            className="rounded-lg p-1 text-ink-muted hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {!user.emailVerified && onResendVerification && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 dark:border-amber-400/25 dark:bg-amber-400/10">
              <div className="flex items-start gap-2.5">
                <Mail
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                    Email verification pending
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-soft dark:text-[#C4BDB3]">
                    Verify your address to secure password recovery and account
                    notifications.
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {verificationFallbackUrl && (
                      <Link
                        href={toLocalHref(verificationFallbackUrl)}
                        onClick={onClose}
                        className="inline-flex items-center gap-1 rounded-xl bg-ember-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ember-600"
                      >
                        Verify now
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    )}
                    <button
                      type="button"
                      disabled={isResendingVerification}
                      onClick={() => void onResendVerification()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-900/15 bg-paper-elevated px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ember-500/50 hover:text-ember-600 disabled:opacity-55 dark:border-white/15 dark:bg-white/[0.06] dark:text-[#FAF7F2] dark:hover:text-ember-300"
                    >
                      {isResendingVerification ? (
                        <>
                          <Loader2
                            className="h-3 w-3 animate-spin"
                            aria-hidden="true"
                          />
                          Sending...
                        </>
                      ) : (
                        "Resend verification link"
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Profile Section */}
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              Profile
            </h3>
            <div className="flex gap-2">
              <label htmlFor="account-display-name" className="sr-only">
                Display name
              </label>
              <input
                id="account-display-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your display name"
                maxLength={80}
                className="block flex-1 rounded-xl border border-stone-900/15 bg-paper/70 px-3 py-2 text-xs text-ink placeholder-ink-muted focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/15 dark:bg-white/[0.04] dark:text-[#FAF7F2]"
              />
              <button
                type="submit"
                disabled={isSavingProfile}
                className="btn-ink px-4 py-2 text-xs"
              >
                {isSavingProfile ? "Saving..." : "Save"}
              </button>
            </div>
          </form>

          {/* Due-Date PWA Reminders */}
          <div className="border-t border-stone-900/[0.08] pt-5 dark:border-white/[0.08]">
            <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Due-Date Reminders (PWA Notifications)
            </h3>
            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl border border-stone-900/[0.08] bg-paper/70 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                  Daily due-date alerts
                </p>
                <p className="mt-0.5 text-[11px] text-ink-soft dark:text-[#9C958B]">
                  Get a calm browser/PWA notification when you have tasks due today or overdue.
                </p>
              </div>
              <button
                type="button"
                disabled={isTogglingReminders}
                onClick={() => void handleReminderToggle()}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  remindersEnabled
                    ? "bg-sage-500/15 text-sage-500 hover:bg-sage-500/25 dark:bg-sage-400/20 dark:text-sage-400"
                    : "border border-stone-900/15 bg-paper-elevated text-ink hover:border-ember-500/40 dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2]"
                }`}
              >
                {remindersEnabled ? (
                  <>
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    Enabled
                  </>
                ) : (
                  <>
                    <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Enable
                  </>
                )}
              </button>
            </div>
            {remindersEnabled && (
              <button
                type="button"
                onClick={() => void onSendTestReminder()}
                className="mt-2 text-[11px] font-semibold text-ember-600 hover:underline dark:text-ember-400"
              >
                Send due-today reminder now
              </button>
            )}
          </div>

          {/* Export Data */}
          <div className="border-t border-stone-900/[0.08] pt-5 dark:border-white/[0.08]">
            <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Tasks &amp; Collections
            </h3>
            <p className="mt-1 text-xs text-ink-soft dark:text-[#9C958B]">
              Download all your lists, notes, priorities, due dates, and subtasks.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <a
                href="/api/export?format=markdown"
                download
                className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper px-3 py-2 text-xs font-semibold text-ink transition-all hover:border-ember-500/40 hover:text-ember-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:hover:text-ember-300"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Markdown
              </a>
              <a
                href="/api/export?format=csv"
                download
                className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper px-3 py-2 text-xs font-semibold text-ink transition-all hover:border-ember-500/40 hover:text-ember-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:hover:text-ember-300"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                CSV
              </a>
              <a
                href="/api/export?format=json"
                download
                className="flex items-center justify-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper px-3 py-2 text-xs font-semibold text-ink transition-all hover:border-ember-500/40 hover:text-ember-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:hover:text-ember-300"
              >
                <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                JSON
              </a>
            </div>
          </div>

          {/* Optional Walkthrough Replay */}
          {onReplayWalkthrough && (
            <div className="flex items-center justify-between gap-4 border-t border-stone-900/[0.08] pt-5 dark:border-white/[0.08]">
              <div>
                <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Welcome Walkthrough
                </h3>
                <p className="mt-1 text-xs text-ink-soft dark:text-[#9C958B]">
                  Revisit the 30-second tour of smart capture, focus soundscapes,
                  and shortcuts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReplayWalkthrough();
                }}
                className="shrink-0 rounded-xl border border-stone-900/15 bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ember-500/40 hover:text-ember-600 dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:text-ember-300"
              >
                Replay tour
              </button>
            </div>
          )}

          {/* Change or Set Password */}
          <form
            onSubmit={handleChangePassword}
            className="space-y-3 border-t border-stone-900/[0.08] pt-5 dark:border-white/[0.08]"
          >
            <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              {user.hasPassword ? "Change Password" : "Add a Password"}
            </h3>
            {!user.hasPassword && (
              <p className="text-xs text-ink-soft dark:text-[#9C958B]">
                You signed up with a social provider. Set a password if you also
                want to sign in with email and password.
              </p>
            )}
            <div
              className={`grid grid-cols-1 gap-2.5 ${
                user.hasPassword ? "sm:grid-cols-2" : ""
              }`}
            >
              {user.hasPassword && (
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  required
                  className="block w-full rounded-xl border border-stone-900/15 bg-paper/70 px-3 py-2 text-xs text-ink placeholder-ink-muted focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/15 dark:bg-white/[0.04] dark:text-[#FAF7F2]"
                />
              )}
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                minLength={8}
                required
                className="block w-full rounded-xl border border-stone-900/15 bg-paper/70 px-3 py-2 text-xs text-ink placeholder-ink-muted focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/15 dark:bg-white/[0.04] dark:text-[#FAF7F2]"
              />
            </div>
            <button
              type="submit"
              disabled={
                isSavingPassword ||
                newPassword.length < 8 ||
                (user.hasPassword && !currentPassword)
              }
              className="rounded-xl border border-stone-900/15 bg-paper px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ember-500/50 hover:text-ember-600 disabled:opacity-45 dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:text-ember-300"
            >
              {isSavingPassword
                ? "Saving..."
                : user.hasPassword
                  ? "Update password"
                  : "Set password"}
            </button>
          </form>

          {/* Danger Zone: Delete Account */}
          <div className="border-t border-rose-500/20 pt-5">
            <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Danger Zone
            </h3>
            {!showDeleteConfirm ? (
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <p className="text-xs text-ink-soft dark:text-[#9C958B]">
                  Permanently delete your account, collections, and tasks.
                </p>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="shrink-0 rounded-xl border border-rose-500/30 bg-rose-500/[0.08] px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/15 dark:text-rose-300"
                >
                  Delete account
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleDeleteAccount}
                className="mt-3 space-y-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/[0.06] p-3.5"
              >
                <p className="text-xs font-medium text-rose-800 dark:text-rose-200">
                  {user.hasPassword
                    ? "Enter your password to permanently erase your account. This cannot be undone."
                    : `Type ${user.email} to permanently erase your account. This cannot be undone.`}
                </p>
                <div className="flex gap-2">
                  {user.hasPassword ? (
                    <input
                      type="password"
                      required
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder="Confirm password"
                      className="block flex-1 rounded-xl border border-rose-500/30 bg-paper-elevated px-3 py-1.5 text-xs text-ink focus:outline-none dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
                    />
                  ) : (
                    <input
                      type="email"
                      required
                      value={deleteEmailConfirm}
                      onChange={(e) => setDeleteEmailConfirm(e.target.value)}
                      placeholder={user.email}
                      className="block flex-1 rounded-xl border border-rose-500/30 bg-paper-elevated px-3 py-1.5 text-xs text-ink focus:outline-none dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
                    />
                  )}
                  <button
                    type="submit"
                    disabled={
                      isDeletingAccount ||
                      (user.hasPassword
                        ? !deletePassword
                        : !deleteEmailConfirm.trim())
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {isDeletingAccount && (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    )}
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setDeletePassword("");
                      setDeleteEmailConfirm("");
                    }}
                    className="rounded-xl px-2.5 py-1.5 text-xs text-ink-soft hover:bg-stone-900/5 dark:text-[#A39C92]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
