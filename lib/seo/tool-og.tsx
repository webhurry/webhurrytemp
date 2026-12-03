/* eslint-disable @next/next/no-img-element */
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { CATEGORIES } from "@/lib/tool-registry";
import type { ToolDefinition } from "@/lib/tool-types";

export const TOOL_OG_SIZE = {
  width: 1200,
  height: 630,
};

const logoDataUri = `data:image/png;base64,${fs
  .readFileSync(path.join(process.cwd(), "public/logo/logo-icon-64.png"))
  .toString("base64")}`;

export function renderToolOpenGraphImage(tool?: ToolDefinition) {
  const title = tool?.name ?? "Document Tool";
  const subtitle = tool?.shortDescription ?? "Free, fast, private document tool right on your device.";
  const catLabel = tool ? CATEGORIES[tool.category].name : "Webhurry Tools";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #073BFA 0%, #087BFA 60%, #24B5F4 100%)",
          color: "#FFFFFF",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <img src={logoDataUri} alt="" width={54} height={54} />
            <span style={{ fontSize: "32px", fontWeight: 700 }}>Webhurry</span>
          </div>
          <div
            style={{
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(255,255,255,0.18)",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            {catLabel}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "980px" }}>
          <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
          <div style={{ fontSize: "28px", opacity: 0.92, lineHeight: 1.35 }}>{subtitle}</div>
        </div>

        <div style={{ display: "flex", gap: "20px", fontSize: "20px", fontWeight: 600 }}>
          <span>India&apos;s Fastest Tool</span>
          <span>•</span>
          <span>Stays on Your Device</span>
          <span>•</span>
          <span>Free Forever</span>
        </div>
      </div>
    ),
    TOOL_OG_SIZE
  );
}
