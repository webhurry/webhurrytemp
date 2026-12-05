import { NextResponse } from "next/server";
import {
  buildDriveDownloadUrl,
  buildDriveViewUrl,
  detectPrivateOrBlockedDriveHtml,
  parseEmbeddedFolderHtml,
  parseGoogleDriveUrl,
  type DriveEntry,
  type DriveTargetKind,
} from "@/lib/drive-search";

const MAX_SUBFOLDERS = 8;
const FETCH_TIMEOUT_MS = 12_000;

interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  webContentLink?: string;
}

function mapMimeToKind(mimeType: string): DriveTargetKind {
  if (mimeType === "application/vnd.google-apps.folder") return "folder";
  if (mimeType === "application/vnd.google-apps.document") return "doc";
  if (mimeType === "application/vnd.google-apps.spreadsheet") return "sheet";
  if (mimeType === "application/vnd.google-apps.presentation") return "slide";
  return "file";
}

async function fetchFolderViaApiKey(
  folderId: string,
  apiKey: string,
  folderPath?: string
): Promise<DriveEntry[] | null> {
  const results: DriveEntry[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 4; page++) {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false`,
      fields: "nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,webContentLink)",
      pageSize: "500",
      supportsAllDrives: "true",
      includeItemsFromAllDrives: "true",
      key: apiKey,
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!res.ok) {
      if (res.status === 403 || res.status === 404) {
        return null;
      }
      return null;
    }

    const data = (await res.json()) as { nextPageToken?: string; files?: DriveApiFile[] };
    for (const file of data.files ?? []) {
      const kind = mapMimeToKind(file.mimeType);
      results.push({
        id: file.id,
        title: file.name,
        kind,
        viewUrl: file.webViewLink ?? buildDriveViewUrl(kind, file.id),
        downloadUrl: file.webContentLink ?? buildDriveDownloadUrl(kind, file.id),
        lastModified: file.modifiedTime ? file.modifiedTime.slice(0, 10) : undefined,
        sizeBytes: file.size ? Number.parseInt(file.size, 10) : undefined,
        folderPath,
      });
    }

    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return results;
}

async function fetchPublicEmbeddedFolder(
  folderId: string,
  folderPath?: string
): Promise<{ entries: DriveEntry[]; isPrivate: boolean }> {
  const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; WebhurryDriveSearch/1.0; +https://webhurry.com/drive-search)",
      Accept: "text/html,application/xhtml+xml",
    },
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (res.status === 401 || res.status === 403) {
    return { entries: [], isPrivate: true };
  }
  if (!res.ok) {
    throw new Error(`Google Drive returned status ${res.status}. Make sure the folder link exists and is public.`);
  }

  const html = await res.text();
  if (detectPrivateOrBlockedDriveHtml(html, res.url)) {
    return { entries: [], isPrivate: true };
  }

  return {
    entries: parseEmbeddedFolderHtml(html, folderPath),
    isPrivate: false,
  };
}

export async function POST(request: Request) {
  let body: { url?: unknown; includeSubfolders?: unknown };
  try {
    body = (await request.json()) as { url?: unknown; includeSubfolders?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawUrl = typeof body.url === "string" ? body.url : "";
  const includeSubfolders = Boolean(body.includeSubfolders);

  let target;
  try {
    target = parseGoogleDriveUrl(rawUrl);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid Google Drive URL." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  // If user pasted a direct file/doc/sheet link instead of a folder, return downloadable item immediately
  if (target.kind !== "folder") {
    const singleEntry: DriveEntry = {
      id: target.id,
      title: `Shared Google ${target.kind === "file" ? "File" : target.kind.toUpperCase()} (${target.id.slice(0, 8)})`,
      kind: target.kind,
      viewUrl: target.cleanUrl,
      downloadUrl: target.downloadUrl,
    };
    return NextResponse.json(
      {
        folderId: target.id,
        kind: "single",
        entries: [singleEntry],
        scannedSubfolders: 0,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
    let topEntries: DriveEntry[] | null = null;

    if (apiKey) {
      topEntries = await fetchFolderViaApiKey(target.id, apiKey);
    }

    if (topEntries === null) {
      const publicResult = await fetchPublicEmbeddedFolder(target.id);
      if (publicResult.isPrivate) {
        return NextResponse.json(
          {
            error:
              "This Google Drive folder is private or requires sign-in. Ask the owner to set access to 'Anyone with the link can view'.",
          },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        );
      }
      topEntries = publicResult.entries;
    }

    const allEntries: DriveEntry[] = [...topEntries];
    let scannedSubfolders = 0;

    if (includeSubfolders) {
      const childFolders = topEntries
        .filter((item) => item.kind === "folder")
        .slice(0, MAX_SUBFOLDERS);

      if (childFolders.length > 0) {
        const subResults = await Promise.allSettled(
          childFolders.map(async (sub) => {
            if (apiKey) {
              const apiItems = await fetchFolderViaApiKey(sub.id, apiKey, sub.title);
              if (apiItems) return apiItems;
            }
            const res = await fetchPublicEmbeddedFolder(sub.id, sub.title);
            return res.isPrivate ? [] : res.entries;
          })
        );

        for (const result of subResults) {
          if (result.status === "fulfilled") {
            scannedSubfolders++;
            allEntries.push(...result.value);
          }
        }
      }
    }

    return NextResponse.json(
      {
        folderId: target.id,
        kind: "folder",
        entries: allEntries,
        scannedSubfolders,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not read that Google Drive folder right now. Please check your connection and confirm the folder is shared publicly.",
      },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
