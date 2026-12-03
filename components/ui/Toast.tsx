"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { IconButton } from "./IconButton";
import { cn } from "@/lib/utils";

export type ToastTone = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  pushToast: () => {},
  dismissToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5500);
  }, []);

  return (
    <ToastContext.Provider value={{ pushToast, dismissToast }}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(92vw,24rem)] flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-[12px] border bg-white p-4 wh-shadow",
              toast.tone === "success" && "border-[#BBF7D0]",
              toast.tone === "error" && "border-[#FECACA]",
              toast.tone === "info" && "border-[var(--color-border-soft)]"
            )}
          >
            {toast.tone === "success" && (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-success)]" aria-hidden="true" />
            )}
            {toast.tone === "error" && (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-error)]" aria-hidden="true" />
            )}
            {toast.tone === "info" && (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-electric-blue)]" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--color-navy)]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{toast.description}</p>
              )}
            </div>
            <IconButton
              aria-label="Dismiss notification"
              size="sm"
              onClick={() => dismissToast(toast.id)}
              className="-mr-1 -mt-1 min-h-8 min-w-8 p-1"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
