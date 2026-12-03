# Webhurry — Master Development Skill

> **Purpose of this document:** This is the authoritative engineering and design specification for building **Webhurry**, a free, privacy-first, browser-based PDF/image/document utility platform. Any AI coding agent or developer should be able to read this file and build the product correctly without additional clarification. Where a capability cannot be honestly delivered in a pure client-side architecture, this document says so explicitly rather than inventing a fake feature.

---

## 1. Project Overview

**Name:** Webhurry
**Category:** Free online PDF, image, and document utility platform.
**Tagline:** "Everything you need for your documents. Free, fast, simple and private."
**Competitive set:** iLovePDF, Smallpdf, PDF24 Tools, Adobe Acrobat Online, Sejda — studied for UX patterns and tool breadth, never copied visually or structurally.

**What makes Webhurry different:**
- Client-side-first processing — files are not uploaded unless a tool technically requires it, and that requirement is disclosed on the tool page.
- A workflow builder that chains tools (e.g., Images → Arrange → Page Numbers → Compress → Download) without bouncing the user across unrelated pages.
- A dedicated Indian-documents category (passport photo, signature resize, exam-form PDFs, Hindi OCR).
- SEO treated as core architecture, not an afterthought.

---

## 2. Product Vision

Webhurry should feel like a premium global SaaS product that happens to be free, not a free utility website that happens to look decent. Every decision — visual, technical, or monetization-related — is filtered through three questions:

1. Does this make the user's task faster and clearer?
2. Does this respect the user's files and privacy?
3. Is this something we can actually build and sustain with a frontend-first architecture?

If a feature fails any of these, cut it or redesign it. Do not ship a control, badge, or claim that doesn't correspond to real behavior (e.g., never show a "100% private" badge on a tool that uploads files to a server).

---

## 3. Brand Identity

**Positioning statement:** "Everything you need for your documents. Free, fast, simple and private."

**Logo:** The uploaded Webhurry logo is the single source of truth for shape, proportion, and color. Do not recolor, distort, or redraw it. Export the following variants before implementation:
- Full horizontal lockup (header, light background)
- Icon-only mark (favicon, mobile nav collapsed state, app icon)
- Reversed/white version (dark navy backgrounds, footer)
- Monochrome navy version (print/legal documents, watermark previews)

**Voice and tone:** Clear, confident, helpful, never cutesy or jargon-heavy. Copy should read like a precise product engineer wrote it, not a marketer. Example — good: "Compress PDF files in your browser. Nothing is uploaded." Example — avoid: "Supercharge your PDFs with our magical compression engine!"

### 3.1 Color System

These are the official initial design tokens, derived from the Webhurry logo. Validate exact hex values against the logo file before final lock, but treat this palette as binding in the meantime.

| Token | Hex | Usage |
|---|---|---|
| `--color-electric-blue` | `#087BFA` | Primary actions, primary buttons, active states, links |
| `--color-sky-cyan` | `#24B5F4` | Secondary accents, hover highlights, gradient end-stop |
| `--color-royal-blue` | `#073BFA` | Gradient start-stop, deep accents, pressed states |
| `--color-white` | `#FFFFFF` | Base surface |
| `--color-navy` | `#101C35` | Primary text, headings, dark surfaces |
| `--color-bg-light` | `#F3F8FF` | Page background, section alternation |
| `--color-border-soft` | `#DCEBFF` | Card borders, dividers, input borders |
| `--color-text-muted` | `#64748B` | Secondary text, captions, helper text |
| `--color-success` | `#16A34A` | Success states only |
| `--color-error` | `#DC2626` | Error states only |
| `--color-warning` | `#D97706` | Warning states only |

**Rules:**
- No red, orange, or purple as *brand* colors. They exist only as functional status colors (error, warning).
- Gradients (`royal-blue → electric-blue`, `electric-blue → sky-cyan`) are reserved for hero sections, primary CTA highlights, the workflow builder's active path, and brand moments. Never apply gradients to body backgrounds, cards, or more than one element per viewport at a time.
- Shadows are soft and restrained: `box-shadow: 0 1px 2px rgba(16,28,53,0.04), 0 4px 12px rgba(16,28,53,0.06);` — never heavy drop shadows or neumorphism.
- Corner radius scale: `4px` (inputs/chips), `8px` (buttons), `12px` (cards), `20px` (hero panels/modals).

### 3.2 Typography

- Primary typeface: a modern geometric/grotesque sans (e.g., Inter or Manrope) loaded via self-hosted woff2 or Google Fonts with `font-display: swap`.
- Type scale (desktop): H1 40–48px / H2 32px / H3 24px / H4 20px / Body 16px / Small 14px / Caption 12px. Scale down ~15–20% on mobile.
- Line height: 1.5 for body, 1.2 for headings. Font weight for headings: 600–700; body: 400–500.

---

## 4. Design System & UI/UX Guidelines

This is the **highest-priority requirement** of the entire project. A generic AI-dashboard look is a failed deliverable.

### 4.1 Core principles
- One consistent component library, not ad-hoc styling per page.
- Visual hierarchy driven by type scale and spacing, not color noise.
- Every interactive element has distinct default, hover, active, focus, and disabled states.
- Motion is subtle: 150–250ms ease-out transitions for hover/press; no bouncy or decorative animation. Respect `prefers-reduced-motion`.
- Every destructive or irreversible action (delete page, overwrite file) requires explicit confirmation.

### 4.2 Component inventory (build once, reuse everywhere)
`Button` (primary/secondary/ghost/destructive), `IconButton`, `Card`, `ToolCard`, `UploadDropzone`, `FileThumbnail`, `FileList`, `ProgressBar`, `ProgressRing`, `Toast/Notification`, `Modal`, `Tooltip`, `Breadcrumbs`, `Tabs`, `Accordion` (for FAQs), `Badge` (e.g., "No upload required"), `SearchBar`, `CategoryNav`, `StepIndicator` (for workflow builder), `ComparisonStat` (before/after file size), `EmptyState`, `ErrorState`.

### 4.3 Homepage specification
1. Header: logo, primary nav (PDF Tools, Convert, Image Tools, Document Tools, Indian Docs, All Tools), language switcher, no login wall.
2. Hero with prominent search bar: *"What would you like to do with your document?"* — autocomplete against the tool registry (see §8.2).
3. Popular Tools grid (data-driven, not hardcoded) — top 8–12 by usage.
4. Category sections: PDF Tools, PDF Conversion, Image Tools, Document Tools, Indian Document Utilities — each a horizontally scrollable or grid row of `ToolCard`s with icon, name, one-line description.
5. Privacy & security band: plain-language explanation of what happens locally vs. server-side, linked to the Privacy Policy.
6. "Recently used tools" — powered by `localStorage`, never server-tracked, hidden entirely for first-time visitors (no empty state guilt-tripping).
7. Feature highlights (workflow builder, batch processing, no watermark).
8. Tutorials/guides teaser linking to a `/guides` content hub (SEO asset, see §9).
9. FAQ accordion (schema-markup eligible, see §9.5).
10. Footer: sitemap-style links by category, legal links (Privacy, Terms, Cookies), social profiles, language selector, "Made for [region]" trust signals.

### 4.4 Tool page specification (template, not identical layout)
Every tool page is generated from a shared **layout shell** but the **interaction zone** is tool-specific — never force a one-size-fits-all uploader onto a tool that needs a different interaction (e.g., Merge needs multi-file reordering; Crop needs a canvas with drag handles; Protect PDF needs a password form, not a slider).

Standard shell sections, in order:
1. Breadcrumb (Home / Category / Tool)
2. H1 + one-sentence explanation
3. Interaction zone (upload → tool-specific controls → primary action → progress → result)
4. File-size / page-count / before-after comparison where relevant
5. Privacy note specific to that tool ("Processed entirely in your browser" or "This tool requires server processing because X — see details")
6. How-to steps (numbered, 3–6 steps)
7. Supported formats / limits
8. FAQs specific to the tool
9. Related tools (3–6, algorithmically related by category/co-usage)

### 4.5 Responsive rules
- Breakpoints: `mobile ≤640px`, `tablet 641–1024px`, `laptop 1025–1440px`, `desktop >1440px`.
- Mobile uploader uses full-width tap targets (min 44×44px), bottom-sheet style action bar instead of desktop sidebar controls.
- Never just scale down the desktop grid — redesign dense multi-column controls (e.g., page reorder grids) as vertical, swipeable, or paginated on mobile.

---

## 5. Technology Stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Next.js (App Router), React, TypeScript | SSR/SSG for SEO, file-based routing fits one-URL-per-tool model |
| Styling | Tailwind CSS + CSS variables for the design tokens in §3.1 | Fast, constrained, themeable |
| PDF rendering/manipulation | `pdf-lib` (create/edit/merge/split/watermark/metadata), `PDF.js` (render/preview/text extraction) | Both are mature, browser-safe, actively maintained |
| OCR | `Tesseract.js` (WASM) | Only in-browser viable OCR option; support English + Hindi trained data |
| Archive handling | `JSZip` | Batch download as .zip |
| Image processing | Canvas API / OffscreenCanvas, `browser-image-compression` or custom canvas pipeline | Resize/compress/convert without upload |
| Office conversions (Word/Excel/PPT → PDF, PDF → Word/Excel/PPT) | **Flag as server-dependent** — see §5.1 | No reliable, license-clean, fully client-side engine exists for high-fidelity Office format conversion |
| Heavy compute | Web Workers (and WASM where applicable) | Keep main thread responsive during compression/OCR |
| State | React Query/local component state; `localStorage` for recents/preferences only | No server session needed for anonymous use |
| Hosting | Vercel/Netlify or equivalent static+SSR host | Matches Next.js SSG/ISR model |
| Optional backend (only where disclosed) | Minimal serverless functions (e.g., Node + LibreOffice headless, or a vetted conversion API) | Used only for the tools in §5.1, never silently |

### 5.1 Honest technical limitations (must be surfaced in UI, not hidden)
- **Office ↔ PDF conversions** (Word/Excel/PowerPoint to/from PDF) cannot be done with full fidelity purely in-browser. Webhurry will either (a) clearly label these as "Processed securely on our server, then deleted immediately" with a real, time-boxed deletion policy, or (b) omit the tool until a compliant solution exists. Never silently route files through a server while a "100% private" badge is shown elsewhere on the same page.
- **Cryptographically verifiable digital signatures** (PKI-based) are out of scope for a pure client tool; Webhurry supports **visual signature placement** only and must label it as such, not as a legal e-signature.
- **PDF repair** is best-effort: some corrupted PDFs cannot be recovered client-side. Say so plainly rather than promising a fix.
- **Redaction** must actually delete the underlying content stream and any associated text/image objects — not merely draw a black box over the rendered page. If true content removal cannot be guaranteed for a given PDF structure, the tool must refuse and explain, rather than produce a falsely "redacted" file.

---

## 6. Architecture

### 6.1 Processing model
- **Default:** 100% client-side. File never leaves the browser. Use Web Workers for compression, OCR, and merge/split to avoid blocking the UI thread.
- **Exception path:** Only the tools listed in §5.1(a). These must show an explicit, specific disclosure before upload (not a generic privacy statement) and must not retain files beyond the processing window.
- Large files: before processing, estimate memory needs and warn the user if a file is likely to exceed safe browser memory limits, rather than silently failing or crashing the tab.

### 6.2 Folder structure (indicative)
```
/app
  /(marketing)/page.tsx                # Homepage
  /(marketing)/guides/[slug]/page.tsx  # SEO content hub
  /tools/[category]/[tool]/page.tsx    # Tool pages (SSG/ISR)
  /workflow/page.tsx                   # Workflow builder
/components
  /ui/           # Button, Card, Modal, etc. (design system primitives)
  /tools/        # ToolCard, UploadDropzone, FileThumbnail, ProgressRing...
  /layout/       # Header, Footer, Breadcrumbs, CategoryNav
/lib
  /processors/   # pdf/, image/, ocr/ — pure functions, no React
  /workers/      # Web Worker entry files
  /seo/          # metadata builders, structured data builders
  /tool-registry.ts   # Single source of truth: tool metadata, routes, categories
/content
  /guides/*.mdx
  /faq/*.json
/public
  /logo/...
```

### 6.3 Tool registry
A single typed registry (`tool-registry.ts`) drives homepage sections, nav, search autocomplete, sitemap generation, and related-tool recommendations. Every tool is one entry: `{ slug, name, category, shortDescription, icon, isClientSide, relatedSlugs[] }`. Never hardcode tool lists in multiple places.

---

## 7. Tool Catalog

### 7.1 PDF Organization
Merge, Split, Compress, Rotate, Reorder pages, Delete pages, Extract pages, Duplicate pages, Crop, Resize, Add page numbers, Add watermark, Flatten, Repair (best-effort).

### 7.2 PDF Conversion
PDF→JPG/PNG/WebP/Text/HTML; JPG/PNG/WebP/HEIC→PDF; Text→PDF (all client-side).
Word↔PDF, Excel↔PDF, PowerPoint↔PDF (server-assisted, disclosed per §5.1).

### 7.3 PDF Security & Analysis
Protect (password, client-side encryption via `pdf-lib`), Unlock (only when user supplies the correct existing password — never a bypass tool), metadata viewer/editor, PDF health checker (structure validation), genuine redaction (§5.1), page counter, file-size/dimensions analyzer, font checker, searchable-text checker, scanned-document detector.

### 7.4 Image Tools
Image→PDF (single/batch), PDF→Image, JPG/PNG compressor, WebP/HEIC converter, resizer, cropper, format converter, batch image→PDF. Background removal is listed only if a genuinely workable client-side model/library is integrated; otherwise omitted rather than faked.

### 7.5 Indian Document Utilities
Passport photo resizer (configurable presets: passport, PAN, visa — user-editable dimensions, not hardcoded assumptions about every government form), signature resizer, image size reducer to target KB, PDF size reducer to target size, photo+signature merger, multi-certificate-to-one-PDF, exam application PDF maker, Hindi image-to-text OCR, Hindi PDF text extraction. Architecture supports adding more Indian languages via pluggable Tesseract language packs.

---

## 8. Unique Product Features

1. **Workflow Builder** — chain tools (e.g., Images → Arrange → Page Numbers → Compress → Download) in one guided flow with a `StepIndicator`; intermediate files stay in memory, never round-tripped through downloads between steps.
2. **Batch processing** — multi-file queue with per-file progress and a single zip download via JSZip.
3. **Drag-and-drop page organizer** — thumbnail grid with reorder, delete, rotate per page.
4. **PDF health checker** — structural validation, flags corruption/scanned-only/missing fonts.
5. **Smart compression presets** — "Web," "Print," "Email attachment (≤10MB)" style named targets instead of raw sliders only.
6. **Recently used / related tools** — localStorage-based, no server tracking.
7. **File preview before and after** processing.
8. **Privacy-first indicators** — a `Badge` component shown only when true for that specific tool.
9. **Multi-language UI** — English/Hindi at launch, i18n architecture ready for more.

---

## 9. SEO Standards

- **Rendering:** SSG/ISR for every tool and guide page via Next.js — no client-only rendering of primary content.
- **Metadata:** unique `<title>` and meta description per tool, generated from the tool registry, never duplicated templates with only the tool name swapped in a generic sentence.
- **URLs:** descriptive, lowercase, hyphenated (`/tools/pdf/compress-pdf`), with canonical tags on every page.
- **Sitemap/robots:** auto-generated `sitemap.xml` from the tool registry + content hub; `robots.txt` allowing all tool/guide pages, disallowing any internal/debug routes.
- **Structured data:** `SoftwareApplication` or `HowTo` schema only where the content genuinely matches the schema's required fields — never implemented speculatively.
- **Content quality bar:** every tool page needs genuinely useful, non-duplicated explanation and FAQ content (§4.4). No programmatically spun "thin" pages targeting keyword variants with no real differentiation.
- **Performance:** target Core Web Vitals in the "Good" band (LCP <2.5s, CLS <0.1, INP <200ms) — code-split per route, lazy-load heavy processing libraries only when a tool is opened.
- **Analytics:** integrate Google Search Console (ownership verification) and GA4, with event tracking scoped to anonymous, aggregate usage — never tied to file contents.
- **Never promise rankings or guaranteed indexing** in any user-facing or internal copy.

---

## 10. Advertising & Monetization Standards

- Primary model: Google AdSense.
- Ads must be visually and structurally distinct from functional UI — never styled to resemble buttons, download links, or upload zones.
- No ad placement adjacent to or overlapping the primary action button, upload dropzone, or download button.
- No ad-triggered layout shift during processing (reserve ad slot space to protect CLS).
- Ad density capped per page (e.g., no more than one ad unit above the interaction zone, one below).
- Core tool functionality must never be gated behind an ad interaction or forced wait.

---

## 11. Privacy, Security & Compliance

- Default posture: files processed in-memory in the browser and discarded on navigation/refresh; never persisted to disk or sent to a server unless the tool is in the disclosed exception list (§5.1).
- Explicit file-type/magic-byte validation before processing, not just extension checks.
- Strict Content Security Policy; dependencies pinned and regularly updated; no `eval`/unsafe-inline where avoidable.
- Legal pages required: Privacy Policy, Cookie Policy, Terms & Conditions — drafted to reflect actual technical behavior (no boilerplate claims), covering applicable Indian data-protection law (DPDP Act) and GDPR for EU visitors, plus AdSense policy compliance.
- Any server-assisted tool must state retention period and deletion method in plain language on that tool's page, not only in the Privacy Policy.

---

## 12. Accessibility Standards

- WCAG 2.1 AA target: color contrast ≥4.5:1 for body text, visible focus states on every interactive element, full keyboard operability (including the page-reorder grid and workflow builder), semantic HTML landmarks, ARIA labels on icon-only controls, `prefers-reduced-motion` respected.
- Every async action (upload, processing, success, error) must have a screen-reader-announced status update, not just a visual spinner.

---

## 13. Performance Standards

- Route-level code splitting; processing libraries (`pdf-lib`, `Tesseract.js`, etc.) loaded dynamically only on the tool pages that need them.
- Web Workers for any operation likely to exceed ~50ms on the main thread.
- Font subsetting and `font-display: swap`.
- Image assets served in modern formats (WebP/AVIF) with responsive `srcset`.
- Explicit memory cleanup (revoke object URLs, terminate workers) after each operation.

---

## 14. Testing Strategy

- Unit tests for all pure processing functions in `/lib/processors` (merge logic, compression math, OCR wrappers) using representative and edge-case files (corrupted PDF, password-protected PDF, 0-byte file, oversized file).
- Component tests for shared UI primitives (`Button`, `UploadDropzone`, `ProgressBar`) covering all interaction states.
- End-to-end tests (Playwright/Cypress) for at least one full flow per tool category plus the full workflow builder path, across desktop and mobile viewports.
- Visual regression testing on the design-system components to prevent silent drift from the brand spec in §3–4.
- Accessibility testing (axe-core) as a CI gate.

---

## 15. Deployment & Maintenance

- CI pipeline: lint → typecheck → unit/component tests → build → Lighthouse/axe checks → deploy to preview → manual/automated e2e on preview → promote to production.
- ISR revalidation schedule for guide/content pages; tool pages rebuilt on registry changes.
- Dependency audit cadence (monthly) for the processing libraries given their security-sensitive role (parsing untrusted files).
- Error monitoring (e.g., Sentry) scoped to never log file contents or filenames with potentially sensitive data.

---

## 16. Development Workflow & Definition of Done

**Workflow:** feature branch → implement per this spec → self-review against the checklist below → PR → CI gates pass → design/UX review against §3–4 → merge.

**Definition of Done for any new tool page:**
- [ ] Registered in `tool-registry.ts` with correct category and metadata
- [ ] Follows the tool-page shell (§4.4) with a genuinely tool-specific interaction zone
- [ ] Uses only design-system components/tokens (no one-off colors or shadows)
- [ ] Discloses accurately whether processing is client-side or server-assisted
- [ ] Has unique, real SEO metadata, how-to steps, and FAQ content
- [ ] Passes accessibility checks (contrast, keyboard, screen reader status)
- [ ] Handles empty/error/oversized-file states with clear messaging
- [ ] Works correctly on mobile, tablet, and desktop breakpoints
- [ ] Has at least baseline unit/e2e test coverage
- [ ] No fabricated claims (fidelity, privacy, legal validity) beyond what's implemented

---

## 17. Quality Guardrails (read before building anything)

- Every advertised tool must actually work end-to-end — no placeholder "coming soon" tools presented as live.
- Never claim full-fidelity conversion, unlimited file size, or guaranteed privacy where the architecture can't back it up.
- Don't copy iLovePDF/Smallpdf/PDF24/Adobe/Sejda's visual design, icon sets, or page structure — use them only for UX pattern research.
- Don't generate thin, duplicate, or templated-only content for SEO volume.
- Keep the brand palette in §3.1 consistent on every single page — no unauthorized color introductions.
