"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
}

interface PwaContextValue {
  isStandalone: boolean;
  isNativeAndroidApp: boolean;
  isAndroid: boolean;
  canNativePrompt: boolean;
  isIos: boolean;
  popupOpen: boolean;
  showGuide: boolean;
  openInstallPopup: () => void;
  dismissPopup: () => void;
  triggerInstall: () => Promise<void>;
}

const DISMISS_STORAGE_KEY = "webhurry_pwa_prompt_dismissed_at";
const DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const noopSubscribe = () => () => {};

function subscribeDisplayMode(cb: () => void): () => void {
  const mql = window.matchMedia?.("(display-mode: standalone)");
  if (!mql) return () => {};
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

function getIsIosSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) && !(window as { MSStream?: unknown }).MSStream;
}

function getIsAndroidSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent || "";
  return /Android/i.test(ua);
}

function getIsNativeAndroidAppSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean((window as { WebhurryAndroid?: unknown }).WebhurryAndroid);
}

const PwaContext = createContext<PwaContextValue | null>(null);

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedNow, setInstalledNow] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const isStandaloneBrowser = useSyncExternalStore(
    subscribeDisplayMode,
    getStandaloneSnapshot,
    () => false
  );
  const isStandalone = isStandaloneBrowser || installedNow;
  const isIos = useSyncExternalStore(noopSubscribe, getIsIosSnapshot, () => false);
  const isAndroid = useSyncExternalStore(noopSubscribe, getIsAndroidSnapshot, () => false);
  const isNativeAndroidApp = useSyncExternalStore(
    noopSubscribe,
    getIsNativeAndroidAppSnapshot,
    () => false
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register Webhurry Service Worker cleanly for offline + Android Share Target
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-fatal if browser environment disallows SW
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalledNow(true);
      setPopupOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    let showTimer: number | undefined;
    if (!isStandalone) {
      let dismissedRecently = false;
      try {
        const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
        if (raw) {
          const ts = Number(raw);
          if (Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS) {
            dismissedRecently = true;
          }
        }
      } catch {
        dismissedRecently = false;
      }

      if (!dismissedRecently) {
        showTimer = window.setTimeout(() => {
          setPopupOpen(true);
        }, 650);
      }
    }

    return () => {
      if (showTimer !== undefined) window.clearTimeout(showTimer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, [isStandalone]);

  const dismissPopup = useCallback(() => {
    setPopupOpen(false);
    setShowGuide(false);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage failures in private browsing
    }
  }, []);

  const openInstallPopup = useCallback(() => {
    setShowGuide(false);
    setPopupOpen(true);
  }, []);

  const triggerInstall = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setPopupOpen(false);
          setDeferredPrompt(null);
          return;
        }
      } catch {
        // Fall through to manual guide if prompt failed
      }
    }
    setShowGuide((prev) => !prev);
  }, [deferredPrompt]);

  const value = useMemo<PwaContextValue>(
    () => ({
      isStandalone,
      isNativeAndroidApp,
      isAndroid,
      canNativePrompt: deferredPrompt !== null,
      isIos,
      popupOpen,
      showGuide,
      openInstallPopup,
      dismissPopup,
      triggerInstall,
    }),
    [
      isStandalone,
      isNativeAndroidApp,
      isAndroid,
      deferredPrompt,
      isIos,
      popupOpen,
      showGuide,
      openInstallPopup,
      dismissPopup,
      triggerInstall,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error("usePwa must be used within a PwaProvider");
  }
  return ctx;
}
