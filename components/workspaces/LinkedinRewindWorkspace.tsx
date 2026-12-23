"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ClipboardPaste,
  Copy,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-types";
import {
  DEFAULT_OWNER_SHOWCASE,
  REWIND_TEMPLATES,
  REWIND_THEMES,
  computeCreatorBadge,
  drawLinkedinRewindFrame,
  extractProfileDetailsFromUrl,
  generateLinkedinRewindGif,
  generateLinkedinRewindPng,
  parseLinkedInAnalyticsFile,
  type LinkedInParsedAnalytics,
  type RewindMetricKey,
  type RewindMotionId,
  type RewindTemplateId,
  type RewindThemeId,
} from "@/lib/processors/linkedin-rewind";
import { downloadBlob } from "@/lib/utils";
import { trackToolEvent } from "@/lib/analytics";
import { UploadDropzone } from "@/components/tools/UploadDropzone";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";

const METRIC_KEYS: RewindMetricKey[] = [
  "impressions",
  "newFollowers",
  "engagements",
  "topPostViews",
  "postsPublished",
  "membersReached",
  "engagementRate",
  "peakPeriod",
];

export function LinkedinRewindWorkspace({ tool }: { tool: ToolDefinition }) {
  const { pushToast } = useToast();

  // Analytics source state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [dateScope, setDateScope] = useState<"2026" | "all">("2026");
  const [manualMode, setManualMode] = useState(false);
  const [parsedAnalytics, setParsedAnalytics] = useState<LinkedInParsedAnalytics | null>(null);
  const [autoWipeOnDownload, setAutoWipeOnDownload] = useState(true);
  const [wipedBanner, setWipedBanner] = useState<string | null>(null);

  // Identity & Avatar state (form starts blank; preview renders Founder Showcase until user customizes)
  const [isOwnerPreview, setIsOwnerPreview] = useState(true);
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [fetchingAvatar, setFetchingAvatar] = useState(false);
  const [avatarStatus, setAvatarStatus] = useState<string | null>(null);
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
  const [avatarImgEl, setAvatarImgEl] = useState<HTMLImageElement | null>(null);
  const [founderAvatarEl, setFounderAvatarEl] = useState<HTMLImageElement | null>(null);

  // Card customization state
  const [templateId, setTemplateId] = useState<RewindTemplateId>("cosmic-bento");
  const [themeId, setThemeId] = useState<RewindThemeId>("webhurry-cobalt");
  const [motionId, setMotionId] = useState<RewindMotionId>("orbital-aura");
  const [showCreditLink, setShowCreditLink] = useState(true);
  const [slotKeys, setSlotKeys] = useState<[RewindMetricKey, RewindMetricKey, RewindMetricKey, RewindMetricKey]>([
    "impressions",
    "newFollowers",
    "engagements",
    "topPostViews",
  ]);
  const [manualOverrides, setManualOverrides] = useState<Partial<Record<RewindMetricKey, string>>>({});

  // Export & UI feedback state
  const [busyMode, setBusyMode] = useState<"gif" | "png" | null>(null);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [showCaptionFallback, setShowCaptionFallback] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const customizeSectionRef = useRef<HTMLDivElement | null>(null);

  // Preload Kishan Nishad's founder showcase portrait once on mount
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setFounderAvatarEl(img);
    };
    img.src = "/founder-kishan.jpg";
    return () => {
      cancelled = true;
    };
  }, []);

  // Load HTMLImageElement whenever user uploads/fetches avatarSrc
  useEffect(() => {
    if (!avatarSrc) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) setAvatarImgEl(img);
    };
    img.onerror = () => {
      if (!cancelled) setAvatarImgEl(null);
    };
    img.src = avatarSrc;
    return () => {
      cancelled = true;
    };
  }, [avatarSrc]);

  const activeMetrics = useMemo(() => {
    if (parsedAnalytics) return parsedAnalytics.metrics;
    if (isOwnerPreview) return DEFAULT_OWNER_SHOWCASE.metrics;
    return {
      impressions: { key: "impressions" as const, label: "Impressions", value: "0", numericValue: 0 },
      newFollowers: { key: "newFollowers" as const, label: "New Followers", value: "0", numericValue: 0 },
      engagements: { key: "engagements" as const, label: "Engagements", value: "0", numericValue: 0 },
      topPostViews: { key: "topPostViews" as const, label: "Top Post Views", value: "0", numericValue: 0 },
      postsPublished: { key: "postsPublished" as const, label: "Posts Published", value: "0", numericValue: 0 },
      membersReached: { key: "membersReached" as const, label: "Members Reached", value: "0", numericValue: 0 },
      engagementRate: { key: "engagementRate" as const, label: "Engagement Rate", value: "0%", numericValue: 0 },
      peakPeriod: { key: "peakPeriod" as const, label: "Peak Month", value: "Dec", numericValue: 12 },
    };
  }, [parsedAnalytics, isOwnerPreview]);

  const effectiveHandle = useMemo(() => {
    if (isOwnerPreview) return "linkedin.com/in/kishannishad";
    const parsed = extractProfileDetailsFromUrl(linkedinUrl);
    return parsed.slug ? `linkedin.com/in/${parsed.slug}` : "LinkedIn Creator Rewind";
  }, [isOwnerPreview, linkedinUrl]);

  const renderConfig = useMemo(() => {
    const slots = slotKeys.map((key) => {
      const m = activeMetrics[key];
      return {
        label: m.label,
        value: manualOverrides[key]?.trim() ? manualOverrides[key]! : m.value,
      };
    });

    const impMetric = activeMetrics.impressions;
    const engMetric = activeMetrics.engagements;

    return {
      fullName: isOwnerPreview
        ? DEFAULT_OWNER_SHOWCASE.fullName
        : fullName.trim() || "Your Name",
      headline: isOwnerPreview ? DEFAULT_OWNER_SHOWCASE.headline : headline.trim(),
      handleText: effectiveHandle,
      yearTag:
        parsedAnalytics?.yearTag ??
        (dateScope === "2026" ? DEFAULT_OWNER_SHOWCASE.yearTag : "ALL-TIME REWIND"),
      dateRangeLabel: parsedAnalytics?.dateRangeLabel ?? DEFAULT_OWNER_SHOWCASE.dateRangeLabel,
      creatorBadge: computeCreatorBadge(impMetric.numericValue, engMetric.numericValue),
      templateId,
      themeId,
      motionId,
      showCreditLink,
      avatarImage: isOwnerPreview ? founderAvatarEl : avatarImgEl,
      slots,
    };
  }, [
    slotKeys,
    activeMetrics,
    manualOverrides,
    isOwnerPreview,
    fullName,
    headline,
    effectiveHandle,
    parsedAnalytics,
    dateScope,
    templateId,
    themeId,
    motionId,
    showCreditLink,
    founderAvatarEl,
    avatarImgEl,
  ]);

  // Live animated preview loop on preview canvas (480x600 smooth preview)
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const startMs = performance.now();

    const tick = (now: number) => {
      const phase = ((now - startMs) % 2400) / 2400;
      drawLinkedinRewindFrame(ctx, canvas.width, canvas.height, renderConfig, phase);
      rafId = window.requestAnimationFrame(tick);
    };

    drawLinkedinRewindFrame(ctx, canvas.width, canvas.height, renderConfig, 0);
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [renderConfig]);

  // Re-parse uploaded file cleanly if user toggles Only 2026 vs Everything
  const parseAndApplyFile = useCallback(
    async (file: File, scope: "2026" | "all") => {
      setError(null);
      setWipedBanner(null);
      try {
        const res = await parseLinkedInAnalyticsFile(file, scope);
        setParsedAnalytics(res);
        setIsOwnerPreview(false);
        setManualMode(false);
        setManualOverrides({});
        pushToast({
          tone: "success",
          title: "LinkedIn analytics loaded locally",
          description: `Parsed ${res.rowCountAnalyzed} rows across ${res.sheetNames.length} sheet(s) — never uploaded.`,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not read LinkedIn analytics spreadsheet.");
      }
    },
    [pushToast]
  );

  const handleFilesAccepted = (accepted: File[]) => {
    const f = accepted[0];
    if (!f) return;
    setUploadedFile(f);
    setUploadedFileName(f.name);
    void parseAndApplyFile(f, dateScope);
  };

  const handleScopeChange = (nextScope: "2026" | "all") => {
    setDateScope(nextScope);
    if (uploadedFile) {
      void parseAndApplyFile(uploadedFile, nextScope);
    }
  };

  const applyPhotoFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) {
        setAvatarStatus("Please choose an image file (.jpg, .png, or .webp) for your profile photo.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setAvatarSrc(String(reader.result));
        setAvatarStatus("✓ Profile photo loaded locally in browser memory.");
        setIsOwnerPreview(false);
      };
      reader.onerror = () => {
        setAvatarStatus("Could not read that image file. Try another PNG or JPG photo.");
      };
      reader.readAsDataURL(file);
    },
    []
  );

  // Support global Ctrl+V / Cmd+V image paste anywhere on the workspace
  useEffect(() => {
    const onGlobalPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) &&
        (target as HTMLInputElement).type !== "file"
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            applyPhotoFile(f);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onGlobalPaste);
    return () => window.removeEventListener("paste", onGlobalPaste);
  }, [applyPhotoFile]);

  const handleFetchProfilePhoto = async () => {
    const parsed = extractProfileDetailsFromUrl(linkedinUrl);
    if (!parsed.validUrl) {
      setAvatarStatus("Enter a valid LinkedIn URL like https://www.linkedin.com/in/your-name");
      return;
    }

    setFetchingAvatar(true);
    setAvatarStatus("Checking public LinkedIn profile metadata...");
    if (parsed.suggestedName) {
      setFullName(parsed.suggestedName);
      setIsOwnerPreview(false);
    }

    try {
      const res = await fetch(`/api/linkedin-avatar?url=${encodeURIComponent(parsed.validUrl)}`);
      const data = (await res.json()) as {
        ok?: boolean;
        suggestedName?: string;
        imageDataUrl?: string;
        reason?: string;
      };
      if (data.suggestedName) setFullName(data.suggestedName);

      if (data.ok && data.imageDataUrl) {
        setAvatarSrc(data.imageDataUrl);
        setAvatarStatus("✓ Auto-fetched LinkedIn profile photo & name cleanly!");
      } else {
        setAvatarStatus(
          data.reason ??
            "LinkedIn blocked automated photo lookup — upload or Ctrl+V paste your headshot below."
        );
      }
    } catch {
      setAvatarStatus("Could not auto-fetch photo — upload or paste (Ctrl+V / Cmd+V) your headshot below.");
    } finally {
      setFetchingAvatar(false);
    }
  };

  const handlePasteAvatar = async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
        setAvatarStatus("Press Ctrl+V (or Cmd+V) or click Add Photo to select your image.");
        return;
      }
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith("image/"));
        if (imgType) {
          const blob = await item.getType(imgType);
          applyPhotoFile(new File([blob], "avatar-paste.png", { type: imgType }));
          return;
        }
      }
      setAvatarStatus("No image found on clipboard — copy your photo first or choose a file.");
    } catch {
      setAvatarStatus("Clipboard blocked by browser — click Add Photo to select an image file.");
    }
  };

  const performAutoWipeIfEnabled = (formatLabel: string) => {
    if (!autoWipeOnDownload) return;
    if (uploadedFile) {
      setUploadedFile(null);
      setWipedBanner(
        `✓ ${formatLabel} downloaded and your uploaded file (${uploadedFileName ?? "analytics"}) was cleared from browser memory — zero data saved.`
      );
    } else {
      setWipedBanner(`✓ ${formatLabel} exported locally — zero data sent to or stored on any server.`);
    }
  };

  const clearAllSessionData = () => {
    setUploadedFile(null);
    setUploadedFileName(null);
    setParsedAnalytics(null);
    setManualOverrides({});
    setManualMode(false);
    setAvatarSrc(null);
    setAvatarImgEl(null);
    setAvatarStatus(null);
    setFullName("");
    setHeadline("");
    setLinkedinUrl("");
    setIsOwnerPreview(true);
    setError(null);
    setWipedBanner("✓ All uploaded files & personal stats cleared from browser memory.");
  };

  const handleDownloadGif = async () => {
    setBusyMode("gif");
    setProgress(5);
    setError(null);
    try {
      const gifBlob = await generateLinkedinRewindGif(renderConfig, setProgress);
      downloadBlob(gifBlob, "webhurry-linkedin-rewind-2026.gif");
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      performAutoWipeIfEnabled("Animated GIF");
      pushToast({
        tone: "success",
        title: "Animated GIF ready!",
        description: "Upload directly in a LinkedIn post — it auto-plays cleanly in the feed.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to encode animated GIF.");
      trackToolEvent("tool_failed", { tool_slug: tool.slug, category: tool.category });
    } finally {
      setBusyMode(null);
      setProgress(undefined);
    }
  };

  const handleDownloadPng = async () => {
    setBusyMode("png");
    setError(null);
    try {
      const pngBlob = await generateLinkedinRewindPng(renderConfig);
      downloadBlob(pngBlob, "webhurry-linkedin-rewind-2026.png");
      trackToolEvent("tool_completed", { tool_slug: tool.slug, category: tool.category });
      performAutoWipeIfEnabled("HD PNG");
      pushToast({
        tone: "success",
        title: "1080×1350 HD card downloaded!",
        description: "Ready to share cleanly on LinkedIn.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export PNG card.");
      trackToolEvent("tool_failed", { tool_slug: tool.slug, category: tool.category });
    } finally {
      setBusyMode(null);
    }
  };

  const buildShareCaption = (): string => {
    const lines = renderConfig.slots.map((s) => `• ${s.value} ${s.label}`).join("\n");
    return `My 2026 LinkedIn Rewind ✨\n\nHere is what showing up consistently looked like (${renderConfig.dateRangeLabel}):\n${lines}\n\nThank you to everyone who read, commented, and shared along the way!\n\nMake your own moving LinkedIn Rewind free (100% private, zero login, runs in-browser):\nhttps://www.webhurry.com/linkedin-rewind\n\n#LinkedInRewind #2026Recap #BuildInPublic #Webhurry`;
  };

  return (
    <div className="space-y-6">
      {/* Top Privacy Guarantee Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-4 py-3 text-xs sm:text-sm text-[var(--color-navy)]">
        <div className="flex items-start sm:items-center gap-2.5">
          <Lock className="h-4 w-4 shrink-0 text-[var(--color-success)] mt-0.5 sm:mt-0" aria-hidden="true" />
          <span>
            <strong>Zero Backend Storage:</strong> We never save anything. Your LinkedIn Excel/CSV and numbers stay 100% private in your browser and can be wiped automatically right after download.
          </span>
        </div>
        {(uploadedFileName || avatarSrc || !isOwnerPreview) && (
          <Button variant="ghost" size="sm" onClick={clearAllSessionData}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete Data Now</span>
          </Button>
        )}
      </div>

      {wipedBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[10px] border border-[var(--color-success)]/40 bg-[var(--color-bg-light)] px-4 py-2.5 text-xs font-semibold text-[var(--color-success)]"
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{wipedBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN (Desktop) / AFTER PREVIEW (Mobile): 4 Clean Interactive Steps */}
        <div ref={customizeSectionRef} className="order-last lg:order-first lg:col-span-7 space-y-5">
          {/* Step 01: Export Analytics */}
          <section className="rounded-[14px] border border-[var(--color-border-soft)] bg-white p-4 sm:p-5 space-y-3 wh-shadow">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[var(--color-navy)]">
                <span className="mr-2 text-xs font-mono text-[var(--color-royal-blue)]">01</span>
                Export your LinkedIn year
              </h2>
              <a
                href="https://www.linkedin.com/analytics/creator/content/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3 py-1.5 text-xs font-bold text-[var(--color-royal-blue)] hover:border-[var(--color-electric-blue)] whitespace-nowrap"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                  <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                </svg>
                <span>Open LinkedIn Analytics</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <ol className="space-y-1 text-xs sm:text-sm text-[var(--color-text-muted)] list-decimal pl-5">
              <li>Open LinkedIn Content Analytics on desktop.</li>
              <li>Set the date range to <strong>Past 365 days</strong>.</li>
              <li>Click <strong>Export</strong> to download the <code className="rounded bg-[var(--color-bg-light)] px-1">AggregateAnalytics_*.xlsx</code> file.</li>
            </ol>
          </section>

          {/* Step 02: Upload File OR Type Numbers By Hand */}
          <section className="rounded-[14px] border border-[var(--color-border-soft)] bg-white p-4 sm:p-5 space-y-3 wh-shadow">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[var(--color-navy)]">
                <span className="mr-2 text-xs font-mono text-[var(--color-royal-blue)]">02</span>
                Upload Excel or enter stats by hand
              </h2>
              <Button
                variant={manualMode ? "primary" : "secondary"}
                size="sm"
                onClick={() => {
                  setManualMode((m) => !m);
                  setIsOwnerPreview(false);
                }}
              >
                {manualMode ? "Switch to File Upload" : "No file? Type numbers by hand"}
              </Button>
            </div>

            {!manualMode ? (
              <div className="space-y-2">
                {uploadedFileName ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3.5 py-2.5">
                    <div>
                      <p className="text-sm font-bold text-[var(--color-navy)]">✓ {uploadedFileName}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Parsed locally · zero uploads · {parsedAnalytics?.rowCountAnalyzed ?? 0} data rows read
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setUploadedFileName(null);
                        setUploadedFile(null);
                      }}
                    >
                      Upload different file
                    </Button>
                  </div>
                ) : (
                  <UploadDropzone
                    acceptedExtensions={[".xlsx", ".xls", ".csv"]}
                    acceptedMimeTypes={[
                      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                      "application/vnd.ms-excel",
                      "text/csv",
                    ]}
                    maxRecommendedMb={40}
                    multiple={false}
                    label="Choose LinkedIn Excel (.xlsx / .csv)"
                    helperText="Or drag and drop your LinkedIn export here — processed locally, never stored on our backend."
                    onFilesAccepted={handleFilesAccepted}
                  />
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--color-text-muted)]">
                Edit your name, profile photo, and all 4 numbers directly in Step 03 below.
              </p>
            )}
          </section>

          {/* Step 03: Designer Templates + Theme + Profile + 4 Bento Metrics */}
          <section className="rounded-[14px] border border-[var(--color-border-soft)] bg-white p-4 sm:p-5 space-y-4 wh-shadow">
            <h2 className="text-base font-extrabold text-[var(--color-navy)]">
              <span className="mr-2 text-xs font-mono text-[var(--color-royal-blue)]">03</span>
              Personalize your card
            </h2>

            {/* Designer Template Gallery (Canva-inspired Editorial + Bento Layouts) */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-navy)]">
                <LayoutGrid className="h-3.5 w-3.5 text-[var(--color-royal-blue)]" aria-hidden="true" />
                <span>Card Template Style</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {REWIND_TEMPLATES.map((tpl) => {
                  const active = templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateId(tpl.id)}
                      className={`group flex min-h-14 flex-col justify-between rounded-[10px] border p-2 text-left wh-transition cursor-pointer ${
                        active
                          ? "border-[var(--color-royal-blue)] bg-[var(--color-bg-light)] ring-2 ring-[var(--color-electric-blue)]/30"
                          : "border-[var(--color-border-soft)] bg-white hover:border-[var(--color-electric-blue)]"
                      }`}
                    >
                      <div
                        className="relative mb-1.5 h-8 w-full overflow-hidden rounded-[6px] border border-black/10"
                        style={{ backgroundColor: tpl.surfaceBg }}
                        aria-hidden="true"
                      >
                        <span
                          className="absolute right-1.5 top-1.5 h-3 w-3 rounded-full"
                          style={{ backgroundColor: tpl.accentColor }}
                        />
                        <span
                          className="absolute bottom-1.5 left-2 text-[9px] font-black tracking-tight"
                          style={{ color: tpl.inkColor }}
                        >
                          2026
                        </span>
                      </div>
                      <div>
                        <div className="text-[11px] font-extrabold text-[var(--color-navy)] leading-tight">
                          {tpl.name}
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)] leading-tight mt-0.5">
                          {tpl.tagline}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Swatches */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-navy)]">
                <Palette className="h-3.5 w-3.5 text-[var(--color-royal-blue)]" aria-hidden="true" />
                <span>Cosmic Bento Color Palette</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.values(REWIND_THEMES).map((th) => {
                  const active = themeId === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => {
                        setTemplateId("cosmic-bento");
                        setThemeId(th.id);
                      }}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold wh-transition cursor-pointer ${
                        active
                          ? "border-[var(--color-royal-blue)] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)] ring-2 ring-[var(--color-electric-blue)]/30"
                          : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${th.primary}, ${th.secondary})`,
                        }}
                      />
                      <span>{th.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Animation Style */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-navy)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--color-royal-blue)]" aria-hidden="true" />
                <span>Original GIF Motion Effect</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: "orbital-aura" as const, label: "Orbital Aura", hint: "Glowing rings + ambient orbs" },
                  { id: "constellation-pulse" as const, label: "Pulse Matrix", hint: "Travelling creator grid" },
                  { id: "prism-sweep" as const, label: "Prism Sweep", hint: "Smooth glass light beam" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMotionId(m.id)}
                    className={`rounded-[10px] border p-2.5 text-left wh-transition cursor-pointer ${
                      motionId === m.id
                        ? "border-[var(--color-royal-blue)] bg-[var(--color-bg-light)] text-[var(--color-navy)]"
                        : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
                    }`}
                  >
                    <div className="text-xs font-extrabold">{m.label}</div>
                    <div className="text-[11px] text-[var(--color-text-muted)]">{m.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* LinkedIn URL Photo Fetcher */}
            <div className="space-y-2 rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3.5">
              <label htmlFor="li-profile-url" className="block text-xs font-bold text-[var(--color-navy)]">
                LinkedIn Profile Link (Auto-fills Name &amp; Attempts Photo Fetch)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="li-profile-url"
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => {
                    setLinkedinUrl(e.target.value);
                    const info = extractProfileDetailsFromUrl(e.target.value);
                    if (info.suggestedName) {
                      setFullName(info.suggestedName);
                      setIsOwnerPreview(false);
                    }
                  }}
                  placeholder="https://www.linkedin.com/in/your-handle"
                  className="min-h-10 flex-1 min-w-[200px] rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 text-sm text-[var(--color-navy)]"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={fetchingAvatar}
                  loadingLabel="Fetching..."
                  onClick={() => void handleFetchProfilePhoto()}
                >
                  Fetch Profile
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  aria-label="Upload LinkedIn profile photo"
                  className="visually-hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) applyPhotoFile(f);
                    e.target.value = "";
                  }}
                />
                <Button variant="secondary" size="sm" onClick={() => photoInputRef.current?.click()}>
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{avatarSrc ? "Replace Photo" : "Upload Profile Photo"}</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => void handlePasteAvatar()}>
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Paste Photo</span>
                </Button>
                {avatarSrc && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setAvatarSrc(null);
                      setAvatarImgEl(null);
                    }}
                  >
                    Use Monogram
                  </Button>
                )}
              </div>

              {avatarStatus && (
                <p className="text-xs text-[var(--color-text-muted)]">{avatarStatus}</p>
              )}
            </div>

            {/* Name + Tagline + Date Scope */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="li-name" className="block text-xs font-semibold text-[var(--color-navy)]">
                  Your Name
                </label>
                <input
                  id="li-name"
                  type="text"
                  placeholder="Your Name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setIsOwnerPreview(false);
                  }}
                  className="mt-1 min-h-10 w-full rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 text-sm text-[var(--color-navy)]"
                />
              </div>
              <div>
                <label htmlFor="li-headline" className="block text-xs font-semibold text-[var(--color-navy)]">
                  Role / Sub-headline
                </label>
                <input
                  id="li-headline"
                  type="text"
                  placeholder="e.g. Software Engineer · Bengaluru (optional)"
                  value={headline}
                  onChange={(e) => {
                    setHeadline(e.target.value);
                    setIsOwnerPreview(false);
                  }}
                  className="mt-1 min-h-10 w-full rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 text-sm text-[var(--color-navy)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--color-navy)]">Date Range:</span>
              <Button
                variant={dateScope === "2026" ? "primary" : "secondary"}
                size="sm"
                onClick={() => handleScopeChange("2026")}
              >
                Only 2026
              </Button>
              <Button
                variant={dateScope === "all" ? "primary" : "secondary"}
                size="sm"
                onClick={() => handleScopeChange("all")}
              >
                Everything in file
              </Button>
            </div>

            {/* Your 4 Numbers (Dropdown + Direct Number Edit) */}
            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-[var(--color-navy)]">
                Your 4 Featured Bento Stats (pick metrics &amp; tweak values if needed)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {slotKeys.map((selectedKey, slotIdx) => {
                  const currentMetric = activeMetrics[selectedKey];
                  const val = parsedAnalytics
                    ? (manualOverrides[selectedKey] ?? currentMetric.value)
                    : (manualOverrides[selectedKey] ?? "");
                  return (
                    <div
                      key={slotIdx}
                      className="rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-2.5 space-y-1.5"
                    >
                      <label
                        htmlFor={`li-slot-${slotIdx}`}
                        className="block text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]"
                      >
                        Number {slotIdx + 1}
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          id={`li-slot-${slotIdx}`}
                          value={selectedKey}
                          onChange={(e) => {
                            const next = [...slotKeys] as [
                              RewindMetricKey,
                              RewindMetricKey,
                              RewindMetricKey,
                              RewindMetricKey,
                            ];
                            next[slotIdx] = e.target.value as RewindMetricKey;
                            setSlotKeys(next);
                          }}
                          className="wh-select min-h-10 flex-1 px-2 text-xs"
                        >
                          {METRIC_KEYS.map((k) => (
                            <option key={k} value={k}>
                              {parsedAnalytics
                                ? `${activeMetrics[k].label} (${activeMetrics[k].value})`
                                : activeMetrics[k].label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          aria-label={`Custom value for Number ${slotIdx + 1}`}
                          placeholder={parsedAnalytics ? currentMetric.value : "0"}
                          value={val}
                          onChange={(e) => {
                            setIsOwnerPreview(false);
                            setManualOverrides((prev) => ({
                              ...prev,
                              [selectedKey]: e.target.value,
                            }));
                          }}
                          className="min-h-10 w-20 rounded-[6px] border border-[var(--color-border-soft)] bg-white px-2 text-xs font-bold text-[var(--color-navy)]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--color-border-soft)] pt-3">
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-navy)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCreditLink}
                  onChange={(e) => setShowCreditLink(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-electric-blue)]"
                />
                <span>Show <code className="font-mono">webhurry.com/linkedin-rewind</code> footer so others can make theirs</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-navy)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoWipeOnDownload}
                  onChange={(e) => setAutoWipeOnDownload(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-electric-blue)]"
                />
                <span>Auto-delete uploaded Excel file from memory immediately after download</span>
              </label>
            </div>
          </section>

          {/* Step 04: Download Animated GIF, Static PNG & Viral Caption */}
          <section className="rounded-[14px] border border-[var(--color-border-soft)] bg-white p-4 sm:p-5 space-y-3 wh-shadow">
            <h2 className="text-base font-extrabold text-[var(--color-navy)]">
              <span className="mr-2 text-xs font-mono text-[var(--color-royal-blue)]">04</span>
              Download GIF &amp; post on LinkedIn
            </h2>

            {busyMode === "gif" && (
              <ProgressBar
                value={progress}
                label="Encoding smooth seamless 28-frame animated GIF on-device..."
              />
            )}
            {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button
                variant="primary"
                size="lg"
                disabled={busyMode !== null}
                isLoading={busyMode === "gif"}
                loadingLabel="Rendering GIF..."
                onClick={() => void handleDownloadGif()}
                className="flex-1"
              >
                <Film className="h-4 w-4" aria-hidden="true" />
                <span>Download Moving GIF</span>
              </Button>

              <Button
                variant="secondary"
                size="lg"
                disabled={busyMode !== null}
                isLoading={busyMode === "png"}
                loadingLabel="Exporting..."
                onClick={() => void handleDownloadPng()}
                className="flex-1"
              >
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                <span>Download HD Image (PNG)</span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  const caption = buildShareCaption();
                  let didCopy = false;
                  try {
                    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
                      await navigator.clipboard.writeText(caption);
                      didCopy = true;
                    }
                  } catch {
                    // Fallback below if browser denies Clipboard API
                  }
                  if (!didCopy) {
                    try {
                      const ta = document.createElement("textarea");
                      ta.value = caption;
                      ta.style.position = "fixed";
                      ta.style.left = "-9999px";
                      document.body.appendChild(ta);
                      ta.select();
                      didCopy = document.execCommand("copy");
                      document.body.removeChild(ta);
                    } catch {
                      didCopy = false;
                    }
                  }
                  if (didCopy) {
                    setCopiedCaption(true);
                    setTimeout(() => setCopiedCaption(false), 2500);
                  } else {
                    setShowCaptionFallback((prev) => !prev);
                  }
                }}
              >
                {copiedCaption ? (
                  <Check className="h-3.5 w-3.5 text-[var(--color-success)]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copiedCaption ? "Copied LinkedIn Post Caption!" : "Copy Ready-to-Post LinkedIn Caption"}</span>
              </Button>

              <Button variant="ghost" size="sm" onClick={clearAllSessionData}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Showcase</span>
              </Button>
            </div>

            {showCaptionFallback && (
              <div className="space-y-1.5 rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3">
                <p className="text-xs font-semibold text-[var(--color-navy)]">
                  Select &amp; copy your LinkedIn post caption below:
                </p>
                <textarea
                  readOnly
                  rows={6}
                  aria-label="Ready-to-post LinkedIn caption"
                  value={buildShareCaption()}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-[8px] border border-[var(--color-border-soft)] bg-white p-2.5 text-xs text-[var(--color-navy)]"
                />
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (Desktop) / TOP ABOVE-THE-FOLD SHOWCASE (Mobile): Live Moving Card Showcase */}
        <div className="order-first lg:order-last lg:col-span-5 lg:sticky lg:top-24 space-y-3">
          <div className="rounded-[16px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-3 sm:p-4 flex flex-col items-center">
            <canvas
              ref={previewCanvasRef}
              width={480}
              height={600}
              aria-label={`Live animated LinkedIn Rewind preview for ${renderConfig.fullName}`}
              className="w-full max-w-[340px] sm:max-w-[380px] rounded-[16px] shadow-xl block"
            />
            <p className="mt-3 text-center text-xs text-[var(--color-text-muted)]">
              {isOwnerPreview ? (
                <>
                  Founder Showcase: <strong>Kishan Nishad</strong> (<span className="font-mono">linkedin.com/in/kishannishad</span>). Upload your file or edit values to personalize yours!
                </>
              ) : (
                <>Live moving preview · Exports as crisp looping GIF (auto-plays on LinkedIn) or 1080×1350 PNG.</>
              )}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-royal-blue)]">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Make &amp; post yours at webhurry.com/linkedin-rewind</span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="lg:hidden"
                onClick={() => customizeSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                <span>Make Yours Below ↓</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
