"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Loader2,
  LogOut,
  Mail,
  Shield,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { ListShareDTO, ListWithItemsDTO, ShareRole } from "@/lib/types";
import { useToast } from "./ToastProvider";

interface ShareListModalProps {
  list: ListWithItemsDTO | null;
  currentUserId: string;
  emailVerified: boolean;
  verificationFallbackUrl?: string | null;
  isResendingVerification?: boolean;
  onResendVerification?: () => Promise<void>;
  onClose: () => void;
  onSharesUpdated: (listId: string, shares: ListShareDTO[]) => void;
  onLeftSharedList: (listId: string) => void;
}

function toLocalHref(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

export function ShareListModal({
  list,
  currentUserId,
  emailVerified,
  verificationFallbackUrl,
  isResendingVerification = false,
  onResendVerification,
  onClose,
  onSharesUpdated,
  onLeftSharedList,
}: ShareListModalProps) {
  const { showError, showSuccess } = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [isInviting, setIsInviting] = useState(false);
  const [busyShareId, setBusyShareId] = useState<string | null>(null);

  useEffect(() => {
    if (!list) return;
    setEmail("");
    setRole("editor");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [list, onClose]);

  if (!list) return null;

  const myShare = list.shares.find((s) => s.userId === currentUserId);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setIsInviting(true);
    try {
      const res = await fetch(`/api/lists/${list.id}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Could not share collection.");
        setIsInviting(false);
        return;
      }
      const added: ListShareDTO = data.share;
      const nextShares = list.shares.some((s) => s.id === added.id)
        ? list.shares.map((s) => (s.id === added.id ? added : s))
        : [...list.shares, added];
      onSharesUpdated(list.id, nextShares);
      setEmail("");
      showSuccess(`Shared "${list.title}" with ${added.userEmail}.`);
    } catch {
      showError("Network error while sharing collection.");
    } finally {
      setIsInviting(false);
    }
  };

  const handleRoleChange = async (share: ListShareDTO, nextRole: ShareRole) => {
    setBusyShareId(share.id);
    try {
      const res = await fetch(`/api/lists/${list.id}/shares/${share.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to update role.");
        return;
      }
      const updated: ListShareDTO = data.share;
      onSharesUpdated(
        list.id,
        list.shares.map((s) => (s.id === share.id ? updated : s))
      );
      showSuccess(`Updated ${share.userEmail} to ${nextRole}.`);
    } catch {
      showError("Network error while updating role.");
    } finally {
      setBusyShareId(null);
    }
  };

  const handleRemove = async (share: ListShareDTO) => {
    setBusyShareId(share.id);
    try {
      const res = await fetch(`/api/lists/${list.id}/shares/${share.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to remove collaborator.");
        return;
      }
      if (share.userId === currentUserId) {
        onLeftSharedList(list.id);
        showSuccess(`Left "${list.title}".`);
        onClose();
      } else {
        onSharesUpdated(
          list.id,
          list.shares.filter((s) => s.id !== share.id)
        );
        showSuccess(`Removed ${share.userEmail}.`);
      }
    } catch {
      showError("Network error while updating access.");
    } finally {
      setBusyShareId(null);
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
        aria-labelledby="share-modal-title"
        className="w-full max-w-md rounded-[26px] border border-stone-900/10 bg-paper-elevated p-6 shadow-atelier-lg animate-fade-in dark:border-white/10 dark:bg-obsidian-card dark:shadow-obsidian-card"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ember-500/[0.12] text-ember-600 dark:bg-ember-400/15 dark:text-ember-300"
              aria-hidden="true"
            >
              <Users className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="share-modal-title"
                className="text-base font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]"
              >
                Share &ldquo;{list.title}&rdquo;
              </h2>
              <p className="text-xs text-ink-soft dark:text-[#9C958B]">
                {list.isOwner
                  ? "Invite another Ticked member while keeping other lists private."
                  : `Owned by ${list.ownerName ?? list.ownerEmail}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="rounded-lg p-1 text-ink-muted hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {list.isOwner ? (
          <>
            {!emailVerified ? (
              <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 dark:border-amber-400/25 dark:bg-amber-400/10">
                <div className="flex items-start gap-3">
                  <ShieldAlert
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                      Verify your email to share collections
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-soft dark:text-[#C4BDB3]">
                      You can organize all your personal lists right away. Confirm
                      your email address before inviting collaborators.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {verificationFallbackUrl && (
                        <Link
                          href={toLocalHref(verificationFallbackUrl)}
                          onClick={onClose}
                          className="inline-flex items-center gap-1 rounded-xl bg-ember-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ember-600"
                        >
                          Verify now
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                      {onResendVerification && (
                        <button
                          type="button"
                          disabled={isResendingVerification}
                          onClick={() => void onResendVerification()}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-900/15 bg-paper-elevated px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ember-500/50 hover:text-ember-600 disabled:opacity-55 dark:border-white/15 dark:bg-white/[0.06] dark:text-[#FAF7F2] dark:hover:text-ember-300"
                        >
                          {isResendingVerification ? (
                            <>
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                              Sending...
                            </>
                          ) : (
                            "Resend verification link"
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInvite} className="mt-5 space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="collaborator@domain.com"
                      className="block w-full rounded-xl border border-stone-900/15 bg-paper/70 py-2 pl-9 pr-3 text-xs text-ink placeholder-ink-muted focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/15 dark:bg-white/[0.04] dark:text-[#FAF7F2]"
                    />
                  </div>
                  <select
                    aria-label="Collaborator role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as ShareRole)}
                    className="rounded-xl border border-stone-900/15 bg-paper/70 px-2.5 py-2 text-xs font-medium text-ink focus:border-ember-500/70 focus:outline-none dark:border-white/15 dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
                  >
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={isInviting || !email.trim()}
                  className="btn-ink w-full gap-1.5 py-2 text-xs"
                >
                  {isInviting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {isInviting ? "Inviting..." : "Invite collaborator"}
                </button>
              </form>
            )}

            <div className="mt-5 border-t border-stone-900/[0.08] pt-4 dark:border-white/[0.08]">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                Collaborators ({list.shares.length})
              </p>

              {list.shares.length === 0 ? (
                <p className="mt-2.5 flex items-center gap-2 rounded-xl bg-stone-900/[0.03] px-3 py-2.5 text-xs text-ink-muted dark:bg-white/[0.03] dark:text-[#8E877E]">
                  <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Private — only visible to you.
                </p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {list.shares.map((share) => (
                    <li
                      key={share.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-stone-900/[0.07] bg-paper/60 px-3 py-2 dark:border-white/[0.07] dark:bg-white/[0.03]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                          {share.userName ?? share.userEmail}
                        </p>
                        {share.userName && (
                          <p className="truncate font-mono text-[10.5px] text-ink-muted dark:text-[#8E877E]">
                            {share.userEmail}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <select
                          aria-label={`Role for ${share.userEmail}`}
                          value={share.role}
                          disabled={busyShareId === share.id}
                          onChange={(e) =>
                            void handleRoleChange(
                              share,
                              e.target.value as ShareRole
                            )
                          }
                          className="rounded-lg border border-stone-900/10 bg-paper-elevated px-2 py-1 text-[11px] font-medium text-ink dark:border-white/10 dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
                        >
                          <option value="editor">Editor</option>
                          <option value="viewer">Viewer</option>
                        </select>
                        <button
                          type="button"
                          disabled={busyShareId === share.id}
                          onClick={() => void handleRemove(share)}
                          aria-label={`Revoke access for ${share.userEmail}`}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-stone-900/[0.08] bg-paper/70 p-4 text-xs text-ink-soft dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-[#C4BDB3]">
              <p>
                You have{" "}
                <strong className="font-semibold capitalize text-ink dark:text-[#FAF7F2]">
                  {list.accessRole}
                </strong>{" "}
                access to this collection.
              </p>
              <p className="mt-1 opacity-85">
                {list.accessRole === "editor"
                  ? "You can add, edit, complete, and reorder tasks here."
                  : "You can view tasks and subtasks in read-only mode."}
              </p>
            </div>
            {myShare && (
              <button
                type="button"
                disabled={busyShareId === myShare.id}
                onClick={() => void handleRemove(myShare)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/15 disabled:opacity-50 dark:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Leave shared collection
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
