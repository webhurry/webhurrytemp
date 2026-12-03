import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

const logoDataUri = `data:image/png;base64,${fs
  .readFileSync(path.join(process.cwd(), "public/logo/logo-icon-64.png"))
  .toString("base64")}`;

export default function OpenGraphImage() {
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
          background: "linear-gradient(135deg, #073BFA 0%, #087BFA 55%, #24B5F4 100%)",
          color: "#FFFFFF",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <img src={logoDataUri} alt="" width={60} height={60} />
          <span style={{ fontSize: "36px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Webhurry
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
          <div style={{ fontSize: "58px", fontWeight: 800, lineHeight: 1.12, letterSpacing: "-0.03em" }}>
            Everything you need for your documents.
          </div>
          <div style={{ fontSize: "28px", opacity: 0.92, lineHeight: 1.35 }}>
            Free, fast, simple and private. PDF, image, OCR &amp; Indian exam utilities right in your browser.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "24px",
            fontSize: "20px",
            fontWeight: 600,
            opacity: 0.95,
          }}
        >
          <span>India&apos;s Fastest Tool</span>
          <span>•</span>
          <span>No Sign-Up</span>
          <span>•</span>
          <span>100% Private on Your Device</span>
        </div>
      </div>
    ),
    size
  );
}
