import { parseWorkbookBytes } from "./office-convert";
import { encodeAnimatedGif, type GifFrameInput } from "./gif-encoder";

export type RewindThemeId =
  | "webhurry-cobalt"
  | "bharat-luxe"
  | "obsidian-gold"
  | "emerald-growth"
  | "crimson-founder"
  | "cosmic-violet";

export type RewindMotionId = "orbital-aura" | "constellation-pulse" | "prism-sweep";

export type RewindMetricKey =
  | "impressions"
  | "newFollowers"
  | "engagements"
  | "topPostViews"
  | "postsPublished"
  | "membersReached"
  | "engagementRate"
  | "peakPeriod";

export interface RewindMetricOption {
  key: RewindMetricKey;
  label: string;
  value: string;
  numericValue: number;
}

export interface RewindThemeSpec {
  id: RewindThemeId;
  name: string;
  bgTop: string;
  bgBottom: string;
  primary: string;
  secondary: string;
  accentText: string;
  tileBg: string;
  tileBorder: string;
  chipBg: string;
}

export const REWIND_THEMES: Record<RewindThemeId, RewindThemeSpec> = {
  "webhurry-cobalt": {
    id: "webhurry-cobalt",
    name: "Webhurry Cobalt",
    bgTop: "#06102B",
    bgBottom: "#0B1E4D",
    primary: "#087BFA",
    secondary: "#38BDF8",
    accentText: "#93C5FD",
    tileBg: "rgba(255, 255, 255, 0.06)",
    tileBorder: "rgba(56, 189, 248, 0.28)",
    chipBg: "rgba(8, 123, 250, 0.22)",
  },
  "bharat-luxe": {
    id: "bharat-luxe",
    name: "Bharat Luxe",
    bgTop: "#09101D",
    bgBottom: "#0B1F1B",
    primary: "#F97316",
    secondary: "#10B981",
    accentText: "#FDBA74",
    tileBg: "rgba(255, 255, 255, 0.055)",
    tileBorder: "rgba(251, 146, 60, 0.28)",
    chipBg: "rgba(249, 115, 22, 0.20)",
  },
  "obsidian-gold": {
    id: "obsidian-gold",
    name: "Obsidian Gold",
    bgTop: "#0C0A08",
    bgBottom: "#1F180D",
    primary: "#F59E0B",
    secondary: "#FDE68A",
    accentText: "#FCD34D",
    tileBg: "rgba(255, 248, 225, 0.055)",
    tileBorder: "rgba(245, 158, 11, 0.30)",
    chipBg: "rgba(245, 158, 11, 0.20)",
  },
  "emerald-growth": {
    id: "emerald-growth",
    name: "Emerald Builder",
    bgTop: "#041611",
    bgBottom: "#092D23",
    primary: "#10B981",
    secondary: "#2DD4BF",
    accentText: "#6EE7B7",
    tileBg: "rgba(255, 255, 255, 0.055)",
    tileBorder: "rgba(45, 212, 191, 0.28)",
    chipBg: "rgba(16, 185, 129, 0.22)",
  },
  "crimson-founder": {
    id: "crimson-founder",
    name: "Crimson Founder",
    bgTop: "#16070D",
    bgBottom: "#2F0D1B",
    primary: "#F43F5E",
    secondary: "#FB923C",
    accentText: "#FDA4AF",
    tileBg: "rgba(255, 255, 255, 0.055)",
    tileBorder: "rgba(244, 63, 94, 0.30)",
    chipBg: "rgba(244, 63, 94, 0.20)",
  },
  "cosmic-violet": {
    id: "cosmic-violet",
    name: "Midnight Aura",
    bgTop: "#0D071E",
    bgBottom: "#23124A",
    primary: "#8B5CF6",
    secondary: "#EC4899",
    accentText: "#C4B5FD",
    tileBg: "rgba(255, 255, 255, 0.055)",
    tileBorder: "rgba(167, 139, 250, 0.28)",
    chipBg: "rgba(139, 92, 246, 0.22)",
  },
};

export interface LinkedInParsedAnalytics {
  metrics: Record<RewindMetricKey, RewindMetricOption>;
  dateRangeLabel: string;
  yearTag: string;
  rowCountAnalyzed: number;
  sheetNames: string[];
}

export interface RewindCardRenderConfig {
  fullName: string;
  headline: string;
  handleText: string;
  yearTag: string;
  dateRangeLabel: string;
  creatorBadge: string;
  themeId: RewindThemeId;
  motionId: RewindMotionId;
  showCreditLink: boolean;
  avatarImage: HTMLImageElement | null;
  slots: Array<{ label: string; value: string }>;
}

export const DEFAULT_OWNER_SHOWCASE: {
  fullName: string;
  headline: string;
  linkedinUrl: string;
  handleText: string;
  yearTag: string;
  dateRangeLabel: string;
  metrics: Record<RewindMetricKey, RewindMetricOption>;
} = {
  fullName: "Kishan Nishad",
  headline: "Founder, Webhurry · Building Privacy-First Web Tools",
  linkedinUrl: "https://www.linkedin.com/in/kishannishad",
  handleText: "linkedin.com/in/kishannishad",
  yearTag: "2026 REWIND",
  dateRangeLabel: "JAN 1 – DEC 23, 2026",
  metrics: {
    impressions: { key: "impressions", label: "Impressions", value: "1.4M", numericValue: 1400000 },
    newFollowers: { key: "newFollowers", label: "New Followers", value: "12K", numericValue: 12000 },
    engagements: { key: "engagements", label: "Engagements", value: "12.4K", numericValue: 12400 },
    topPostViews: { key: "topPostViews", label: "Top Post Views", value: "196K", numericValue: 196000 },
    postsPublished: { key: "postsPublished", label: "Posts Published", value: "148", numericValue: 148 },
    membersReached: { key: "membersReached", label: "Members Reached", value: "620K", numericValue: 620000 },
    engagementRate: { key: "engagementRate", label: "Engagement Rate", value: "0.9%", numericValue: 0.9 },
    peakPeriod: { key: "peakPeriod", label: "Peak Month", value: "DEC", numericValue: 12 },
  },
};

export function formatCompactNumber(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return "0";
  if (num >= 1_000_000) {
    const m = num / 1_000_000;
    return `${m >= 10 ? Math.round(m) : Math.round(m * 10) / 10}M`;
  }
  if (num >= 1_000) {
    const k = num / 1_000;
    return `${k >= 100 ? Math.round(k) : Math.round(k * 10) / 10}K`;
  }
  return Math.round(num).toLocaleString("en-US");
}

export function extractProfileDetailsFromUrl(rawUrl: string): {
  validUrl: string | null;
  slug: string | null;
  suggestedName: string | null;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { validUrl: null, slug: null, suggestedName: null };

  const match = trimmed.match(/(?:https?:\/\/)?(?:[\w-]+\.)?linkedin\.com\/in\/([a-zA-Z0-9-_%]+)/i);
  if (!match) return { validUrl: null, slug: null, suggestedName: null };

  const slug = decodeURIComponent(match[1]).replace(/\/+$/, "");
  const cleanUrl = `https://www.linkedin.com/in/${slug}`;

  // Humanize slug into clean Title Case ("kishannishad" -> "Kishan Nishad" if recognized, "rahul-verma-12" -> "Rahul Verma")
  if (slug.toLowerCase() === "kishannishad") {
    return { validUrl: cleanUrl, slug, suggestedName: "Kishan Nishad" };
  }

  const parts = slug
    .replace(/-[0-9a-f]{5,}$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\d+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4);

  const suggestedName =
    parts.length > 0
      ? parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(" ")
      : null;

  return { validUrl: cleanUrl, slug, suggestedName };
}

function parseFlexibleDate(raw: string): Date | null {
  const s = raw.trim();
  if (!s) return null;

  // Excel serial date (e.g. 46023 = 2026-01-01)
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const serial = Number(s);
    if (serial >= 40000 && serial <= 60000) {
      const ms = Date.UTC(1899, 11, 30) + serial * 86400 * 1000;
      return new Date(ms);
    }
  }

  // ISO or YYYY-MM-DD / YYYY/MM/DD
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s);
  if (isoMatch) {
    return new Date(Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])));
  }

  // MM/DD/YYYY (LinkedIn US export) or DD/MM/YYYY
  const slashMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/.exec(s);
  if (slashMatch) {
    const a = Number(slashMatch[1]);
    const b = Number(slashMatch[2]);
    let y = Number(slashMatch[3]);
    if (y < 100) y += 2000;
    const month = a > 12 ? b : a;
    const day = a > 12 ? a : b;
    return new Date(Date.UTC(y, month - 1, day));
  }

  const parsed = Date.parse(s);
  return Number.isNaN(parsed) ? null : new Date(parsed);
}

function parseNumberCell(raw: string | undefined): number {
  if (!raw) return 0;
  const clean = raw.replace(/[,\s%]/g, "").trim();
  if (!clean) return 0;
  const n = Number(clean);
  return Number.isFinite(n) ? n : 0;
}

const MONTH_NAMES = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export async function parseLinkedInAnalyticsFile(
  file: File,
  scope: "2026" | "all"
): Promise<LinkedInParsedAnalytics> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const workbook = await parseWorkbookBytes(bytes, file.name);

  let impressions = 0;
  let engagements = 0;
  let newFollowers = 0;
  let membersReached = 0;
  let topPostViews = 0;
  let fallbackDailyMax = 0;
  let postsPublished = 0;
  let rowCountAnalyzed = 0;
  let minDate: Date | null = null;
  let maxDate: Date | null = null;
  const monthlyImpressions = new Array<number>(12).fill(0);

  const trackDate = (d: Date | null) => {
    if (!d) return;
    if (!minDate || d.getTime() < minDate.getTime()) minDate = d;
    if (!maxDate || d.getTime() > maxDate.getTime()) maxDate = d;
  };

  for (const sheet of workbook.sheets) {
    const sheetLower = sheet.name.toLowerCase();
    const rows = sheet.rows;
    if (rows.length === 0) continue;

    // 1. Key-value style summary sheets (e.g. LinkedIn DISCOVERY tab)
    let foundHeaderRow = -1;
    for (let r = 0; r < Math.min(8, rows.length); r++) {
      const joined = rows[r].join(" ").toLowerCase();
      if (
        joined.includes("date") ||
        joined.includes("impressions") ||
        joined.includes("engagements") ||
        joined.includes("followers") ||
        joined.includes("post url")
      ) {
        foundHeaderRow = r;
        break;
      }
    }

    // Handle 2-column summary table (Metric | Value)
    for (const row of rows) {
      if (row.length >= 2 && row.length <= 3) {
        const label = row[0].toLowerCase().trim();
        const val = parseNumberCell(row[1]);
        if (val > 0) {
          if (label === "impressions" || label === "total impressions") {
            impressions = Math.max(impressions, val);
          } else if (label === "members reached" || label === "unique impressions") {
            membersReached = Math.max(membersReached, val);
          }
        }
      }
    }

    if (foundHeaderRow === -1) continue;
    const headers = rows[foundHeaderRow].map((h) => h.toLowerCase().trim());
    const dateCol = headers.findIndex((h) => h === "date" || h.includes("publish date") || h.includes("day"));
    const impCol = headers.findIndex((h) => h.includes("impression"));
    const engCol = headers.findIndex((h) => h.includes("engagement") && !h.includes("rate"));
    const folCol = headers.findIndex((h) => h.includes("new follower") || h === "followers");
    const urlCol = headers.findIndex((h) => h.includes("post url") || h === "url" || h.includes("link"));
    const reachCol = headers.findIndex((h) => h.includes("members reached") || h.includes("reached"));

    let sheetImpressionsSum = 0;
    let sheetDailyMax = 0;

    for (let r = foundHeaderRow + 1; r < rows.length; r++) {
      const row = rows[r];
      const rowDate = dateCol >= 0 ? parseFlexibleDate(row[dateCol] ?? "") : null;
      if (scope === "2026" && rowDate && rowDate.getUTCFullYear() !== 2026) {
        continue;
      }
      if (rowDate) trackDate(rowDate);

      const hasContent = row.some((c) => c.trim().length > 0);
      if (!hasContent) continue;
      rowCountAnalyzed++;

      if (impCol >= 0) {
        const imp = parseNumberCell(row[impCol]);
        if (sheetLower.includes("top post") || urlCol >= 0) {
          if (imp > topPostViews) topPostViews = imp;
          if ((urlCol >= 0 && row[urlCol]?.trim()) || imp > 0) postsPublished++;
        } else {
          sheetImpressionsSum += imp;
          if (imp > sheetDailyMax) sheetDailyMax = imp;
          if (rowDate) {
            monthlyImpressions[rowDate.getUTCMonth()] += imp;
          }
        }
      }

      if (engCol >= 0) engagements += parseNumberCell(row[engCol]);
      if (folCol >= 0) newFollowers += parseNumberCell(row[folCol]);
      if (reachCol >= 0) membersReached += parseNumberCell(row[reachCol]);
    }

    if (sheetImpressionsSum > impressions) {
      impressions = sheetImpressionsSum;
    }
    if (sheetDailyMax > fallbackDailyMax) {
      fallbackDailyMax = sheetDailyMax;
    }
  }

  if (topPostViews === 0 && fallbackDailyMax > 0) {
    topPostViews = fallbackDailyMax;
  }

  let peakMonthIdx = 0;
  for (let m = 1; m < 12; m++) {
    if (monthlyImpressions[m] > monthlyImpressions[peakMonthIdx]) peakMonthIdx = m;
  }

  const engRate = impressions > 0 ? Number(((engagements / impressions) * 100).toFixed(1)) : 0;

  let dateRangeLabel = scope === "2026" ? "JAN 1 – DEC 31, 2026" : "FULL ANALYTICS EXPORT";
  if (minDate && maxDate) {
    const d1 = minDate as Date;
    const d2 = maxDate as Date;
    dateRangeLabel = `${MONTH_NAMES[d1.getUTCMonth()]} ${d1.getUTCDate()} – ${MONTH_NAMES[d2.getUTCMonth()]} ${d2.getUTCDate()}, ${d2.getUTCFullYear()}`;
  }

  const yearNum = maxDate ? (maxDate as Date).getUTCFullYear() : 2026;

  return {
    metrics: {
      impressions: {
        key: "impressions",
        label: "Impressions",
        value: formatCompactNumber(impressions),
        numericValue: impressions,
      },
      newFollowers: {
        key: "newFollowers",
        label: "New Followers",
        value: formatCompactNumber(newFollowers),
        numericValue: newFollowers,
      },
      engagements: {
        key: "engagements",
        label: "Engagements",
        value: formatCompactNumber(engagements),
        numericValue: engagements,
      },
      topPostViews: {
        key: "topPostViews",
        label: "Top Post Views",
        value: formatCompactNumber(topPostViews),
        numericValue: topPostViews,
      },
      postsPublished: {
        key: "postsPublished",
        label: "Posts Published",
        value: String(postsPublished),
        numericValue: postsPublished,
      },
      membersReached: {
        key: "membersReached",
        label: "Members Reached",
        value: formatCompactNumber(membersReached > 0 ? membersReached : Math.round(impressions * 0.45)),
        numericValue: membersReached > 0 ? membersReached : Math.round(impressions * 0.45),
      },
      engagementRate: {
        key: "engagementRate",
        label: "Engagement Rate",
        value: `${engRate}%`,
        numericValue: engRate,
      },
      peakPeriod: {
        key: "peakPeriod",
        label: "Peak Month",
        value: MONTH_NAMES[peakMonthIdx],
        numericValue: peakMonthIdx + 1,
      },
    },
    dateRangeLabel,
    yearTag: scope === "2026" ? "2026 REWIND" : `${yearNum} REWIND`,
    rowCountAnalyzed,
    sheetNames: workbook.sheets.map((s) => s.name),
  };
}

export function computeCreatorBadge(impressionsNumeric: number, engNumeric: number): string {
  if (impressionsNumeric >= 1_000_000) return "TOP 1% VIRAL VOICE";
  if (impressionsNumeric >= 250_000) return "HIGH-IMPACT CREATOR";
  if (impressionsNumeric >= 50_000 || engNumeric >= 1000) return "RISING BUILDER";
  return "CONSISTENT VOICE";
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Renders a single frame of Webhurry's original LinkedIn Rewind card onto any Canvas2D
 * at phase `phase` in `[0, 1)` for seamless infinite GIF looping + static HD PNG export.
 */
export function drawLinkedinRewindFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: RewindCardRenderConfig,
  phase = 0
): void {
  const theme = REWIND_THEMES[config.themeId] ?? REWIND_THEMES["webhurry-cobalt"];
  const s = width / 600; // Base design coordinates: 600 x 750
  const tau = Math.PI * 2;
  const angle = phase * tau;

  ctx.save();

  // 1. Deep Atmospheric Gradient Base
  const bgGrad = ctx.createLinearGradient(0, 0, width * 0.85, height);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Original Motion Backgrounds (Zero copied stripes)
  if (config.motionId === "orbital-aura") {
    // Drifting ambient aurora orbs
    const orb1X = width * 0.25 + Math.cos(angle) * 55 * s;
    const orb1Y = height * 0.22 + Math.sin(angle) * 35 * s;
    const g1 = ctx.createRadialGradient(orb1X, orb1Y, 10 * s, orb1X, orb1Y, 260 * s);
    g1.addColorStop(0, `${theme.primary}66`);
    g1.addColorStop(1, "transparent");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const orb2X = width * 0.78 + Math.sin(angle) * 45 * s;
    const orb2Y = height * 0.72 + Math.cos(angle) * 40 * s;
    const g2 = ctx.createRadialGradient(orb2X, orb2Y, 10 * s, orb2X, orb2Y, 240 * s);
    g2.addColorStop(0, `${theme.secondary}55`);
    g2.addColorStop(1, "transparent");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);
  } else if (config.motionId === "constellation-pulse") {
    // Subtle architectural dot grid with travelling radial radar pulse
    const pulseR = ((phase + 0.1) % 1) * 460 * s;
    const cx = width / 2;
    const cy = 195 * s;
    const spacing = 34 * s;
    for (let gx = spacing / 2; gx < width; gx += spacing) {
      for (let gy = spacing / 2; gy < height; gy += spacing) {
        const dist = Math.hypot(gx - cx, gy - cy);
        const nearWave = Math.max(0, 1 - Math.abs(dist - pulseR) / (75 * s));
        ctx.fillStyle = nearWave > 0.1 ? theme.secondary : "#FFFFFF";
        ctx.globalAlpha = 0.08 + nearWave * 0.42;
        ctx.beginPath();
        ctx.arc(gx, gy, (1.5 + nearWave * 1.8) * s, 0, tau);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else {
    // Prism sweep smooth diagonal light ribbons
    const sweepOffset = Math.sin(angle) * 90 * s;
    const gPrism = ctx.createLinearGradient(0, sweepOffset, width, height - sweepOffset);
    gPrism.addColorStop(0, "transparent");
    gPrism.addColorStop(0.35, `${theme.primary}38`);
    gPrism.addColorStop(0.55, `${theme.secondary}35`);
    gPrism.addColorStop(1, "transparent");
    ctx.fillStyle = gPrism;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle precision outer glass frame
  drawRoundedRectPath(ctx, 18 * s, 18 * s, width - 36 * s, height - 36 * s, 26 * s);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 1.5 * s;
  ctx.stroke();

  // 3. Top Header Row: Left Year Pill + Right Creator Archetype Chip
  drawRoundedRectPath(ctx, 36 * s, 38 * s, 140 * s, 32 * s, 16 * s);
  ctx.fillStyle = theme.chipBg;
  ctx.fill();
  ctx.strokeStyle = theme.tileBorder;
  ctx.lineWidth = 1 * s;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(12 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(config.yearTag, 106 * s, 54 * s);

  const badgeW = 196 * s;
  drawRoundedRectPath(ctx, width - 36 * s - badgeW, 38 * s, badgeW, 32 * s, 16 * s);
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.stroke();

  ctx.fillStyle = theme.accentText;
  ctx.font = `700 ${Math.round(11 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.creatorBadge, width - 36 * s - badgeW / 2, 54 * s);

  // 4. Center Orbital Avatar Halo
  const avatarX = width / 2;
  const avatarY = 172 * s;
  const avatarR = 66 * s;

  // Rotating multi-arc orbital rings around avatar
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = theme.secondary;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 12 * s, angle, angle + Math.PI * 0.72);
  ctx.stroke();

  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 12 * s, angle + Math.PI, angle + Math.PI * 1.72);
  ctx.stroke();

  ctx.globalAlpha = 0.25 + 0.15 * Math.sin(angle);
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 22 * s, 0, tau);
  ctx.stroke();
  ctx.restore();

  // Avatar Disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR, 0, tau);
  ctx.closePath();
  ctx.clip();

  if (config.avatarImage && config.avatarImage.naturalWidth > 0) {
    const iw = config.avatarImage.naturalWidth;
    const ih = config.avatarImage.naturalHeight;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    ctx.drawImage(
      config.avatarImage,
      sx,
      sy,
      side,
      side,
      avatarX - avatarR,
      avatarY - avatarR,
      avatarR * 2,
      avatarR * 2
    );
  } else {
    const avGrad = ctx.createLinearGradient(
      avatarX - avatarR,
      avatarY - avatarR,
      avatarX + avatarR,
      avatarY + avatarR
    );
    avGrad.addColorStop(0, theme.primary);
    avGrad.addColorStop(1, theme.secondary);
    ctx.fillStyle = avGrad;
    ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${Math.round(42 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(config.fullName), avatarX, avatarY + 2 * s);
  }
  ctx.restore();

  // Crisp inner white border around avatar
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR, 0, tau);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
  ctx.lineWidth = 3 * s;
  ctx.stroke();

  // 5. Profile Title & Rewind Headline
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(30 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.fullName || "Creator", width / 2, 290 * s, width - 80 * s);

  ctx.fillStyle = theme.accentText;
  ctx.font = `600 ${Math.round(14 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.headline || config.handleText, width / 2, 316 * s, width - 90 * s);

  // 6. Signature Bento 2x2 Stat Grid with Travelling Specular Highlight
  const gridLeft = 40 * s;
  const gridTop = 348 * s;
  const gap = 16 * s;
  const cardW = (width - gridLeft * 2 - gap) / 2;
  const cardH = 140 * s;

  const activePulseFloat = (phase * 4) % 4;

  config.slots.slice(0, 4).forEach((slot, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = gridLeft + col * (cardW + gap);
    const y = gridTop + row * (cardH + gap);

    // Distance in cyclic slot space for subtle moving highlight
    const d = Math.min(Math.abs(activePulseFloat - idx), 4 - Math.abs(activePulseFloat - idx));
    const glowStrength = Math.max(0, 1 - d);

    drawRoundedRectPath(ctx, x, y, cardW, cardH, 18 * s);
    ctx.fillStyle = theme.tileBg;
    ctx.fill();

    if (glowStrength > 0.05) {
      ctx.save();
      ctx.globalAlpha = glowStrength * 0.22;
      ctx.fillStyle = theme.primary;
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = glowStrength > 0.35 ? theme.secondary : theme.tileBorder;
    ctx.lineWidth = (1.2 + glowStrength * 1.1) * s;
    ctx.stroke();

    // Accent dot inside top-right corner of tile
    ctx.beginPath();
    ctx.arc(x + cardW - 18 * s, y + 20 * s, 4 * s, 0, tau);
    ctx.fillStyle = idx % 2 === 0 ? theme.primary : theme.secondary;
    ctx.fill();

    // Metric Number
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `900 ${Math.round(46 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(slot.value || "0", x + 22 * s, y + 78 * s, cardW - 44 * s);

    // Metric Label
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.font = `600 ${Math.round(15 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(slot.label, x + 22 * s, y + 110 * s, cardW - 44 * s);
  });

  // 7. Bottom Verified Privacy + Virality Footer Bar
  const footerY = 668 * s;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  ctx.moveTo(40 * s, footerY);
  ctx.lineTo(width - 40 * s, footerY);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(226, 232, 240, 0.92)";
  ctx.font = `700 ${Math.round(13 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.handleText || "LinkedIn Creator Rewind", 40 * s, footerY + 26 * s, width - 290 * s);

  ctx.textAlign = "right";
  ctx.fillStyle = theme.accentText;
  ctx.font = `700 ${Math.round(12 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText(config.dateRangeLabel, width - 40 * s, footerY + 26 * s, 200 * s);

  if (config.showCreditLink) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.font = `700 ${Math.round(12.5 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText("Make yours free at webhurry.com/linkedin-rewind", width / 2, height - 22 * s);
  }

  ctx.restore();
}

export async function generateLinkedinRewindPng(config: RewindCardRenderConfig): Promise<Blob> {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is unavailable in this browser.");

  drawLinkedinRewindFrame(ctx, w, h, config, 0.12);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("PNG image export failed."))),
      "image/png",
      1.0
    );
  });
}

export async function generateLinkedinRewindGif(
  config: RewindCardRenderConfig,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const w = 600;
  const h = 750;
  const totalFrames = 28;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context is unavailable in this browser.");

  const frames: GifFrameInput[] = [];
  for (let i = 0; i < totalFrames; i++) {
    const phase = i / totalFrames;
    drawLinkedinRewindFrame(ctx, w, h, config, phase);
    const imgData = ctx.getImageData(0, 0, w, h);
    frames.push({
      rgba: imgData.data,
      delayCs: 7, // ~14.3 FPS smooth ~2-second seamless loop
    });
    onProgress?.(Math.round(((i + 1) / totalFrames) * 45));
    if (i % 4 === 3) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }

  return encodeAnimatedGif(frames, w, h, (encPct) => {
    onProgress?.(45 + Math.round(encPct * 0.55));
  });
}
