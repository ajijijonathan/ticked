"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, Info, RotateCcw, X } from "lucide-react";

type ToastVariant = "error" | "success" | "info";

export interface ToastAction {
  label: string;
  onClick: () => void | Promise<void>;
}

interface ToastOptions {
  variant?: ToastVariant;
  action?: ToastAction;
  durationMs?: number;
}

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  action?: ToastAction;
}

interface ToastContextValue {
  addToast: (
    message: string,
    variantOrOptions?: ToastVariant | ToastOptions
  ) => void;
  showError: (message: string) => void;
  showSuccess: (message: string, options?: Omit<ToastOptions, "variant">) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (
      message: string,
      variantOrOptions: ToastVariant | ToastOptions = "info"
    ) => {
      const opts: ToastOptions =
        typeof variantOrOptions === "string"
          ? { variant: variantOrOptions }
          : variantOrOptions;
      const variant = opts.variant ?? "info";
      const durationMs = opts.durationMs ?? (opts.action ? 5500 : 4500);

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [
        ...prev.slice(-3),
        { id, message, variant, action: opts.action },
      ]);
      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    []
  );

  const showError = useCallback(
    (message: string) => addToast(message, "error"),
    [addToast]
  );

  const showSuccess = useCallback(
    (message: string, options?: Omit<ToastOptions, "variant">) =>
      addToast(message, { ...options, variant: "success" }),
    [addToast]
  );

  return (
    <ToastContext.Provider value={{ addToast, showError, showSuccess }}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:bottom-6 sm:right-6"
      >
        {toasts.map((toast) => {
          const isError = toast.variant === "error";
          const isSuccess = toast.variant === "success";
          return (
            <div
              key={toast.id}
              role={isError ? "alert" : "status"}
              aria-live={isError ? "assertive" : "polite"}
              className={`pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-medium shadow-atelier-lg backdrop-blur-2xl animate-slide-in-right ${
                isError
                  ? "border-rose-500/25 bg-paper-elevated/95 text-rose-800 dark:border-rose-500/30 dark:bg-obsidian-card/95 dark:text-rose-200"
                  : isSuccess
                    ? "border-sage-500/25 bg-paper-elevated/95 text-ink dark:border-sage-400/25 dark:bg-obsidian-card/95 dark:text-[#FAF7F2]"
                    : "border-stone-900/10 bg-paper-elevated/95 text-ink dark:border-white/10 dark:bg-obsidian-card/95 dark:text-[#FAF7F2]"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  isError
                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    : isSuccess
                      ? "bg-sage-500/15 text-sage-500 dark:text-sage-400"
                      : "bg-ember-500/15 text-ember-600 dark:text-ember-400"
                }`}
                aria-hidden="true"
              >
                {isError ? (
                  <AlertCircle className="h-3.5 w-3.5" />
                ) : isSuccess ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Info className="h-3.5 w-3.5" />
                )}
              </span>
              <p className="flex-1 leading-snug">{toast.message}</p>
              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    const fn = toast.action?.onClick;
                    dismiss(toast.id);
                    if (fn) void fn();
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-ember-500/35 bg-ember-500/[0.12] px-2.5 py-1 text-[11px] font-semibold text-ember-700 transition-colors hover:bg-ember-500 hover:text-white dark:border-ember-400/35 dark:bg-ember-400/15 dark:text-ember-300 dark:hover:bg-ember-500 dark:hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  {toast.action.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-lg p-1 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
