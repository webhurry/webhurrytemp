"use client";

import React from "react";
import Link from "next/link";
import { Download, FolderOpen, Globe, Smartphone, X } from "lucide-react";
import { usePwa } from "@/lib/pwa";
import { Button } from "@/components/ui/Button";

export function InstallAppPopup() {
  const {
    popupOpen,
    isNativeAndroidApp,
    isAndroid,
    canNativePrompt,
    isIos,
    showGuide,
    dismissPopup,
    triggerInstall,
  } = usePwa();

  if (isNativeAndroidApp || !popupOpen) {
    return null;
  }

  return (
    <aside
      id="pwa-install-popup"
      aria-label="Download Webhurry App"
      className="fixed bottom-3 left-3 right-3 z-30 sm:left-auto sm:bottom-5 sm:right-5 sm:w-[372px] rounded-[16px] border border-[var(--color-border-soft)] bg-white p-4 shadow-2xl wh-transition"
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo/logo-icon-192.png"
          alt=""
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] object-contain p-1"
        />

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[var(--color-navy)] leading-tight">
              Get the Webhurry App
            </h2>
            <button
              type="button"
              onClick={dismissPopup}
              aria-label="Dismiss install app prompt"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-bg-light)] hover:text-[var(--color-navy)] cursor-pointer wh-transition"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
            Install the <strong>197 KB Android APK</strong> (zero sign-up) for single-tap opening of{" "}
            <strong>.pptx, .docx, .xlsx &amp; .pdf</strong> straight from WhatsApp.
          </p>
        </div>
      </div>

      {showGuide && (
        <div className="mt-3 rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3 text-xs text-[var(--color-navy)] space-y-1.5">
          <p className="font-bold flex items-center gap-1.5 text-[var(--color-royal-blue)]">
            <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>How to Install &amp; Set as Default Opener:</span>
          </p>
          {isIos ? (
            <ol className="list-decimal pl-4 space-y-1 text-[11px] text-[var(--color-text-muted)]">
              <li>
                Tap Safari&apos;s <strong>Share</strong> icon (<span aria-hidden="true">↑</span>) at the bottom bar.
              </li>
              <li>
                Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.
              </li>
            </ol>
          ) : (
            <ol className="list-decimal pl-4 space-y-1 text-[11px] text-[var(--color-text-muted)]">
              <li>
                Open the downloaded <strong>Webhurry.apk</strong> (allow &ldquo;Install unknown apps&rdquo; if asked).
              </li>
              <li>
                In WhatsApp, tap any <strong>.pptx, .docx, .xlsx or .pdf</strong> → choose{" "}
                <strong>Webhurry</strong> → <strong>Always</strong>.
              </li>
              <li>
                <strong>Desktop Chrome/Edge:</strong> Use the browser install option below for the web shortcut.
              </li>
            </ol>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!isIos ? (
          <a
            href="/downloads/webhurry-android.apk"
            download="Webhurry.apk"
            className="wh-cta-gradient inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[8px] px-3 py-2 text-xs font-bold text-white shadow-sm whitespace-nowrap wh-transition"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isAndroid ? "Download Android APK" : "Download APK (197 KB)"}</span>
          </a>
        ) : (
          <Button
            variant="primary"
            size="sm"
            onClick={() => void triggerInstall()}
            className="flex-1 min-h-10"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{showGuide ? "Hide Steps" : "How to Install"}</span>
          </Button>
        )}

        <Link
          href="/file-opener"
          onClick={dismissPopup}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3 py-2 text-xs font-bold text-[var(--color-royal-blue)] hover:border-[var(--color-electric-blue)] wh-transition"
        >
          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open File</span>
        </Link>
      </div>

      {!isIos && (
        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--color-text-muted)]">
          <button
            type="button"
            onClick={() => void triggerInstall()}
            className="inline-flex items-center gap-1 font-semibold text-[var(--color-royal-blue)] hover:underline cursor-pointer"
          >
            <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>
              {canNativePrompt
                ? "Install Web App (browser shortcut)"
                : showGuide
                  ? "Hide setup steps"
                  : "Setup steps"}
            </span>
          </button>
          <span className="shrink-0">Direct APK · No Play Store</span>
        </div>
      )}
    </aside>
  );
}
