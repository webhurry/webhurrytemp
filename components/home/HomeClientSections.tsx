"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { History, Pause, Play, Zap } from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import { getToolBySlug, getToolHref } from "@/lib/tool-registry";
import { useI18n } from "@/lib/i18n";

const RECENT_KEY = "webhurry_recent_tools";

function subscribeRecent(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getRecentSnapshot(): string {
  try {
    return window.localStorage.getItem(RECENT_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function RecentToolsBand() {
  const raw = useSyncExternalStore(subscribeRecent, getRecentSnapshot, () => "[]");

  const recentTools = useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((slug): slug is string => typeof slug === "string")
        .slice(0, 4)
        .map((slug) => getToolBySlug(slug))
        .filter((item): item is ToolDefinition => Boolean(item));
    } catch {
      return [];
    }
  }, [raw]);

  if (recentTools.length === 0) return null;

  return (
    <div className="mx-auto mt-3 flex max-w-4xl flex-wrap items-center justify-center gap-2 px-4 text-xs">
      <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-navy)]/75">
        <History className="h-3.5 w-3.5 text-[var(--color-electric-blue)]" aria-hidden="true" />
        <span>Recent:</span>
      </span>
      {recentTools.map((tool) => (
        <Link
          key={tool.slug}
          href={getToolHref(tool)}
          className="rounded-full border border-[var(--color-border-soft)] bg-white px-3 py-1 font-semibold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] hover:text-[var(--color-royal-blue)] wh-transition"
        >
          {tool.name}
        </Link>
      ))}
    </div>
  );
}

const HERO_PHRASES = {
  en: [
    "work with PDFs.",
    "resize exam docs.",
    "compress fast.",
    "run Hindi OCR.",
  ],
  hi: [
    "PDF एडिट करें।",
    "परीक्षा फ़ॉर्म तैयार करें।",
    "तेज़ कंप्रेस करें।",
    "हिंदी OCR चलाएं।",
  ],
};

export function HomeHeroCopy() {
  const { locale } = useI18n();
  const phrases = HERO_PHRASES[locale];
  const [wordIndex, setWordIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % phrases.length);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [paused, phrases.length]);

  const activePhrase = phrases[wordIndex % phrases.length];

  return (
    <>
      <div className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--color-border-soft)] bg-white px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-extrabold text-[var(--color-royal-blue)] shadow-xs">
        <Zap className="h-3.5 w-3.5 shrink-0 text-[#F59E0B] fill-[#F59E0B]" aria-hidden="true" />
        <span className="truncate">
          {locale === "hi"
            ? "भारत का सबसे तेज़ टूल · 100% मुफ़्त · कोई डेटा सेव नहीं"
            : "India's Fastest Tool · 100% Free · No Data Saved"}
        </span>
      </div>

      <h1 className="text-[1.45rem] font-extrabold tracking-tight text-[var(--color-navy)] sm:text-[2.5rem] leading-[1.15]">
        <span>{locale === "hi" ? "दस्तावेज़ों के लिए:" : "Everything you need to"}</span>
        <span className="visually-hidden"> work with your documents.</span>
        <span aria-hidden="true" className="mt-0.5 flex min-h-[1.2em] items-center justify-center">
          <span
            key={`${locale}-${wordIndex}`}
            className="wh-hero-word-animate inline-block bg-gradient-to-r from-[#073BFA] via-[#087BFA] to-[#0284C7] bg-clip-text text-transparent"
          >
            {activePhrase}
          </span>
        </span>
      </h1>

      <div className="mt-1.5 sm:mt-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-[var(--color-navy)]/80">
        <p className="m-0">
          {locale === "hi"
            ? "100% मुफ़्त, सबसे तेज़ और सुरक्षित — कोई फ़ाइल सेव या अपलोड नहीं होती।"
            : "100% free & fastest — your files stay on your device, zero data saved."}
        </p>
        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-label={paused ? "Play title animation" : "Pause title animation"}
          className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--color-border-soft)] bg-white text-[var(--color-navy)]/80 hover:border-[var(--color-electric-blue)] cursor-pointer wh-transition"
        >
          {paused ? (
            <Play className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Pause className="h-3 w-3" aria-hidden="true" />
          )}
        </button>
      </div>
    </>
  );
}
