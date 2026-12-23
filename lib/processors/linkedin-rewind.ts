import { parseWorkbookBytes } from "./office-convert";
import { encodeAnimatedGif, type GifFrameInput } from "./gif-encoder";

export type RewindThemeId =
  | "webhurry-cobalt"
  | "bharat-luxe"
  | "obsidian-gold"
  | "emerald-growth"
  | "crimson-founder"
  | "cosmic-violet";

export type RewindTemplateId =
  | "cosmic-bento"
  | "swiss-editorial"
  | "warm-aura"
  | "espresso-zine"
  | "topographic-craft"
  | "noir-monolith"
  | "golden-navy";

export type RewindMotionId = "orbital-aura" | "constellation-pulse" | "prism-sweep";

export interface RewindTemplateSpec {
  id: RewindTemplateId;
  name: string;
  tagline: string;
  surfaceBg: string;
  accentColor: string;
  inkColor: string;
}

export const REWIND_TEMPLATES: RewindTemplateSpec[] = [
  {
    id: "cosmic-bento",
    name: "Cosmic Bento",
    tagline: "Dark neon Bento tiles",
    surfaceBg: "#081436",
    accentColor: "#38BDF8",
    inkColor: "#FFFFFF",
  },
  {
    id: "swiss-editorial",
    name: "Swiss Bold",
    tagline: "Giant editorial poster",
    surfaceBg: "#F7F5F0",
    accentColor: "#E12D1C",
    inkColor: "#111215",
  },
  {
    id: "warm-aura",
    name: "Warm Aura",
    tagline: "Cream mesh & starburst",
    surfaceBg: "#FAF4EA",
    accentColor: "#EA580C",
    inkColor: "#1A1918",
  },
  {
    id: "espresso-zine",
    name: "Espresso Zine",
    tagline: "Matte cocoa & ivory",
    surfaceBg: "#261812",
    accentColor: "#E7D5C0",
    inkColor: "#FBF8F3",
  },
  {
    id: "topographic-craft",
    name: "Topo Craft",
    tagline: "Contour lines on cream",
    surfaceBg: "#F6F1E7",
    accentColor: "#C25934",
    inkColor: "#231F1D",
  },
  {
    id: "noir-monolith",
    name: "Noir Monolith",
    tagline: "Matte black monogram",
    surfaceBg: "#111317",
    accentColor: "#94A3B8",
    inkColor: "#F8FAFC",
  },
  {
    id: "golden-navy",
    name: "Golden Lotus",
    tagline: "Midnight navy & gold arcs",
    surfaceBg: "#0B133A",
    accentColor: "#F59E0B",
    inkColor: "#FFFFFF",
  },
];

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
  templateId?: RewindTemplateId;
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

  let summaryImpressions = 0;
  let dailyImpressions = 0;
  let engagements = 0;
  let newFollowers = 0;
  let membersReached = 0;
  let topPostViews = 0;
  let fallbackDailyMax = 0;
  let fallbackPostsCount = 0;
  const uniquePostUrls = new Set<string>();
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

    // 1. Detect real tabular header row (skip LinkedIn summary banners like Row 0 "Total followers on Dec 23, 2026:")
    let foundHeaderRow = -1;
    let bestScore = 0;
    for (let r = 0; r < Math.min(15, rows.length); r++) {
      const cells = rows[r].map((c) => c.toLowerCase().trim()).filter(Boolean);
      if (cells.length === 0) continue;

      let score = 0;
      const hasDateOrPost = cells.some(
        (c) => c === "date" || c === "day" || c.includes("publish date") || c === "post url"
      );
      if (hasDateOrPost) score += 3;

      const metricMatches = cells.filter(
        (c) =>
          c === "impressions" ||
          c === "engagements" ||
          c === "new followers" ||
          c === "new follower" ||
          c === "followers" ||
          c === "followers gained" ||
          c === "members reached"
      ).length;
      score += metricMatches * 2;

      if (score > bestScore && (hasDateOrPost || metricMatches >= 1)) {
        bestScore = score;
        foundHeaderRow = r;
      }
    }

    // Handle 2-column summary table (Metric | Value)
    for (const row of rows) {
      if (row.length >= 2 && row.length <= 3) {
        const label = row[0].toLowerCase().trim();
        const val = parseNumberCell(row[1]);
        if (val > 0) {
          if (label === "impressions" || label === "total impressions") {
            summaryImpressions = Math.max(summaryImpressions, val);
          } else if (label === "members reached" || label === "unique impressions") {
            membersReached = Math.max(membersReached, val);
          } else if (label === "new followers" || label === "followers gained") {
            newFollowers = Math.max(newFollowers, val);
          }
        }
      }
    }

    if (foundHeaderRow === -1) continue;
    const headers = rows[foundHeaderRow].map((h) => h.toLowerCase().trim());
    const dateCol = headers.findIndex((h) => h === "date" || h.includes("publish date") || h.includes("day"));
    const impCol = headers.findIndex(
      (h) =>
        h === "impressions" ||
        (h.includes("impression") && !h.includes("in-network") && !h.includes("out-of-network"))
    );
    const engCol = headers.findIndex(
      (h) => h === "engagements" || (h.includes("engagement") && !h.includes("rate") && !h.includes("button"))
    );
    const folCol = headers.findIndex(
      (h) => h.includes("new follower") || h === "followers" || h.includes("followers gained")
    );
    const urlCols = headers
      .map((h, idx) => (h.includes("post url") || h === "url" || h.includes("link") ? idx : -1))
      .filter((idx) => idx >= 0);

    let impDateCol = dateCol;
    if (impCol > 0) {
      for (let c = impCol - 1; c >= 0; c--) {
        if (headers[c] === "date" || headers[c].includes("publish date") || headers[c].includes("day")) {
          impDateCol = c;
          break;
        }
      }
    }

    const isPostLevelSheet =
      sheetLower.includes("top post") ||
      sheetLower.includes("recent post") ||
      headers.some((h) => h === "post url");

    let sheetImpressionsSum = 0;
    let sheetDailyMax = 0;

    for (let r = foundHeaderRow + 1; r < rows.length; r++) {
      const row = rows[r];
      const hasContent = row.some((c) => c.trim().length > 0);
      if (!hasContent) continue;

      if (isPostLevelSheet) {
        rowCountAnalyzed++;
        if (impCol >= 0) {
          const postImpDate = impDateCol >= 0 ? parseFlexibleDate(row[impDateCol] ?? "") : null;
          if (!(scope === "2026" && postImpDate && postImpDate.getUTCFullYear() !== 2026)) {
            const imp = parseNumberCell(row[impCol]);
            if (imp > topPostViews) topPostViews = imp;
          }
        }
        let sawUrlOnRow = false;
        for (const uCol of urlCols) {
          const rawUrl = (row[uCol] ?? "").trim();
          if (!rawUrl) continue;
          const uDate = uCol + 1 < row.length ? parseFlexibleDate(row[uCol + 1] ?? "") : null;
          if (scope === "2026" && uDate && uDate.getUTCFullYear() !== 2026) continue;
          uniquePostUrls.add(rawUrl.split("?")[0]);
          sawUrlOnRow = true;
        }
        if (!sawUrlOnRow && impCol >= 0 && parseNumberCell(row[impCol]) > 0) {
          fallbackPostsCount++;
        }
        continue;
      }

      const rowDate = dateCol >= 0 ? parseFlexibleDate(row[dateCol] ?? "") : null;
      if (scope === "2026" && rowDate && rowDate.getUTCFullYear() !== 2026) {
        continue;
      }
      if (rowDate) trackDate(rowDate);
      rowCountAnalyzed++;

      if (impCol >= 0) {
        const imp = parseNumberCell(row[impCol]);
        sheetImpressionsSum += imp;
        if (imp > sheetDailyMax) sheetDailyMax = imp;
        if (rowDate) {
          monthlyImpressions[rowDate.getUTCMonth()] += imp;
        }
      }

      if (engCol >= 0) engagements += parseNumberCell(row[engCol]);
      if (folCol >= 0) newFollowers += parseNumberCell(row[folCol]);
    }

    if (sheetImpressionsSum > dailyImpressions) {
      dailyImpressions = sheetImpressionsSum;
    }
    if (sheetDailyMax > fallbackDailyMax) {
      fallbackDailyMax = sheetDailyMax;
    }
  }

  const impressions = dailyImpressions > 0 ? dailyImpressions : summaryImpressions;
  const postsPublished = uniquePostUrls.size > 0 ? uniquePostUrls.size : fallbackPostsCount;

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

function drawAvatarDisc(
  ctx: CanvasRenderingContext2D,
  avatarX: number,
  avatarY: number,
  avatarR: number,
  s: number,
  avatarImage: HTMLImageElement | null,
  fullName: string,
  gradStart: string,
  gradEnd: string,
  borderColor: string,
  initialsColor = "#FFFFFF"
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatarImage && avatarImage.naturalWidth > 0) {
    const iw = avatarImage.naturalWidth;
    const ih = avatarImage.naturalHeight;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    ctx.drawImage(
      avatarImage,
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
    avGrad.addColorStop(0, gradStart);
    avGrad.addColorStop(1, gradEnd);
    ctx.fillStyle = avGrad;
    ctx.fillRect(avatarX - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);

    ctx.fillStyle = initialsColor;
    ctx.font = `800 ${Math.round(avatarR * 0.64)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(fullName), avatarX, avatarY + 2 * s);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3 * s;
  ctx.stroke();
}

function drawCardFooter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  s: number,
  config: RewindCardRenderConfig,
  ruleColor: string,
  leftColor: string,
  rightColor: string,
  creditColor: string
): void {
  const footerY = 668 * s;
  ctx.strokeStyle = ruleColor;
  ctx.lineWidth = 1 * s;
  ctx.beginPath();
  ctx.moveTo(40 * s, footerY);
  ctx.lineTo(width - 40 * s, footerY);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = leftColor;
  ctx.font = `700 ${Math.round(13 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.handleText || "LinkedIn Creator Rewind", 40 * s, footerY + 26 * s, width - 290 * s);

  ctx.textAlign = "right";
  ctx.fillStyle = rightColor;
  ctx.font = `700 ${Math.round(12 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText(config.dateRangeLabel, width - 40 * s, footerY + 26 * s, 200 * s);

  if (config.showCreditLink) {
    ctx.textAlign = "center";
    ctx.fillStyle = creditColor;
    ctx.font = `700 ${Math.round(12.5 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText("Make yours free at webhurry.com/linkedin-rewind", width / 2, height - 22 * s);
  }
}

function drawEditorialSlotsGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  s: number,
  topY: number,
  slots: Array<{ label: string; value: string }>,
  phase: number,
  opts: {
    tileBg: string;
    tileBorder: string;
    activeBorder: string;
    valueColor: string;
    labelColor: string;
    dotColorA: string;
    dotColorB: string;
    radius?: number;
  }
): void {
  const gridLeft = 40 * s;
  const gap = 14 * s;
  const cardW = (width - gridLeft * 2 - gap) / 2;
  const cardH = 128 * s;
  const activePulse = (phase * 4) % 4;
  const radius = (opts.radius ?? 14) * s;

  slots.slice(0, 4).forEach((slot, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = gridLeft + col * (cardW + gap);
    const y = topY + row * (cardH + gap);
    const dist = Math.min(Math.abs(activePulse - idx), 4 - Math.abs(activePulse - idx));
    const glow = Math.max(0, 1 - dist);

    drawRoundedRectPath(ctx, x, y, cardW, cardH, radius);
    ctx.fillStyle = opts.tileBg;
    ctx.fill();
    ctx.strokeStyle = glow > 0.4 ? opts.activeBorder : opts.tileBorder;
    ctx.lineWidth = (1.2 + glow * 1.1) * s;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + cardW - 18 * s, y + 18 * s, 4 * s, 0, Math.PI * 2);
    ctx.fillStyle = idx % 2 === 0 ? opts.dotColorA : opts.dotColorB;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = opts.valueColor;
    ctx.font = `900 ${Math.round(42 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(slot.value || "0", x + 20 * s, y + 70 * s, cardW - 40 * s);

    ctx.fillStyle = opts.labelColor;
    ctx.font = `600 ${Math.round(14 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(slot.label, x + 20 * s, y + 102 * s, cardW - 40 * s);
  });
}

function drawSwissEditorialTemplate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: RewindCardRenderConfig,
  phase: number
): void {
  const s = width / 600;
  const angle = phase * Math.PI * 2;

  // Crisp Warm Gallery White Paper
  ctx.fillStyle = "#F7F5F0";
  ctx.fillRect(0, 0, width, height);

  // Top Bold Black Header Block (SPIES / Neil editorial poster aesthetic)
  ctx.fillStyle = "#111215";
  ctx.fillRect(0, 0, width, 248 * s);

  // Kinetic Vermilion Accent Stripe animating smoothly across the seam
  const barX = 40 * s + Math.sin(angle) * 24 * s;
  ctx.fillStyle = "#E12D1C";
  ctx.fillRect(barX, 242 * s, 180 * s, 12 * s);

  // Giant Uppercase Background Display Typography ("2026" watermarked boldly behind avatar)
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(255, 255, 255, 0.10)";
  ctx.font = `900 ${Math.round(156 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText("2026", 34 * s, 54 * s);
  ctx.restore();

  // Crisp metadata micro-labels like editorial posters
  ctx.fillStyle = "#E12D1C";
  ctx.font = `800 ${Math.round(12 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(config.yearTag, 40 * s, 44 * s);

  ctx.textAlign = "right";
  ctx.fillStyle = "#CBD5E1";
  ctx.fillText(config.creatorBadge, width - 40 * s, 44 * s);

  // Profile Portrait on Top-Right intersecting header seam + Bold Left Name Typography
  drawAvatarDisc(
    ctx,
    width - 102 * s,
    144 * s,
    56 * s,
    s,
    config.avatarImage,
    config.fullName,
    "#E12D1C",
    "#111215",
    "#F7F5F0",
    "#FFFFFF"
  );

  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `900 ${Math.round(38 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText((config.fullName || "YOUR NAME").toUpperCase(), 40 * s, 162 * s, width - 210 * s);

  ctx.fillStyle = "#D4D4D8";
  ctx.font = `600 ${Math.round(14 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.headline || config.handleText, 40 * s, 194 * s, width - 210 * s);

  // Editorial Section Subhead
  ctx.fillStyle = "#111215";
  ctx.font = `800 ${Math.round(13 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText("ANNUAL CREATOR INDEX / KEY METRICS", 40 * s, 316 * s);

  // Swiss 2x2 Architectural Grid
  drawEditorialSlotsGrid(ctx, width, s, 344 * s, config.slots, phase, {
    tileBg: "#FFFFFF",
    tileBorder: "#111215",
    activeBorder: "#E12D1C",
    valueColor: "#111215",
    labelColor: "#52525B",
    dotColorA: "#E12D1C",
    dotColorB: "#111215",
    radius: 4,
  });

  drawCardFooter(
    ctx,
    width,
    height,
    s,
    config,
    "#D4D4D8",
    "#111215",
    "#E12D1C",
    "#52525B"
  );
}

function drawWarmAuraTemplate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: RewindCardRenderConfig,
  phase: number
): void {
  const s = width / 600;
  const angle = phase * Math.PI * 2;

  // Sunlit Warm Cream Gallery Surface (Murad Naser / Flower Blur aesthetic)
  ctx.fillStyle = "#FAF4EA";
  ctx.fillRect(0, 0, width, height);

  // Blurred Warm Tangerine + Amber Mesh Orb top-right
  const orbX = width * 0.78 + Math.cos(angle) * 28 * s;
  const orbY = 128 * s + Math.sin(angle) * 24 * s;
  const grad = ctx.createRadialGradient(orbX, orbY, 12 * s, orbX, orbY, 210 * s);
  grad.addColorStop(0, "rgba(234, 88, 12, 0.85)");
  grad.addColorStop(0.5, "rgba(251, 146, 60, 0.35)");
  grad.addColorStop(1, "rgba(250, 244, 234, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle Soft Secondary Glow bottom-left
  const g2 = ctx.createRadialGradient(90 * s, height - 110 * s, 10 * s, 90 * s, height - 110 * s, 180 * s);
  g2.addColorStop(0, "rgba(245, 158, 11, 0.22)");
  g2.addColorStop(1, "rgba(250, 244, 234, 0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  // Crisp architectural 8-point starburst inside the breathing Coral Aura (non-spinning)
  ctx.save();
  ctx.translate(width - 96 * s, 108 * s);
  ctx.scale(1 + 0.06 * Math.sin(angle), 1 + 0.06 * Math.sin(angle));
  ctx.fillStyle = "#FFFFFF";
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -34 * s);
    ctx.lineTo(5 * s, -8 * s);
    ctx.lineTo(0, 0);
    ctx.lineTo(-5 * s, -8 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Top Minimal Micro-Brand
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#27272A";
  ctx.font = `700 ${Math.round(13 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(`Studio · ${config.yearTag}`, 40 * s, 50 * s);

  // Portrait + Editorial Left-Aligned Name Block
  drawAvatarDisc(
    ctx,
    98 * s,
    154 * s,
    54 * s,
    s,
    config.avatarImage,
    config.fullName,
    "#EA580C",
    "#F59E0B",
    "#FFFFFF",
    "#FFFFFF"
  );

  ctx.fillStyle = "#1A1918";
  ctx.font = `900 ${Math.round(34 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.fullName || "Creator", 40 * s, 258 * s, width - 80 * s);

  ctx.fillStyle = "#78716C";
  ctx.font = `500 ${Math.round(15 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.headline || config.handleText, 40 * s, 286 * s, width - 80 * s);

  drawRoundedRectPath(ctx, 40 * s, 304 * s, 188 * s, 26 * s, 13 * s);
  ctx.fillStyle = "rgba(234, 88, 12, 0.12)";
  ctx.fill();
  ctx.fillStyle = "#C2410C";
  ctx.font = `700 ${Math.round(11 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(config.creatorBadge, 134 * s, 317 * s);

  drawEditorialSlotsGrid(ctx, width, s, 356 * s, config.slots, phase, {
    tileBg: "rgba(255, 255, 255, 0.82)",
    tileBorder: "rgba(28, 25, 23, 0.14)",
    activeBorder: "#EA580C",
    valueColor: "#1A1918",
    labelColor: "#57534E",
    dotColorA: "#EA580C",
    dotColorB: "#F59E0B",
    radius: 16,
  });

  drawCardFooter(
    ctx,
    width,
    height,
    s,
    config,
    "rgba(28, 25, 23, 0.14)",
    "#1A1918",
    "#C2410C",
    "#57534E"
  );
}

function drawEspressoZineTemplate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: RewindCardRenderConfig,
  phase: number
): void {
  const s = width / 600;
  const angle = phase * Math.PI * 2;

  // Deep Matte Espresso / Charcoal Studio Surface (Zine. / luceforma aesthetic)
  ctx.fillStyle = "#261812";
  ctx.fillRect(0, 0, width, height);

  // Signature Four-Dot Matrix Accent in Top Right with Subtle Breathing Pulse
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const pulse = 0.65 + 0.35 * Math.sin(angle + r * 1.2 + c * 1.2);
      ctx.beginPath();
      ctx.arc(width - 68 * s + c * 20 * s, 44 * s + r * 20 * s, (4.5 + pulse * 1.8) * s, 0, Math.PI * 2);
      ctx.fillStyle = "#E7D5C0";
      ctx.globalAlpha = pulse;
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#D6C0AA";
  ctx.font = `700 ${Math.round(12 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText(`STUDIO EDITION · ${config.yearTag}`, 40 * s, 54 * s);

  drawAvatarDisc(
    ctx,
    width / 2,
    144 * s,
    58 * s,
    s,
    config.avatarImage,
    config.fullName,
    "#854D27",
    "#D6C0AA",
    "#E7D5C0",
    "#FFFFFF"
  );

  ctx.textAlign = "center";
  ctx.fillStyle = "#FBF8F3";
  ctx.font = `800 ${Math.round(32 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.fullName || "Creator", width / 2, 246 * s, width - 80 * s);

  ctx.fillStyle = "#D6C0AA";
  ctx.font = `500 ${Math.round(14 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.headline || config.handleText, width / 2, 274 * s, width - 90 * s);

  ctx.fillStyle = "rgba(231, 213, 192, 0.72)";
  ctx.font = `700 ${Math.round(11 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText(config.creatorBadge, width / 2, 304 * s);

  drawEditorialSlotsGrid(ctx, width, s, 344 * s, config.slots, phase, {
    tileBg: "rgba(251, 248, 243, 0.06)",
    tileBorder: "rgba(231, 213, 192, 0.22)",
    activeBorder: "#E7D5C0",
    valueColor: "#FBF8F3",
    labelColor: "#D6C0AA",
    dotColorA: "#E7D5C0",
    dotColorB: "#C2845A",
    radius: 12,
  });

  drawCardFooter(
    ctx,
    width,
    height,
    s,
    config,
    "rgba(231, 213, 192, 0.18)",
    "#FBF8F3",
    "#E7D5C0",
    "#D6C0AA"
  );
}

function drawTopographicCraftTemplate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: RewindCardRenderConfig,
  phase: number
): void {
  const s = width / 600;
  const angle = phase * Math.PI * 2;

  // Warm Cream Parchment Surface (Salford & Co. Topographic aesthetic)
  ctx.fillStyle = "#F6F1E7";
  ctx.fillRect(0, 0, width, height);

  // Seamlessly Drifting Organic Terracotta Topographic Contour Ribbons
  ctx.save();
  ctx.strokeStyle = "rgba(194, 89, 52, 0.24)";
  ctx.lineWidth = 1.6 * s;
  for (let band = 0; band < 10; band++) {
    ctx.beginPath();
    const baseY = (band * 86 - 40) * s;
    for (let x = 0; x <= width; x += 24 * s) {
      const wave =
        Math.sin((x / width) * Math.PI * 2.5 + band * 0.7 + angle) * 26 * s +
        Math.cos((x / width) * Math.PI * 1.4 - band * 0.5) * 14 * s;
      const y = baseY + wave;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Editorial Framed Header Box
  drawRoundedRectPath(ctx, 40 * s, 38 * s, 146 * s, 28 * s, 14 * s);
  ctx.fillStyle = "#231F1D";
  ctx.fill();
  ctx.fillStyle = "#F6F1E7";
  ctx.font = `800 ${Math.round(11 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(config.yearTag, 113 * s, 52 * s);

  drawRoundedRectPath(ctx, width - 228 * s, 38 * s, 188 * s, 28 * s, 14 * s);
  ctx.fillStyle = "rgba(194, 89, 52, 0.14)";
  ctx.fill();
  ctx.fillStyle = "#9A3412";
  ctx.fillText(config.creatorBadge, width - 134 * s, 52 * s);

  drawAvatarDisc(
    ctx,
    width / 2,
    158 * s,
    62 * s,
    s,
    config.avatarImage,
    config.fullName,
    "#C25934",
    "#231F1D",
    "#FFFFFF",
    "#FFFFFF"
  );

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#231F1D";
  ctx.font = `900 ${Math.round(32 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.fullName || "Creator", width / 2, 266 * s, width - 80 * s);

  ctx.fillStyle = "#78350F";
  ctx.font = `600 ${Math.round(14 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.headline || config.handleText, width / 2, 294 * s, width - 80 * s);

  drawEditorialSlotsGrid(ctx, width, s, 344 * s, config.slots, phase, {
    tileBg: "rgba(255, 255, 255, 0.88)",
    tileBorder: "rgba(194, 89, 52, 0.34)",
    activeBorder: "#C25934",
    valueColor: "#231F1D",
    labelColor: "#57534E",
    dotColorA: "#C25934",
    dotColorB: "#231F1D",
    radius: 14,
  });

  drawCardFooter(
    ctx,
    width,
    height,
    s,
    config,
    "rgba(35, 31, 29, 0.16)",
    "#231F1D",
    "#9A3412",
    "#57534E"
  );
}

function drawNoirMonolithTemplate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: RewindCardRenderConfig,
  phase: number
): void {
  const s = width / 600;
  const angle = phase * Math.PI * 2;

  // Matte Onyx Charcoal (Northside / Salford Monochrome aesthetic)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#101216");
  bg.addColorStop(1, "#1C1F26");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Oversized Subtle Geometric Watermark Monogram rotating gently behind
  ctx.save();
  ctx.translate(width - 70 * s, 165 * s);
  ctx.rotate(Math.sin(angle) * 0.06);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
  ctx.lineWidth = 28 * s;
  ctx.strokeRect(-110 * s, -110 * s, 220 * s, 220 * s);
  ctx.restore();

  // Tactile Shimmer Sheen Band
  const sheenX = ((phase + 0.2) % 1) * (width + 260 * s) - 130 * s;
  const sheen = ctx.createLinearGradient(sheenX - 90 * s, 0, sheenX + 90 * s, height);
  sheen.addColorStop(0, "transparent");
  sheen.addColorStop(0.5, "rgba(255, 255, 255, 0.05)");
  sheen.addColorStop(1, "transparent");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#94A3B8";
  ctx.font = `700 ${Math.round(12 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText(config.yearTag, 40 * s, 50 * s);

  ctx.textAlign = "right";
  ctx.fillText(config.creatorBadge, width - 40 * s, 50 * s);

  drawAvatarDisc(
    ctx,
    width / 2,
    158 * s,
    62 * s,
    s,
    config.avatarImage,
    config.fullName,
    "#334155",
    "#0F172A",
    "rgba(248, 250, 252, 0.72)",
    "#F8FAFC"
  );

  ctx.textAlign = "center";
  ctx.fillStyle = "#F8FAFC";
  ctx.font = `800 ${Math.round(31 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.fullName || "Creator", width / 2, 266 * s, width - 80 * s);

  ctx.fillStyle = "#94A3B8";
  ctx.font = `500 ${Math.round(14 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.headline || config.handleText, width / 2, 294 * s, width - 80 * s);

  drawEditorialSlotsGrid(ctx, width, s, 344 * s, config.slots, phase, {
    tileBg: "rgba(255, 255, 255, 0.035)",
    tileBorder: "rgba(255, 255, 255, 0.14)",
    activeBorder: "#E2E8F0",
    valueColor: "#FFFFFF",
    labelColor: "#94A3B8",
    dotColorA: "#E2E8F0",
    dotColorB: "#64748B",
    radius: 10,
  });

  drawCardFooter(
    ctx,
    width,
    height,
    s,
    config,
    "rgba(255, 255, 255, 0.12)",
    "#E2E8F0",
    "#94A3B8",
    "rgba(248, 250, 252, 0.65)"
  );
}

function drawGoldenNavyTemplate(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: RewindCardRenderConfig,
  phase: number
): void {
  const s = width / 600;
  const angle = phase * Math.PI * 2;

  // Deep Midnight Navy Surface (Borcelle Gold Petals aesthetic)
  ctx.fillStyle = "#0B133A";
  ctx.fillRect(0, 0, width, height);

  // Layered Warm Amber-Gold Geometric Petal Fan anchored Right Side
  ctx.save();
  ctx.translate(width, 200 * s);
  const petalAngles = [-0.85, -0.45, -0.05, 0.35];
  petalAngles.forEach((baseA, idx) => {
    const sway = Math.sin(angle + idx * 0.7) * 0.035;
    ctx.save();
    ctx.rotate(baseA + sway);
    const pGrad = ctx.createLinearGradient(-190 * s, 0, 0, 0);
    pGrad.addColorStop(0, idx % 2 === 0 ? "rgba(251, 191, 36, 0.92)" : "rgba(245, 158, 11, 0.85)");
    pGrad.addColorStop(1, "rgba(217, 119, 6, 0.35)");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-95 * s, -68 * s, -195 * s, 0);
    ctx.quadraticCurveTo(-95 * s, 68 * s, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#FDE68A";
  ctx.font = `800 ${Math.round(12 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.yearTag, 40 * s, 48 * s);

  drawAvatarDisc(
    ctx,
    102 * s,
    152 * s,
    58 * s,
    s,
    config.avatarImage,
    config.fullName,
    "#F59E0B",
    "#FDE047",
    "#FBBF24",
    "#0B133A"
  );

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(33 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.fullName || "Creator", 40 * s, 256 * s, width - 90 * s);

  ctx.fillStyle = "#FCD34D";
  ctx.font = `600 ${Math.round(14 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.headline || config.handleText, 40 * s, 284 * s, width - 90 * s);

  ctx.fillStyle = "rgba(253, 230, 138, 0.85)";
  ctx.font = `700 ${Math.round(11 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText(config.creatorBadge, 40 * s, 312 * s);

  drawEditorialSlotsGrid(ctx, width, s, 344 * s, config.slots, phase, {
    tileBg: "rgba(255, 255, 255, 0.065)",
    tileBorder: "rgba(251, 191, 36, 0.30)",
    activeBorder: "#FBBF24",
    valueColor: "#FFFFFF",
    labelColor: "#E2E8F0",
    dotColorA: "#FBBF24",
    dotColorB: "#38BDF8",
    radius: 16,
  });

  drawCardFooter(
    ctx,
    width,
    height,
    s,
    config,
    "rgba(251, 191, 36, 0.22)",
    "#FFFFFF",
    "#FCD34D",
    "rgba(255, 255, 255, 0.78)"
  );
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
  const tpl = config.templateId ?? "cosmic-bento";
  if (tpl === "swiss-editorial") {
    drawSwissEditorialTemplate(ctx, width, height, config, phase);
    return;
  }
  if (tpl === "warm-aura") {
    drawWarmAuraTemplate(ctx, width, height, config, phase);
    return;
  }
  if (tpl === "espresso-zine") {
    drawEspressoZineTemplate(ctx, width, height, config, phase);
    return;
  }
  if (tpl === "topographic-craft") {
    drawTopographicCraftTemplate(ctx, width, height, config, phase);
    return;
  }
  if (tpl === "noir-monolith") {
    drawNoirMonolithTemplate(ctx, width, height, config, phase);
    return;
  }
  if (tpl === "golden-navy") {
    drawGoldenNavyTemplate(ctx, width, height, config, phase);
    return;
  }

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

  // 2. Modern Graphic-Design Motion Backgrounds
  if (config.motionId === "orbital-aura") {
    // Layered flowing silk wave ribbons & studio atmospheric glow
    for (let w = 0; w < 3; w++) {
      ctx.save();
      const baseY = (110 + w * 140) * s;
      const waveShift = angle + w * 1.4;
      const grad = ctx.createLinearGradient(0, baseY - 70 * s, width, baseY + 120 * s);
      grad.addColorStop(0, "transparent");
      grad.addColorStop(0.35, w % 2 === 0 ? `${theme.primary}38` : `${theme.secondary}32`);
      grad.addColorStop(0.68, w % 2 === 0 ? `${theme.secondary}44` : `${theme.primary}2E`);
      grad.addColorStop(1, "transparent");

      ctx.beginPath();
      ctx.moveTo(0, baseY + Math.sin(waveShift) * 34 * s);
      ctx.bezierCurveTo(
        width * 0.33,
        baseY + Math.cos(waveShift + 0.8) * 62 * s,
        width * 0.66,
        baseY - Math.sin(waveShift + 1.5) * 58 * s,
        width,
        baseY + Math.cos(waveShift + 2.2) * 36 * s
      );
      ctx.lineTo(width, baseY + 120 * s + Math.sin(waveShift) * 24 * s);
      ctx.bezierCurveTo(
        width * 0.66,
        baseY + 85 * s - Math.sin(waveShift + 1.5) * 44 * s,
        width * 0.33,
        baseY + 130 * s + Math.cos(waveShift + 0.8) * 48 * s,
        0,
        baseY + 100 * s
      );
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }
  } else if (config.motionId === "constellation-pulse") {
    // Sleek overlapping geometric architectural facets & soft gradient planes
    const shift = Math.sin(angle) * 45 * s;
    for (let f = 0; f < 4; f++) {
      ctx.save();
      const fx = (-60 + f * 175) * s + shift * (f % 2 === 0 ? 1 : -1);
      const fy = (40 + (f % 2) * 180) * s;
      const fGrad = ctx.createLinearGradient(fx, fy, fx + 240 * s, fy + 380 * s);
      fGrad.addColorStop(0, f % 2 === 0 ? `${theme.primary}28` : `${theme.secondary}22`);
      fGrad.addColorStop(1, "transparent");
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 220 * s, fy + 90 * s);
      ctx.lineTo(fx + 140 * s, fy + 390 * s);
      ctx.lineTo(fx - 40 * s, fy + 300 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Multi-beam studio prism sweep
    const sweepOffset = Math.sin(angle) * 95 * s;
    const gPrism = ctx.createLinearGradient(0, sweepOffset, width, height - sweepOffset);
    gPrism.addColorStop(0, "transparent");
    gPrism.addColorStop(0.32, `${theme.primary}44`);
    gPrism.addColorStop(0.55, `${theme.secondary}3C`);
    gPrism.addColorStop(1, "transparent");
    ctx.fillStyle = gPrism;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle precision outer glass frame
  drawRoundedRectPath(ctx, 18 * s, 18 * s, width - 36 * s, height - 36 * s, 26 * s);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 1.5 * s;
  ctx.stroke();

  // 3. Minimal Center Portrait with Soft Luminous Ambient Glow (Zero cheap circle rotation)
  const avatarX = width / 2;
  const avatarY = 148 * s;
  const avatarR = 88 * s;

  const haloGrad = ctx.createRadialGradient(
    avatarX,
    avatarY,
    avatarR * 0.7,
    avatarX,
    avatarY,
    avatarR + 58 * s
  );
  haloGrad.addColorStop(0, `${theme.secondary}55`);
  haloGrad.addColorStop(0.55, `${theme.primary}28`);
  haloGrad.addColorStop(1, "transparent");
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR + 58 * s, 0, tau);
  ctx.fill();

  drawAvatarDisc(
    ctx,
    avatarX,
    avatarY,
    avatarR,
    s,
    config.avatarImage,
    config.fullName,
    theme.primary,
    theme.secondary,
    "rgba(255, 255, 255, 0.92)",
    "#FFFFFF"
  );

  // 4. Clean Wordmark + Compact Year Pill right below portrait
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 ${Math.round(36 * s)}px system-ui, -apple-system, sans-serif`;
  const leftWord = "LinkedIn ";
  const leftW = ctx.measureText(leftWord).width;
  ctx.font = `italic 600 ${Math.round(38 * s)}px Georgia, "Times New Roman", serif`;
  const rightWord = "Rewind";
  const rightW = ctx.measureText(rightWord).width;
  const totalWordW = leftW + rightW;
  const startWordX = width / 2 - totalWordW / 2;

  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(36 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(leftWord, startWordX, 294 * s);

  ctx.fillStyle = theme.secondary;
  ctx.font = `italic 600 ${Math.round(38 * s)}px Georgia, "Times New Roman", serif`;
  ctx.fillText(rightWord, startWordX + leftW, 294 * s);

  // Crisp compact >_ 2026 pill badge
  const pillW = 148 * s;
  const pillH = 28 * s;
  drawRoundedRectPath(ctx, width / 2 - pillW / 2, 312 * s, pillW, pillH, 8 * s);
  ctx.fillStyle = theme.primary;
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.round(12 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText(`>_ ${config.yearTag}`, width / 2, 326 * s);

  // 5. High-Impact Open 2x2 Glowing Stat Typography Grid (Clean, Zero Heavy Box Clutter)
  const colCenters = [width * 0.28, width * 0.72];
  const rowBaselines = [440 * s, 578 * s];
  const activePulseFloat = (phase * 4) % 4;

  config.slots.slice(0, 4).forEach((slot, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = colCenters[col];
    const baseY = rowBaselines[row];

    const d = Math.min(Math.abs(activePulseFloat - idx), 4 - Math.abs(activePulseFloat - idx));
    const glowStrength = Math.max(0, 1 - d);

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.shadowColor = theme.primary;
    ctx.shadowBlur = (14 + glowStrength * 20) * s;
    ctx.fillStyle = idx === Math.floor(activePulseFloat) ? "#FFFFFF" : theme.accentText;
    ctx.font = `900 ${Math.round(58 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(slot.value || "0", cx, baseY, width * 0.40);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "rgba(255, 255, 255, 0.90)";
    ctx.font = `600 ${Math.round(16 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(slot.label, cx, baseY + 28 * s, width * 0.40);
  });

  // 6. Minimal Bottom Name + Date Row + Centered Link
  const footerBaseline = 686 * s;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 ${Math.round(14.5 * s)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(config.fullName || "Creator", 40 * s, footerBaseline, width - 270 * s);

  ctx.textAlign = "right";
  ctx.fillStyle = theme.accentText;
  ctx.font = `700 ${Math.round(12.5 * s)}px ui-monospace, SFMono-Regular, monospace`;
  ctx.fillText(config.dateRangeLabel, width - 40 * s, footerBaseline, 200 * s);

  if (config.showCreditLink) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.font = `600 ${Math.round(12 * s)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText("Make yours at webhurry.com/linkedin-rewind", width / 2, height - 22 * s);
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
