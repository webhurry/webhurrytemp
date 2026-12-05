export type DriveTargetKind = "folder" | "file" | "doc" | "sheet" | "slide";

export interface ParsedDriveTarget {
  kind: DriveTargetKind;
  id: string;
  cleanUrl: string;
  downloadUrl: string;
}

export interface DriveEntry {
  id: string;
  title: string;
  kind: DriveTargetKind;
  viewUrl: string;
  downloadUrl: string;
  lastModified?: string;
  folderPath?: string;
  sizeBytes?: number;
}

export interface RankedDriveEntry extends DriveEntry {
  score: number;
  matchLabel: "Exact Match" | "Close Match" | "Fuzzy Match" | "Listed";
}

const DRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,128}$/;

/**
 * Validates and parses a user-supplied Google Drive / Google Docs URL into a canonical target.
 * Strictly allows only `drive.google.com` or `docs.google.com` HTTPS URLs (or raw Drive IDs)
 * so the server route cannot be misused for SSRF against arbitrary hosts.
 */
export function parseGoogleDriveUrl(rawInput: string): ParsedDriveTarget {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error("Please paste a public Google Drive folder or file link.");
  }

  // Raw Google Drive folder/file ID shorthand
  if (DRIVE_ID_RE.test(trimmed)) {
    return {
      kind: "folder",
      id: trimmed,
      cleanUrl: `https://drive.google.com/drive/folders/${trimmed}`,
      downloadUrl: `https://drive.google.com/drive/folders/${trimmed}`,
    };
  }

  let parsedUrl: URL;
  try {
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsedUrl = new URL(withScheme);
  } catch {
    throw new Error("Invalid link format. Paste a link starting with https://drive.google.com/...");
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  if (hostname !== "drive.google.com" && hostname !== "docs.google.com") {
    throw new Error(
      "Only public Google Drive links (drive.google.com or docs.google.com) are supported."
    );
  }

  const pathname = parsedUrl.pathname;

  // Folder URLs: /drive/folders/<ID> or /drive/u/0/folders/<ID>
  const folderMatch = pathname.match(/\/drive(?:\/u\/\d+)?\/folders\/([a-zA-Z0-9_-]{10,128})/);
  if (folderMatch) {
    const id = folderMatch[1];
    return {
      kind: "folder",
      id,
      cleanUrl: `https://drive.google.com/drive/folders/${id}`,
      downloadUrl: `https://drive.google.com/drive/folders/${id}`,
    };
  }

  // Direct file URLs: /file/d/<ID>
  const fileMatch = pathname.match(/\/file(?:\/u\/\d+)?\/d\/([a-zA-Z0-9_-]{10,128})/);
  if (fileMatch) {
    const id = fileMatch[1];
    return {
      kind: "file",
      id,
      cleanUrl: `https://drive.google.com/file/d/${id}/view`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
    };
  }

  // Google Docs / Sheets / Slides URLs
  const docsMatch = pathname.match(
    /\/(document|spreadsheets|presentation)(?:\/u\/\d+)?\/d\/([a-zA-Z0-9_-]{10,128})/
  );
  if (docsMatch && hostname === "docs.google.com") {
    const docType = docsMatch[1];
    const id = docsMatch[2];
    if (docType === "document") {
      return {
        kind: "doc",
        id,
        cleanUrl: `https://docs.google.com/document/d/${id}/view`,
        downloadUrl: `https://docs.google.com/document/d/${id}/export?format=pdf`,
      };
    }
    if (docType === "spreadsheets") {
      return {
        kind: "sheet",
        id,
        cleanUrl: `https://docs.google.com/spreadsheets/d/${id}/view`,
        downloadUrl: `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`,
      };
    }
    return {
      kind: "slide",
      id,
      cleanUrl: `https://docs.google.com/presentation/d/${id}/view`,
      downloadUrl: `https://docs.google.com/presentation/d/${id}/export?format=pdf`,
    };
  }

  // Query param fallback: /embeddedfolderview?id=<ID>, /open?id=<ID>, /uc?id=<ID>
  const queryId = parsedUrl.searchParams.get("id")?.trim();
  if (queryId && DRIVE_ID_RE.test(queryId)) {
    if (pathname.includes("/uc")) {
      return {
        kind: "file",
        id: queryId,
        cleanUrl: `https://drive.google.com/file/d/${queryId}/view`,
        downloadUrl: `https://drive.google.com/uc?export=download&id=${queryId}`,
      };
    }
    return {
      kind: "folder",
      id: queryId,
      cleanUrl: `https://drive.google.com/drive/folders/${queryId}`,
      downloadUrl: `https://drive.google.com/drive/folders/${queryId}`,
    };
  }

  throw new Error(
    "Could not find a Google Drive folder or file ID in that link. Check that you copied the full share link."
  );
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ""));
}

export function buildDriveDownloadUrl(kind: DriveTargetKind, id: string): string {
  if (kind === "folder") return `https://drive.google.com/drive/folders/${id}`;
  if (kind === "doc") return `https://docs.google.com/document/d/${id}/export?format=pdf`;
  if (kind === "sheet") return `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`;
  if (kind === "slide") return `https://docs.google.com/presentation/d/${id}/export?format=pdf`;
  return `https://drive.google.com/uc?export=download&id=${id}`;
}

export function buildDriveViewUrl(kind: DriveTargetKind, id: string): string {
  if (kind === "folder") return `https://drive.google.com/drive/folders/${id}`;
  if (kind === "doc") return `https://docs.google.com/document/d/${id}/view`;
  if (kind === "sheet") return `https://docs.google.com/spreadsheets/d/${id}/view`;
  if (kind === "slide") return `https://docs.google.com/presentation/d/${id}/view`;
  return `https://drive.google.com/file/d/${id}/view`;
}

/**
 * Checks whether a Drive HTML response indicates a login gate or restricted access.
 */
export function detectPrivateOrBlockedDriveHtml(html: string, finalUrl?: string): boolean {
  if (finalUrl && /accounts\.google\.com/i.test(finalUrl)) {
    return true;
  }
  const hasSignInTitle = /<title[^>]*>[^<]*(Sign in|Google Accounts|Access denied|You need permission)[^<]*<\/title>/i.test(
    html
  );
  const hasAccessPrompt =
    /You need permission|Request access|Sign in to continue to Google Drive/i.test(html) &&
    !/flip-entry/i.test(html);
  return hasSignInTitle || hasAccessPrompt;
}

/**
 * Extracts entries from Google Drive's public `embeddedfolderview` HTML response.
 */
export function parseEmbeddedFolderHtml(html: string, folderPath?: string): DriveEntry[] {
  const entries: DriveEntry[] = [];
  const seenIds = new Set<string>();

  // Strategy 1: Standard `flip-entry` blocks inside embeddedfolderview
  const entryRe = /<div\b[^>]*class="[^"]*flip-entry[^"]*"[^>]*id="entry-([a-zA-Z0-9_-]{10,128})"[^>]*>([\s\S]*?)(?=<div\b[^>]*id="entry-|<\/body>|$)/gi;
  let match: RegExpExecArray | null;

  while ((match = entryRe.exec(html)) !== null) {
    const id = match[1];
    const block = match[2];
    if (!id || seenIds.has(id)) continue;

    const titleMatch = block.match(/class="[^"]*flip-entry-title[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const linkMatch = block.match(/<a\b[^>]*href="([^"]+)"[^>]*>/i);
    const modMatch = block.match(/class="[^"]*flip-entry-last-modified[^"]*"[^>]*>([\s\S]*?)<\/div>/i);

    const href = linkMatch ? decodeHtmlEntities(linkMatch[1]) : "";
    let kind: DriveTargetKind = "file";
    if (/\/folders\//i.test(href)) kind = "folder";
    else if (/docs\.google\.com\/document\//i.test(href)) kind = "doc";
    else if (/docs\.google\.com\/spreadsheets\//i.test(href)) kind = "sheet";
    else if (/docs\.google\.com\/presentation\//i.test(href)) kind = "slide";

    const rawTitle = titleMatch ? stripTags(titleMatch[1]) : "";
    const title = rawTitle || (kind === "folder" ? `Folder (${id.slice(0, 8)})` : `File (${id.slice(0, 8)})`);
    const lastModified = modMatch ? stripTags(modMatch[1]) : undefined;

    seenIds.add(id);
    entries.push({
      id,
      title,
      kind,
      viewUrl: href.startsWith("https://") ? href : buildDriveViewUrl(kind, id),
      downloadUrl: buildDriveDownloadUrl(kind, id),
      lastModified: lastModified || undefined,
      folderPath,
    });
  }

  // Strategy 2: Anchor fallback if alternate HTML layout appears
  if (entries.length === 0) {
    const anchorRe =
      /<a\b[^>]*href="(https:\/\/(?:drive|docs)\.google\.com\/(?:file\/d|drive(?:\/u\/\d+)?\/folders|document\/d|spreadsheets\/d|presentation\/d)\/([a-zA-Z0-9_-]{10,128})[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
    while ((match = anchorRe.exec(html)) !== null) {
      const href = decodeHtmlEntities(match[1]);
      const id = match[2];
      const text = stripTags(match[3]);
      if (!id || seenIds.has(id)) continue;

      let kind: DriveTargetKind = "file";
      if (/\/folders\//i.test(href)) kind = "folder";
      else if (/\/document\//i.test(href)) kind = "doc";
      else if (/\/spreadsheets\//i.test(href)) kind = "sheet";
      else if (/\/presentation\//i.test(href)) kind = "slide";

      seenIds.add(id);
      entries.push({
        id,
        title: text || `Item (${id.slice(0, 8)})`,
        kind,
        viewUrl: href,
        downloadUrl: buildDriveDownloadUrl(kind, id),
        folderPath,
      });
    }
  }

  return entries;
}

function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[_\-.,/\\()+]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function fuzzyTokenMatchScore(queryToken: string, titleTokens: string[]): number {
  let best = 0;
  for (const word of titleTokens) {
    if (word === queryToken) return 30;
    if (word.startsWith(queryToken)) {
      best = Math.max(best, 22);
      continue;
    }
    if (word.includes(queryToken)) {
      best = Math.max(best, 16);
      continue;
    }
    // Tolerance for small spelling typos (1 char for short words, up to 2 for longer words)
    const maxDist = queryToken.length >= 6 ? 2 : queryToken.length >= 3 ? 1 : 0;
    if (maxDist > 0 && Math.abs(word.length - queryToken.length) <= maxDist + 2) {
      const dist = levenshteinDistance(queryToken, word);
      if (dist <= maxDist) {
        best = Math.max(best, Math.max(8, 18 - dist * 5));
      }
    }
  }
  return best;
}

/**
 * Ranks public Google Drive entries by closest match against a user query
 * (supporting name fragments, out-of-order tokens, roll numbers, and minor spelling typos).
 */
export function rankDriveEntries(entries: DriveEntry[], query: string): RankedDriveEntry[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) {
    return entries.map((entry) => ({
      ...entry,
      score: 1,
      matchLabel: "Listed",
    }));
  }

  const queryTokens = normalizedQuery.split(" ").filter(Boolean);
  const compactQuery = normalizedQuery.replace(/\s+/g, "");

  const scored: RankedDriveEntry[] = [];

  for (const entry of entries) {
    const rawLower = entry.title.toLowerCase();
    const normTitle = normalizeSearchText(entry.title);
    const normNoExt = normTitle.replace(/\s+[a-z0-9]{2,5}$/, "");
    const titleTokens = normTitle.split(" ").filter(Boolean);
    const compactTitle = normTitle.replace(/\s+/g, "");

    let score = 0;
    let matchLabel: RankedDriveEntry["matchLabel"] = "Fuzzy Match";

    if (rawLower === query.trim().toLowerCase() || normNoExt === normalizedQuery) {
      score += 140;
      matchLabel = "Exact Match";
    } else if (normTitle.startsWith(normalizedQuery)) {
      score += 105;
      matchLabel = "Exact Match";
    } else if (normTitle.includes(normalizedQuery) || compactTitle.includes(compactQuery)) {
      score += 85;
      matchLabel = "Close Match";
    }

    // Token-by-token evaluation (supports "Rahul Verma" matching "Verma_Rahul_2026.pdf")
    let matchedTokenCount = 0;
    let tokenScoreSum = 0;
    for (const qTok of queryTokens) {
      const tokScore = fuzzyTokenMatchScore(qTok, titleTokens);
      if (tokScore > 0) {
        matchedTokenCount++;
        tokenScoreSum += tokScore;
      }
    }

    if (matchedTokenCount === queryTokens.length && queryTokens.length > 0) {
      score += 45 + tokenScoreSum;
      if (matchLabel === "Fuzzy Match" && tokenScoreSum >= queryTokens.length * 22) {
        matchLabel = "Close Match";
      }
    } else if (matchedTokenCount > 0) {
      score += tokenScoreSum;
    }

    // Include folderPath hits with lower weight so subfolder name searches work too
    if (entry.folderPath) {
      const normPath = normalizeSearchText(entry.folderPath);
      if (normPath.includes(normalizedQuery)) {
        score += 18;
      }
    }

    if (score > 0) {
      scored.push({
        ...entry,
        score,
        matchLabel,
      });
    }
  }

  return scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.title.localeCompare(b.title);
  });
}
