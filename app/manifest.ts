import type { MetadataRoute } from "next";

/**
 * Progressive Web App Manifest enabling native installation on Android, iOS,
 * macOS, Windows, and ChromeOS, plus OS-level "Open with Webhurry" file handling
 * and Android/mobile Share Target support routing straight into Universal File Opener.
 */
export default function manifest(): MetadataRoute.Manifest & {
  file_handlers?: Array<{
    action: string;
    accept: Record<string, string[]>;
  }>;
  share_target?: {
    action: string;
    method: string;
    enctype: string;
    params: {
      title?: string;
      text?: string;
      url?: string;
      files?: Array<{ name: string; accept: string[] }>;
    };
  };
  display_override?: string[];
} {
  return {
    name: "Webhurry — Universal File Opener & PDF Tools",
    short_name: "Webhurry",
    description:
      "Open PPT, PPTX, PDF, Word, Excel, Images, Audio, Video & ZIP offline or on-device with 54+ free privacy-first tools — zero sign-up.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    categories: ["productivity", "utilities", "education", "business"],
    icons: [
      {
        src: "/logo/logo-icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/logo/logo-icon-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/logo/logo-icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/logo/logo-icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Universal File Opener",
        short_name: "Open File",
        description: "Open PPT, Word, Excel, PDF, Images or ZIP in-app",
        url: "/file-opener",
      },
      {
        name: "Merge PDF",
        short_name: "Merge PDF",
        description: "Combine PDFs without losing quality",
        url: "/merge-pdf",
      },
      {
        name: "Remove Background",
        short_name: "Remove BG",
        description: "AI background remover with face lock",
        url: "/remove-background",
      },
      {
        name: "LinkedIn Rewind 2026",
        short_name: "LinkedIn Rewind",
        description: "Generate animated LinkedIn recap GIF",
        url: "/linkedin-rewind",
      },
    ],
    file_handlers: [
      {
        action: "/file-opener",
        accept: {
          "application/pdf": [".pdf"],
          "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
          "application/vnd.ms-powerpoint": [".ppt"],
          "application/vnd.oasis.opendocument.presentation": [".odp"],
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
          "application/msword": [".doc"],
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
          "application/vnd.ms-excel": [".xls"],
          "text/csv": [".csv"],
          "image/png": [".png"],
          "image/jpeg": [".jpg", ".jpeg"],
          "image/webp": [".webp"],
          "image/gif": [".gif"],
          "image/svg+xml": [".svg"],
          "audio/mpeg": [".mp3"],
          "audio/wav": [".wav"],
          "video/mp4": [".mp4"],
          "video/webm": [".webm"],
          "application/zip": [".zip"],
          "text/plain": [".txt", ".md", ".log", ".json", ".xml", ".html"],
        },
      },
    ],
    share_target: {
      action: "/file-opener",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "title",
        text: "text",
        url: "url",
        files: [
          {
            name: "shared_files",
            accept: ["*/*"],
          },
        ],
      },
    },
  };
}
