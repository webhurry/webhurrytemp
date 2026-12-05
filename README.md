# Webhurry

**Tagline:** *"Everything you need for your documents. Free, fast, simple and private."*

Webhurry is a client-side-first, no-login PDF, image, OCR, and Indian document utility platform built with Next.js (App Router), TypeScript, Tailwind CSS, `@cantoo/pdf-lib`, `pdfjs-dist`, `Tesseract.js`, `heic2any`, and `JSZip`.

---

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Quality & Test Commands

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript check
npm test            # Vitest unit + component tests
npm run build       # Production Next.js SSG/App Router build
npm run test:e2e    # Playwright E2E + axe-core accessibility tests (desktop & mobile)
```

---

## Environment Variables (Optional)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for `sitemap.xml`, `robots.txt`, and OG tags (defaults to `https://webhurry.com`) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Optional GA4 measurement ID (anonymous aggregate tool events only) |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Optional Google Search Console verification meta tag token |
| `NEXT_PUBLIC_ADSENSE_CLIENT_ID` | Optional Google AdSense publisher ID (`ca-pub-...`) |
| `NEXT_PUBLIC_ADSENSE_SLOT_ID` | Optional default AdSense ad slot ID |
| `GOOGLE_DRIVE_API_KEY` | Optional server-side Google Drive v3 key for large 500+ file public Drive folders |

---

## Deploying

Deploy directly to Vercel, Netlify, or any Node-compatible static+SSR host:

```bash
npm run build
npm run start
```

---

## Architecture & Adding a New Tool

Webhurry is driven by a single typed registry at `lib/tool-registry.ts` (split cleanly by category inside `lib/registry/`):

1. **Add pure processing logic** in `lib/processors/` (no React imports) and write unit tests in `__tests__/unit/`.
2. **Add the tool entry** to the appropriate category array in `lib/registry/` (`pdf-tools.ts`, `convert-tools.ts`, `image-tools.ts`, or `indian-tools.ts`) with unique `slug`, `seoTitle`, `seoDescription`, `privacyNote`, `howToSteps`, `faqs`, and `relatedSlugs`.
3. **Wire or add an interaction workspace** in `components/workspaces/` and register its `interactionMode` in `components/workspaces/ToolWorkspaceRouter.tsx`.
4. **Build & test**: `npm run build` automatically statically generates the new tool page, adds it to `sitemap.xml`, creates its OG image, and wires it into search autocomplete and related tools.

---

## Honest Technical Disclosures

- **Zero-upload client-side tools:** Every tool currently published runs in browser memory using WebAssembly, Web Workers, and Canvas/PDF engines.
- **Omitted Office ↔ PDF conversions:** Word, Excel, and PowerPoint conversions are intentionally omitted because full-fidelity conversion requires a server-side engine (such as LibreOffice) rather than pure browser JS.
- **Visual Signature Placement:** `Sign PDF` embeds a visual signature graphic only and is explicitly labeled as not being a PKI cryptographic or Aadhaar eSign digital signature.
- **No SEO ranking guarantees:** Webhurry implements technical SEO best practices (SSG, structured data, unique metadata, Core Web Vitals optimization), while actual search rankings depend on external factors like domain authority, backlinks, and competition.
