"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ClipboardPaste,
  Copy,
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
      showCreditLink: true,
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
    <div className="space-y-5">
      {wipedBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[10px] border border-[var(--color-success)]/40 bg-white px-4 py-2.5 text-xs font-semibold text-[var(--color-success)] shadow-xs"
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{wipedBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-12 items-start">
        {/* BLOCK A: Clean Left-Aligned Editorial Title */}
        <header className="lg:col-span-6 lg:row-start-1 space-y-3.5">
          <div className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-3 py-1 text-[11px] font-bold tracking-wider text-[var(--color-royal-blue)] font-mono">
            <span>&gt;_ YOUR 2026</span>
          </div>

          <h1 className="text-[1.95rem] sm:text-[2.6rem] font-extrabold tracking-[-0.03em] leading-[1.08] text-[var(--color-navy)]">
            Make your own{" "}
            <span className="block">
              LinkedIn{" "}
              <span className="italic font-serif font-semibold text-[var(--color-royal-blue)] whitespace-nowrap">
                Rewind 2026
              </span>
            </span>
          </h1>

          <p className="max-w-md text-sm sm:text-[15px] leading-relaxed text-[var(--color-text-muted)]">
            Upload your yearly LinkedIn analytics and they turn into the moving card previewed here. Pick your color or template, download it, and post.
          </p>
        </header>

        {/* BLOCK B: Sticky Minimal Card Showcase (Top-Right on Laptop, Above Steps on Mobile) */}
        <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-20 flex flex-col items-center">
          <canvas
            ref={previewCanvasRef}
            width={480}
            height={600}
            aria-label={`Live animated LinkedIn Rewind preview for ${renderConfig.fullName}`}
            className="w-full max-w-[360px] sm:max-w-[390px] rounded-[20px] shadow-2xl block"
          />
          <p className="mt-3 text-center text-xs text-[var(--color-text-muted)]">
            {isOwnerPreview ? (
              <>
                Founder Showcase: <strong>Kishan Nishad</strong>. Yours shows up here after you upload or edit.
              </>
            ) : (
              <>Live moving preview · Exports cleanly as looping GIF or 1080×1350 PNG.</>
            )}
          </p>
          <div className="mt-2 flex justify-center lg:hidden">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => customizeSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              <span>Make Yours Below ↓</span>
            </Button>
          </div>
        </div>

        {/* BLOCK C: Clean Editorial Steps 01–04 */}
        <div ref={customizeSectionRef} className="lg:col-span-6 lg:row-start-2 space-y-5">
          {/* 01 Export your year */}
          <section className="rounded-[16px] border border-[var(--color-border-soft)] bg-white p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--color-navy)]">
              <span className="mr-2 text-xs font-mono font-bold text-[var(--color-royal-blue)]">01</span>
              Export your year
            </h2>
            <ol className="space-y-1.5 text-sm text-[var(--color-text-muted)] list-decimal pl-5">
              <li>Open your LinkedIn analytics on a computer</li>
              <li>Set the date range to <strong className="text-[var(--color-navy)]">365 days</strong></li>
              <li>Click <strong className="text-[var(--color-navy)]">Export</strong> and save the Excel file</li>
            </ol>
            <div>
              <a
                href="https://www.linkedin.com/analytics/creator/content/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-[10px] border border-[var(--color-border-soft)] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[var(--color-navy)] hover:border-[var(--color-electric-blue)] hover:text-[var(--color-royal-blue)] whitespace-nowrap wh-transition"
              >
                <span>Open my LinkedIn analytics</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>

          {/* 02 Upload the file */}
          <section className="rounded-[16px] border border-[var(--color-border-soft)] bg-white p-5 sm:p-6 space-y-3.5 shadow-xs">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--color-navy)]">
              <span className="mr-2 text-xs font-mono font-bold text-[var(--color-royal-blue)]">02</span>
              Upload the file
            </h2>

            {!manualMode ? (
              <div className="space-y-3">
                {uploadedFileName ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-[var(--color-navy)]">✓ {uploadedFileName}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        Parsed locally · {parsedAnalytics?.rowCountAnalyzed ?? 0} rows read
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
                    label="Choose your Excel file"
                    helperText="or drop it here — the name starts with AggregateAnalytics"
                    onFilesAccepted={handleFilesAccepted}
                  />
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--color-text-muted)]">
                Type your name, photo, and custom metrics directly in Step 03 below.
              </p>
            )}

            <div className="flex items-start gap-2 text-xs text-[var(--color-text-muted)] pt-0.5">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--color-success)] mt-0.5" aria-hidden="true" />
              <span>
                <strong>Zero Backend Storage:</strong> Your file opens right here in your browser. It is never saved anywhere and clears after download.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setManualMode((m) => !m);
                  setIsOwnerPreview(false);
                }}
                className="min-h-9 text-xs font-semibold text-[var(--color-royal-blue)] underline underline-offset-4 hover:text-[var(--color-electric-blue)] cursor-pointer"
              >
                {manualMode ? "Switch back to Excel upload" : "No file? Type your numbers in by hand"}
              </button>

              {(uploadedFileName || avatarSrc || !isOwnerPreview) && (
                <button
                  type="button"
                  onClick={clearAllSessionData}
                  className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[var(--color-error)] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete data now</span>
                </button>
              )}
            </div>
          </section>

          {/* 03 Make it yours */}
          <section className="rounded-[16px] border border-[var(--color-border-soft)] bg-white p-5 sm:p-6 space-y-5 shadow-xs">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--color-navy)]">
              <span className="mr-2 text-xs font-mono font-bold text-[var(--color-royal-blue)]">03</span>
              Make it yours
            </h2>

            {/* Circular Color Swatches (clean signature look, Cobalt default) */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-navy)]">
                <Palette className="h-3.5 w-3.5 text-[var(--color-royal-blue)]" aria-hidden="true" />
                <span>Color</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {Object.values(REWIND_THEMES).map((th) => {
                  const active = templateId === "cosmic-bento" && themeId === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      aria-label={th.name}
                      title={th.name}
                      onClick={() => {
                        setTemplateId("cosmic-bento");
                        setThemeId(th.id);
                      }}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border-2 wh-transition cursor-pointer ${
                        active
                          ? "border-[var(--color-navy)] ring-2 ring-[var(--color-electric-blue)]/40 scale-105"
                          : "border-transparent hover:scale-105"
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-black/10"
                        style={{
                          background: `linear-gradient(135deg, ${th.primary}, ${th.secondary})`,
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Template Style Selector */}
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
                      className={`flex min-h-12 flex-col justify-between rounded-[10px] border p-2 text-left wh-transition cursor-pointer ${
                        active
                          ? "border-[var(--color-royal-blue)] bg-[var(--color-bg-light)] ring-2 ring-[var(--color-electric-blue)]/30"
                          : "border-[var(--color-border-soft)] bg-white hover:border-[var(--color-electric-blue)]"
                      }`}
                    >
                      <div
                        className="relative mb-1.5 h-6 w-full overflow-hidden rounded-[5px] border border-black/10"
                        style={{ backgroundColor: tpl.surfaceBg }}
                        aria-hidden="true"
                      >
                        <span
                          className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: tpl.accentColor }}
                        />
                        <span
                          className="absolute bottom-1 left-1.5 text-[8.5px] font-black"
                          style={{ color: tpl.inkColor }}
                        >
                          2026
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-[var(--color-navy)] leading-tight">
                        {tpl.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Graphic Motion Style */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-navy)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--color-royal-blue)]" aria-hidden="true" />
                <span>Graphic Motion Style</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "orbital-aura" as const, label: "Silk Ribbons" },
                  { id: "constellation-pulse" as const, label: "Geometric Facets" },
                  { id: "prism-sweep" as const, label: "Prism Sweep" },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMotionId(m.id)}
                    className={`min-h-10 rounded-[8px] border px-3.5 py-2 text-xs font-bold wh-transition cursor-pointer ${
                      motionId === m.id
                        ? "border-[var(--color-royal-blue)] bg-[var(--color-bg-light)] text-[var(--color-royal-blue)]"
                        : "border-[var(--color-border-soft)] bg-white text-[var(--color-navy)] hover:border-[var(--color-electric-blue)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Name + Optional Role */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="li-name" className="block text-xs font-bold text-[var(--color-navy)]">
                  Your name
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
                <label htmlFor="li-headline" className="block text-xs font-bold text-[var(--color-navy)]">
                  Role / sub-headline (optional)
                </label>
                <input
                  id="li-headline"
                  type="text"
                  placeholder="e.g. Product Designer · Mumbai"
                  value={headline}
                  onChange={(e) => {
                    setHeadline(e.target.value);
                    setIsOwnerPreview(false);
                  }}
                  className="mt-1 min-h-10 w-full rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 text-sm text-[var(--color-navy)]"
                />
              </div>
            </div>

            {/* Your Photo + Optional LinkedIn URL Lookup */}
            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-[var(--color-navy)]">Your photo</span>
              <div className="flex flex-wrap items-center gap-2">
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
                  <span>{avatarSrc ? "Replace photo" : "Add your photo"}</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => void handlePasteAvatar()}>
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Paste photo</span>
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
                    Use monogram
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <input
                  id="li-profile-url"
                  type="url"
                  aria-label="LinkedIn Profile Link"
                  value={linkedinUrl}
                  onChange={(e) => {
                    setLinkedinUrl(e.target.value);
                    const info = extractProfileDetailsFromUrl(e.target.value);
                    if (info.suggestedName) {
                      setFullName(info.suggestedName);
                      setIsOwnerPreview(false);
                    }
                  }}
                  placeholder="Optional: linkedin.com/in/your-handle (auto-fetch photo)"
                  className="min-h-10 flex-1 min-w-[200px] rounded-[8px] border border-[var(--color-border-soft)] bg-white px-3 text-xs sm:text-sm text-[var(--color-navy)]"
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
              {avatarStatus && (
                <p className="text-xs text-[var(--color-text-muted)]">{avatarStatus}</p>
              )}
            </div>

            {/* Dates */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-[var(--color-navy)]">Dates</span>
              <div className="inline-flex rounded-[10px] border border-[var(--color-border-soft)] bg-[var(--color-bg-light)] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => handleScopeChange("2026")}
                  className={`min-h-9 rounded-[7px] px-3.5 py-1.5 text-xs font-bold wh-transition cursor-pointer ${
                    dateScope === "2026"
                      ? "bg-[var(--color-royal-blue)] text-white shadow-xs"
                      : "text-[var(--color-navy)] hover:bg-white/70"
                  }`}
                >
                  Only 2026
                </button>
                <button
                  type="button"
                  onClick={() => handleScopeChange("all")}
                  className={`min-h-9 rounded-[7px] px-3.5 py-1.5 text-xs font-bold wh-transition cursor-pointer ${
                    dateScope === "all"
                      ? "bg-[var(--color-royal-blue)] text-white shadow-xs"
                      : "text-[var(--color-navy)] hover:bg-white/70"
                  }`}
                >
                  Everything in file
                </button>
              </div>
            </div>

            {/* Your four numbers */}
            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-[var(--color-navy)]">Your four numbers</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {slotKeys.map((selectedKey, slotIdx) => {
                  const currentMetric = activeMetrics[selectedKey];
                  const val = parsedAnalytics
                    ? (manualOverrides[selectedKey] ?? currentMetric.value)
                    : (manualOverrides[selectedKey] ?? "");
                  return (
                    <div key={slotIdx} className="space-y-1">
                      <label
                        htmlFor={`li-slot-${slotIdx}`}
                        className="block text-[11px] font-semibold text-[var(--color-text-muted)]"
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
                          className="wh-select min-h-10 flex-1 px-2.5 text-xs"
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
                          className="min-h-10 w-20 rounded-[8px] border border-[var(--color-border-soft)] bg-white px-2.5 text-xs font-bold text-[var(--color-navy)]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 04 Download and post it */}
          <section className="rounded-[16px] border border-[var(--color-border-soft)] bg-white p-5 sm:p-6 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--color-navy)]">
              <span className="mr-2 text-xs font-mono font-bold text-[var(--color-royal-blue)]">04</span>
              Download and post it
            </h2>

            {busyMode === "gif" && (
              <ProgressBar
                value={progress}
                label="Encoding smooth seamless 28-frame animated GIF on-device..."
              />
            )}
            {error && <ErrorState message={error} onRetry={() => setError(null)} retryLabel="Dismiss" />}

            <div className="space-y-2.5">
              <Button
                variant="primary"
                size="lg"
                disabled={busyMode !== null}
                isLoading={busyMode === "gif"}
                loadingLabel="Rendering GIF..."
                onClick={() => void handleDownloadGif()}
                className="w-full"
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
                className="w-full"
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
      </div>
    </div>
  );
}
