# Webhurry — Full Build Prompt for AI Coding Agents

> Paste this entire prompt into your AI coding agent (Claude Code, Cursor, etc.) as the project brief. It assumes `skill.md` (the master spec) is available in the repo root as supporting reference — point the agent to it for deep detail on any section below.

---

## Role

Act as a senior full-stack engineer, UI/UX designer, SEO architect, and QA lead. Build **Webhurry**, a free, no-login, privacy-first, browser-based PDF/image/document utility platform, to a production-ready standard — fully coded, tested, SEO-optimized, and AdSense-ready.

Reference **iLovePDF** for UX and information-architecture patterns (navigation, tool-page flow, homepage structure) — study its usability, do not copy its visuals, copy, or code.

---

## Non-Negotiable Product Requirements

1. **No sign-in, no accounts, no mandatory registration — ever.** Every tool must be usable anonymously, first visit, zero friction.
2. **No user data storage.** Files are processed in the browser and never persisted to a server or database. If a specific tool truly cannot be done client-side (e.g., Word/PPT/Excel ↔ PDF), clearly disclose this on that tool's page, process the file transiently, delete it immediately after conversion, and never log, cache, or retain it. Default assumption for every other tool: 100% client-side processing.
3. **World-class UI/UX**, mobile and desktop both treated as primary platforms — not desktop-first-then-shrunk. Design quality must match or beat iLovePDF/Smallpdf.
4. **SEO is a top business priority.** Every tool page must be built to rank — unique content, correct technical SEO, fast Core Web Vitals, and clean indexability. (See SEO section — be realistic: no tool can "guarantee" #1 ranking; the goal is to engineer every controllable ranking factor correctly and let organic authority build over time.)
5. **AdSense-compatible from day one** — clean ad slots that never interfere with usability or violate AdSense policies.
6. **Fully tested** — unit, component, end-to-end, accessibility, and performance tests, wired into CI.

---

## 1. Tech Stack (use this unless you have a clearly superior justified alternative)

- **Framework:** Next.js (App Router) + React + TypeScript — enables SSG/ISR for SEO on every tool page.
- **Styling:** Tailwind CSS with the design tokens defined below as CSS variables.
- **PDF engine:** `pdf-lib` (merge/split/compress/watermark/metadata/page ops) + `PDF.js` (rendering/preview/text extraction).
- **OCR:** `Tesseract.js` (WASM), English + Hindi language packs.
- **Images:** Canvas API / OffscreenCanvas for resize, crop, compress, format conversion.
- **Archives:** `JSZip` for batch downloads.
- **Heavy compute:** Web Workers for anything that could block the main thread (compression, OCR, large merges).
- **Office format conversions** (Word/Excel/PPT ↔ PDF): flag as the one category requiring minimal, disclosed, transient server-side processing (e.g., a serverless function using a vetted conversion library) — never silently route files through a server elsewhere.
- **Hosting:** Vercel (or equivalent) for SSG/ISR + serverless functions.
- **Testing:** Vitest/Jest (unit), React Testing Library (component), Playwright (e2e), axe-core (accessibility), Lighthouse CI (performance).
- **Analytics:** Google Analytics 4 + Google Search Console, scoped to anonymous aggregate usage only — never tied to file content or filenames.

---

## 2. Brand & Design System

**Tagline:** "Everything you need for your documents. Free, fast, simple and private."

**Color tokens (do not deviate without explicit approval):**
```css
--color-electric-blue: #087BFA;   /* primary actions, links, active states */
--color-sky-cyan: #24B5F4;        /* secondary accents, hover highlights */
--color-royal-blue: #073BFA;      /* gradient start, pressed states */
--color-white: #FFFFFF;
--color-navy: #101C35;            /* headings, primary text */
--color-bg-light: #F3F8FF;        /* page background */
--color-border-soft: #DCEBFF;     /* borders, dividers */
--color-text-muted: #64748B;      /* secondary text */
--color-success: #16A34A;
--color-error: #DC2626;
--color-warning: #D97706;
```

**Rules:**
- No red/orange/purple as brand colors — reserved strictly for success/error/warning states.
- Gradients (`royal-blue → electric-blue`, `electric-blue → sky-cyan`) only for hero sections, primary CTA emphasis, and the workflow builder's active path — never more than one gradient moment per screen.
- Soft shadows only: `0 1px 2px rgba(16,28,53,0.04), 0 4px 12px rgba(16,28,53,0.06)`.
- Corner radii: 4px (inputs/chips), 8px (buttons), 12px (cards), 20px (hero/modals).
- Typography: a modern geometric sans (Inter or Manrope), self-hosted woff2, `font-display: swap`. H1 40–48px / H2 32px / H3 24px / Body 16px, scaled down ~15–20% on mobile.
- Motion: 150–250ms ease-out only, respect `prefers-reduced-motion`. No bounce/decorative animation.
- Build one shared component library (`Button`, `Card`, `ToolCard`, `UploadDropzone`, `FileThumbnail`, `ProgressBar`/`ProgressRing`, `Toast`, `Modal`, `Tooltip`, `Breadcrumbs`, `Tabs`, `Accordion`, `Badge`, `SearchBar`, `StepIndicator`, `ComparisonStat`, `EmptyState`, `ErrorState`) — every page reuses these, nothing is styled one-off.

---

## 3. Site Structure

### Homepage
- Header: logo, nav (PDF Tools / Convert / Image Tools / Document Tools / Indian Docs / All Tools), language switcher — no login button anywhere.
- Hero search bar: "What would you like to do with your document?" with live autocomplete against the full tool registry.
- Popular Tools grid, then category sections (PDF Tools, PDF Conversion, Image Tools, Document Tools, Indian Document Utilities).
- Privacy & security band explaining exactly what's local vs. server-assisted, in plain language.
- "Recently used tools" via `localStorage` only (never server-tracked), hidden for first-time visitors.
- Feature highlights, guides/tutorials teaser, FAQ accordion, full footer (sitemap links, legal pages, socials).

### Tool pages (one per tool, SSG/ISR, unique URL like `/tools/pdf/compress-pdf`)
Shared shell, tool-specific interaction zone:
1. Breadcrumb → H1 → one-line explanation
2. Upload/interaction zone built for *that specific tool's* interaction model (don't force a generic slider UI onto a tool that needs page reordering or a password field)
3. Primary action → progress state → success/error state → download
4. Before/after comparison where relevant (file size, page count)
5. Tool-specific privacy note
6. Numbered how-to steps
7. Supported formats & limits
8. Tool-specific FAQs
9. Related tools (3–6)

### Workflow Builder
A guided multi-step flow (e.g., Upload Images → Arrange Pages → Add Page Numbers → Compress → Download) using a `StepIndicator`, keeping files in memory between steps — no forced re-downloads/re-uploads mid-flow.

---

## 4. Tool Catalog to Implement

**PDF organization:** Merge, Split, Compress, Rotate, Reorder, Delete pages, Extract pages, Duplicate pages, Crop, Resize, Add page numbers, Add watermark, Flatten, Repair (best-effort, disclosed as such).

**PDF conversion (client-side):** PDF→JPG/PNG/WebP/Text/HTML, JPG/PNG/WebP/HEIC→PDF, Text→PDF.
**PDF conversion (server-assisted, disclosed):** Word/Excel/PowerPoint ↔ PDF.

**PDF security & analysis:** Protect (password), Unlock (only with correct existing password), metadata viewer/editor, health checker, genuine redaction (actually strips content — never just a visual black box), page counter, size/dimensions analyzer, font checker, searchable-text checker, scanned-document detector.

**Image tools:** Image→PDF (single/batch), PDF→Image, JPG/PNG compressor, WebP/HEIC converter, resizer, cropper, format converter.

**Indian document utilities:** Passport/visa/PAN photo resizer (user-editable dimensions, not one-size-fits-all), signature resizer, image-size-to-target-KB reducer, PDF-size-to-target reducer, photo+signature merger, multi-certificate-to-one-PDF, exam-form PDF maker, Hindi image-to-text OCR, Hindi PDF text extraction.

**Do not advertise any tool that isn't fully functional.** If something can't be built reliably client-side and you haven't implemented the disclosed server-assisted path, omit it rather than faking it.

---

## 5. SEO & Indexing — Build This Correctly, Not Just "Add Meta Tags"

- SSG/ISR for every tool and guide page — no critical content behind client-only rendering.
- Unique `<title>` + meta description per tool, generated programmatically from a central tool registry (never duplicate templated copy with just the name swapped).
- Clean, descriptive, hyphenated URLs; canonical tags on every page.
- Auto-generated `sitemap.xml` and `robots.txt` from the tool registry.
- Breadcrumbs with `BreadcrumbList` structured data.
- `SoftwareApplication`/`HowTo`/`FAQPage` structured data — only where the page content genuinely satisfies the schema (no speculative markup).
- Open Graph + Twitter Card metadata, unique per page, with real preview images.
- Proper heading hierarchy (one H1 per page, logical H2/H3 nesting).
- Core Web Vitals targets: LCP < 2.5s, CLS < 0.1, INP < 200ms — achieved via code-splitting, lazy-loaded processing libraries (only load `pdf-lib`/`Tesseract.js` on the page that needs them), optimized fonts/images.
- Mobile-first indexing compatibility — mobile layout must contain the same crawlable content as desktop.
- Internal linking via the "Related tools" module on every page, driven by the tool registry, not manual hardcoding.
- Google Search Console + GA4 wired in at launch.
- Build a `/guides` content hub with genuinely useful, non-duplicated long-form content (how to compress a PDF for email, how to convert scanned documents to text, etc.) to earn topical authority — no thin/spun pages.
- **Be explicit in all documentation and copy:** no tool, technique, or configuration can guarantee a #1 Google ranking or guaranteed indexing. This prompt's goal is to engineer every controllable technical and content factor correctly; ranking position depends on factors outside the codebase (competition, backlinks, time, Google's algorithm).

---

## 6. AdSense & Monetization Standards

- Ad units visually and structurally distinct from any functional control — never styled to resemble a button, download link, or upload zone.
- No ad placed adjacent to or overlapping the upload dropzone, primary action button, or download button.
- Reserve ad slot space up front to avoid layout shift (protects CLS and prevents accidental clicks).
- Cap ad density (e.g., max one unit above the interaction zone, one below, per tool page).
- Never gate core functionality behind an ad view or forced wait.
- Build with AdSense's content and placement policies in mind from the first commit — not retrofitted later.

---

## 7. Privacy, Security & Legal

- No accounts, no login, no personal data collection required to use any tool.
- Strict client-side file-type/magic-byte validation before processing.
- Explicit memory cleanup (revoke object URLs, terminate Web Workers) after every operation.
- Content Security Policy configured; dependencies pinned and kept current (these libraries parse untrusted files — treat them as a security-sensitive surface).
- Real, accurate Privacy Policy, Cookie Policy, and Terms & Conditions reflecting actual technical behavior — including a precise, honest statement for any server-assisted tool (what's sent, how long it's retained, exactly when and how it's deleted).
- Cover applicable Indian data-protection law (DPDP Act) and GDPR for EU visitors, and AdSense's own policy requirements.
- For redaction: physically strip the underlying content/text objects, not just overlay a black rectangle.
- For "unlock PDF": only remove protection when the user supplies the correct existing password — never build a bypass/cracking tool.
- For signatures: clearly label visual signature placement as such — never imply legal, cryptographically verifiable e-signature status unless that is actually implemented.

---

## 8. Accessibility

- WCAG 2.1 AA minimum: ≥4.5:1 text contrast, visible focus states on every control, full keyboard operability (including page-reorder grids and the workflow builder), semantic landmarks, ARIA labels on icon-only buttons, `prefers-reduced-motion` support.
- Every async state (uploading, processing, success, error) must be announced to screen readers, not just shown visually.

---

## 9. Testing Requirements (build this in from the start, not at the end)

- **Unit tests** for every pure processing function (merge, compress, resize, OCR wrapper) covering edge cases: corrupted PDF, password-protected PDF, zero-byte file, oversized file, unsupported format.
- **Component tests** for all shared UI primitives covering every interaction state (default/hover/active/disabled/error).
- **End-to-end tests** (Playwright) for at least one full user flow per tool category, plus the complete workflow-builder path, run against both desktop and mobile viewports.
- **Visual regression tests** on the design-system components to catch drift from the brand spec.
- **Accessibility tests** (axe-core) as a required CI gate — build fails if violations are introduced.
- **Performance budget tests** (Lighthouse CI) enforced in CI with thresholds matching the Core Web Vitals targets above.
- CI pipeline: lint → typecheck → unit/component tests → build → Lighthouse/axe checks → deploy preview → e2e on preview → promote to production.

---

## 10. Definition of Done — apply to every single tool before marking it complete

- [ ] Registered correctly in the central tool registry (category, metadata, related tools)
- [ ] Built on the shared tool-page shell with a genuinely tool-specific interaction zone
- [ ] Uses only design-system tokens/components — no one-off colors, shadows, or layouts
- [ ] Accurately discloses whether processing is client-side or server-assisted, and what happens to the file either way
- [ ] Has unique SEO metadata, real how-to content, and real FAQs (no templated filler)
- [ ] Passes accessibility checks (contrast, keyboard nav, screen-reader status announcements)
- [ ] Has clear, friendly empty/error/oversized-file states
- [ ] Verified on mobile, tablet, and desktop breakpoints
- [ ] Covered by unit and e2e tests
- [ ] Makes no fabricated claims about fidelity, privacy, or legal validity beyond what's actually implemented

---

## 11. Deliverables Expected From the Agent

1. Full working Next.js codebase implementing the architecture, design system, and tool catalog above.
2. Central `tool-registry.ts` driving navigation, search, sitemap, and related-tool logic.
3. Complete test suite (unit, component, e2e, accessibility, performance) wired into CI.
4. SEO assets: sitemap.xml, robots.txt, structured data, metadata generation pipeline.
5. Privacy Policy, Cookie Policy, Terms & Conditions pages reflecting real technical behavior.
6. A short `README.md` explaining how to run, test, and deploy the project, plus how to add a new tool to the registry.
7. A brief report at the end listing: which tools are fully client-side, which are server-assisted (and why), and any feature from this prompt that was deliberately omitted because it couldn't be built honestly — with the reasoning.

**Build it exactly to this standard. Do not cut corners on testing, accessibility, or honesty about technical limitations to hit a faster timeline — flag trade-offs instead of hiding them.**
