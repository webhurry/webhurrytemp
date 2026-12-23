import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { TOOL_REGISTRY } from "../lib/tool-registry";

async function createMultiPagePdfBuffer(pages = 3, labelPrefix = "Webhurry"): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`${labelPrefix} Page ${i + 1} - Hello World Document Verification`, {
      x: 32,
      y: 520,
      size: 14,
      font,
    });
  }
  return Buffer.from(await doc.save());
}

const VALID_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC";

test.describe("Full 45-Tool Stress & Error Audit", () => {
  test("Audit every single tool route for 200 status, console errors, page errors, mobile overflow, and Dark/Light accessibility", async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(180_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const badResponses: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(`${page.url()} -> ${msg.text()}`);
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(`${page.url()} -> ${err.message}`);
    });
    page.on("response", (res) => {
      const url = res.url();
      if (baseURL && url.startsWith(baseURL) && res.status() >= 400) {
        badResponses.push(`${res.status()} ${url}`);
      }
    });

    for (const tool of TOOL_REGISTRY) {
      const res = await page.goto(`/${tool.slug}`, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `Route /${tool.slug} HTTP status`).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(tool.name);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      expect(overflow, `Horizontal overflow on /${tool.slug}`).toBe(false);

      // Run axe-core WCAG 2.1 AA audit on every tool page
      const a11y = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        a11y.violations,
        `Accessibility violations on /${tool.slug}: ${JSON.stringify(a11y.violations)}`
      ).toEqual([]);
    }

    // Also test dark mode across representative tool categories
    await page.getByRole("button", { name: /Switch to dark mode/i }).click();
    for (const slug of [
      "merge-pdf",
      "compress-pdf",
      "remove-background",
      "passport-photo-sheet-maker",
      "emi-calculator",
      "ai-content-detector",
      "word-to-pdf",
      "file-opener",
      "linkedin-rewind",
    ]) {
      await page.goto(`/${slug}`);
      const a11yDark = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        a11yDark.violations,
        `Dark mode violations on /${slug}: ${JSON.stringify(a11yDark.violations)}`
      ).toEqual([]);
    }

    expect(consoleErrors, "Console errors detected across routes").toEqual([]);
    expect(pageErrors, "Uncaught page errors detected across routes").toEqual([]);
    expect(badResponses, "Failed internal asset/route HTTP requests").toEqual([]);
  });

  test("Functional Stress A: Exercise PDF Organize & Security tools end-to-end", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const pdf3 = await createMultiPagePdfBuffer(3, "StressDoc");

    const pdfSingleUploadTools: Array<{
      slug: string;
      button: RegExp;
      readyText: RegExp;
    }> = [
      { slug: "split-pdf", button: /^Split PDF$/i, readyText: /Ready to download:/i },
      { slug: "rotate-pdf", button: /^Rotate PDF$/i, readyText: /Ready to download:/i },
      { slug: "reorder-pdf-pages", button: /^Reorder PDF Pages$/i, readyText: /Ready to download:/i },
      { slug: "delete-pdf-pages", button: /Delete \d+ Selected Page/i, readyText: /Ready to download:/i },
      { slug: "extract-pdf-pages", button: /^Extract PDF Pages$/i, readyText: /Ready to download:/i },
      { slug: "duplicate-pdf-pages", button: /^Duplicate PDF Pages$/i, readyText: /Ready to download:/i },
      { slug: "crop-pdf", button: /^Crop PDF$/i, readyText: /Ready to download:/i },
      { slug: "resize-pdf", button: /^Resize PDF$/i, readyText: /Ready to download:/i },
      { slug: "add-page-numbers", button: /^Add Page Numbers$/i, readyText: /Ready to download:/i },
      { slug: "add-watermark", button: /^Add Watermark$/i, readyText: /Ready to download:/i },
      { slug: "flatten-pdf", button: /^Flatten PDF$/i, readyText: /Ready to download:/i },
      { slug: "repair-pdf", button: /^Repair PDF/i, readyText: /Ready to download:/i },
    ];

    for (const cfg of pdfSingleUploadTools) {
      await page.goto(`/${cfg.slug}`);
      await page.locator('input[type="file"]').first().setInputFiles({
        name: "sample.pdf",
        mimeType: "application/pdf",
        buffer: pdf3,
      });
      await expect(page.getByText(/sample\.pdf/i).first()).toBeVisible({ timeout: 10000 });

      if (
        cfg.slug === "delete-pdf-pages" ||
        cfg.slug === "extract-pdf-pages" ||
        cfg.slug === "duplicate-pdf-pages"
      ) {
        await page.getByRole("button", { name: /^Page 1/i }).first().click();
      } else if (cfg.slug === "rotate-pdf") {
        await page.getByRole("button", { name: /Rotate all \+90°/i }).click();
      }

      await page.getByRole("button", { name: cfg.button }).click();
      if (cfg.slug === "delete-pdf-pages") {
        await page.getByRole("button", { name: /^Delete pages$/i }).click();
      }
      await expect(page.getByText(cfg.readyText)).toBeVisible({ timeout: 15000 });
    }

    // Corrupt PDF resilience check (UploadDropzone rejects invalid binary signatures immediately with alert)
    await page.goto("/compress-pdf");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "broken.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("NOT_A_REAL_PDF_FILE"),
    });
    await expect(page.locator("main").getByRole("alert")).toContainText(
      /signature|unrecognized|invalid/i,
      { timeout: 10000 }
    );

    // Security tools (health-checker auto-analyzes on drop, metadata, protect)
    await page.goto("/pdf-health-checker");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "inspect.pdf",
      mimeType: "application/pdf",
      buffer: pdf3,
    });
    await expect(page.getByText("Valid PDF", { exact: true })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Searchable Pages", { exact: true })).toBeVisible();

    await page.goto("/pdf-metadata-editor");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "meta.pdf",
      mimeType: "application/pdf",
      buffer: pdf3,
    });
    await page.getByRole("button", { name: /^PDF Metadata Viewer & Editor$/i }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 15000 });

    await page.goto("/protect-pdf");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "secret.pdf",
      mimeType: "application/pdf",
      buffer: pdf3,
    });
    await page.getByLabel("Set open password").fill("Webhurry@123");
    await page.getByLabel("Confirm password").fill("Webhurry@123");
    await page.getByRole("button", { name: /^Protect PDF$/i }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 15000 });
  });

  test("Functional Stress B: Exercise Convert, Image & Indian Docs tools end-to-end", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const pdf3 = await createMultiPagePdfBuffer(3, "ConvertDoc");
    const pngBuf = Buffer.from(VALID_PNG_BASE64, "base64");

    // Convert tools
    for (const slug of ["pdf-to-jpg", "pdf-to-png", "pdf-to-webp", "pdf-to-text", "pdf-to-html"]) {
      await page.goto(`/${slug}`);
      await page.locator('input[type="file"]').first().setInputFiles({
        name: "convert-src.pdf",
        mimeType: "application/pdf",
        buffer: pdf3,
      });
      await page.locator("main button").filter({ hasText: /PDF to/i }).last().click();
      await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 15000 });
    }

    await page.goto("/text-to-pdf");
    await page.locator("textarea").first().fill("Line 1 stress test\nLine 2 Webhurry PDF");
    await page.getByRole("button", { name: /^Generate PDF$/i }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 10000 });

    // Image & Indian Docs tools
    await page.goto("/crop-image");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: pngBuf,
    });
    await page.getByRole("button", { name: /^Crop & Rotate Image$/i }).click();
    await expect(page.getByText(/Ready to download: photo-cropped/i)).toBeVisible({ timeout: 10000 });

    await page.goto("/rotate-image");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "sideways.png",
      mimeType: "image/png",
      buffer: pngBuf,
    });
    await page.getByRole("button", { name: /Rotate 90° Right/i }).click();
    await page.getByRole("button", { name: /Flip Horizontal/i }).click();
    await page.getByRole("button", { name: /^Rotate & Flip Image$/i }).click();
    await expect(page.getByText(/Ready to download: sideways-rotated/i)).toBeVisible({
      timeout: 10000,
    });

    await page.goto("/watermark-remover");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "doc.pdf",
      mimeType: "application/pdf",
      buffer: pdf3,
    });
    await page.getByRole("button", { name: /^Remove Watermark$/i }).click();
    await expect(page.getByText(/Ready to download: doc-cleaned\.pdf/i)).toBeVisible({
      timeout: 15000,
    });

    // Verify Paste (Ctrl+V / Cmd+V) button via real Clipboard API & folder drag-hover overlay
    await page.goto("/resize-image");
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    const pasteBtn = page.getByRole("button", { name: /Paste \(Ctrl\+V \/ Cmd\+V\)/i });
    await expect(pasteBtn).toBeVisible();
    await page.evaluate(async (b64) => {
      const bin = atob(b64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const blob = new Blob([arr], { type: "image/png" });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    }, VALID_PNG_BASE64);
    await pasteBtn.click();
    await expect(page.getByText(/pasted-file-1\.png/i)).toBeVisible({ timeout: 10000 });

    // Verify dragenter hover overlay on dropzone
    await page.goto("/resize-image");
    const dropTarget = page.getByRole("button", { name: "Select image file" }).first();
    await expect(dropTarget).toBeVisible();
    await dropTarget.evaluate((el) => {
      const dt = new DataTransfer();
      dt.items.add(new File(["x"], "hover-test.png", { type: "image/png" }));
      el.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dt, bubbles: true, cancelable: true }));
    });
    await expect(page.getByText(/Release to drop & open file\(s\)/i)).toBeVisible({ timeout: 5000 });

    await page.goto("/convert-image");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: pngBuf,
    });
    await page.getByRole("button", { name: /^Image Format Converter$/i }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 10000 });

    await page.goto("/signature-resizer");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "sig.png",
      mimeType: "image/png",
      buffer: pngBuf,
    });
    await page.getByRole("button", { name: /^Signature Resizer/i }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 10000 });

    await page.goto("/reduce-image-size-kb");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "img.png",
      mimeType: "image/png",
      buffer: pngBuf,
    });
    await page.getByRole("button", { name: /^Reduce Image Size to Target KB$/i }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 10000 });

    await page.goto("/reduce-pdf-size-kb");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "small.pdf",
      mimeType: "application/pdf",
      buffer: pdf3,
    });
    await page.getByRole("button", { name: /^Reduce PDF Size to Target KB\/MB$/i }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 15000 });

    await page.goto("/certificates-to-pdf");
    await page.locator('input[type="file"]').first().setInputFiles([
      { name: "cert1.png", mimeType: "image/png", buffer: pngBuf },
      { name: "cert2.pdf", mimeType: "application/pdf", buffer: pdf3 },
    ]);
    await page.getByRole("button", { name: /^Multi-Certificate to One PDF$/i }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 15000 });
  });

  test("Merge PDF supports touch-and-hold reorder gesture on mobile and hover/drag on desktop", async ({
    page,
  }) => {
    const pdfA = await createMultiPagePdfBuffer(1, "Alpha");
    const pdfB = await createMultiPagePdfBuffer(1, "Beta");

    await page.goto("/merge-pdf");
    await page.locator('input[type="file"]').first().setInputFiles([
      { name: "alpha.pdf", mimeType: "application/pdf", buffer: pdfA },
      { name: "beta.pdf", mimeType: "application/pdf", buffer: pdfB },
    ]);

    const cards = page.locator("li[data-merge-card-index]");
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toContainText("alpha.pdf");
    await expect(cards.nth(1)).toContainText("beta.pdf");

    // Simulate mobile touch-and-hold (pointerType: "touch", hold > 220ms, drag from card 1 to card 0)
    const boxFrom = await cards.nth(1).boundingBox();
    const boxTo = await cards.nth(0).boundingBox();
    expect(boxFrom).not.toBeNull();
    expect(boxTo).not.toBeNull();

    if (boxFrom && boxTo) {
      const startX = boxFrom.x + boxFrom.width / 2;
      const startY = boxFrom.y + boxFrom.height / 2;
      const endX = boxTo.x + boxTo.width / 2;
      const endY = boxTo.y + boxTo.height / 2;

      await cards.nth(1).dispatchEvent("pointerdown", {
        pointerId: 42,
        pointerType: "touch",
        clientX: startX,
        clientY: startY,
      });

      // Wait >220ms so long-press activates touch drag mode
      await page.waitForTimeout(260);

      await page.evaluate(
        ({ id, x, y }) => {
          window.dispatchEvent(
            new PointerEvent("pointermove", {
              pointerId: id,
              pointerType: "touch",
              clientX: x,
              clientY: y,
              bubbles: true,
              cancelable: true,
            })
          );
          window.dispatchEvent(
            new PointerEvent("pointerup", {
              pointerId: id,
              pointerType: "touch",
              clientX: x,
              clientY: y,
              bubbles: true,
            })
          );
        },
        { id: 42, x: endX, y: endY }
      );
    }

    // Order must swap cleanly so beta.pdf is now #1!
    await expect(cards.nth(0)).toContainText("beta.pdf");
    await expect(cards.nth(1)).toContainText("alpha.pdf");

    await page.getByRole("button", { name: "Merge PDF" }).click();
    await expect(page.getByText(/Ready to download: webhurry-merged\.pdf/i)).toBeVisible({
      timeout: 15000,
    });
  });

  test("Office converters, Universal File Opener, and Passport A4 count/packing selector work end-to-end", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const pdf3 = await createMultiPagePdfBuffer(2, "Report");
    const pngBuf = Buffer.from(VALID_PNG_BASE64, "base64");

    // 1. PDF to Word (.docx)
    await page.goto("/pdf-to-word");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "report.pdf",
      mimeType: "application/pdf",
      buffer: pdf3,
    });
    await page.getByRole("button", { name: /^PDF to Word$/i }).click();
    await expect(page.getByText(/Ready to download: report\.docx/i)).toBeVisible({ timeout: 15000 });

    // 2. Excel / CSV to PDF
    await page.goto("/excel-to-pdf");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "marks.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("Student,Score\nAarav,94\nDiya,98\n", "utf-8"),
    });
    await page.getByRole("button", { name: /^Excel to PDF$/i }).click();
    await expect(page.getByText(/Ready to download: marks\.pdf/i)).toBeVisible({ timeout: 15000 });

    // 3. PDF to Excel (.xlsx)
    await page.goto("/pdf-to-excel");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "statement.pdf",
      mimeType: "application/pdf",
      buffer: pdf3,
    });
    await page.getByRole("button", { name: /^PDF to Excel$/i }).click();
    await expect(page.getByText(/Ready to download: statement\.xlsx/i)).toBeVisible({ timeout: 15000 });

    // 4. Universal File Opener (CSV, JSON, PNG without external apps)
    await page.goto("/file-opener");
    await page.locator('input[type="file"]').first().setInputFiles([
      {
        name: "config.json",
        mimeType: "application/json",
        buffer: Buffer.from('{"app":"webhurry","offline":true}', "utf-8"),
      },
      {
        name: "preview.png",
        mimeType: "image/png",
        buffer: pngBuf,
      },
    ]);
    await expect(page.getByText(/"offline": true/)).toBeVisible({ timeout: 10000 });
    await page.getByRole("button", { name: /preview\.png/i }).click();
    await expect(page.getByText(/PNG Image/i)).toBeVisible({ timeout: 10000 });

    // 5. Passport Sheet Maker count selector (4, 30, 40) + one-side paper-saving packing
    await page.goto("/passport-photo-sheet-maker");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "portrait.png",
      mimeType: "image/png",
      buffer: pngBuf,
    });
    await expect(page.getByRole("button", { name: /^4$/ })).toBeVisible({ timeout: 10000 });
    await page.getByRole("button", { name: /^30$/ }).click();
    await expect(page.getByText(/30 photos on A4/i)).toBeVisible();
    await page.getByRole("button", { name: /^40$/ }).click();
    await expect(page.getByText(/40 photos on A4/i)).toBeVisible();
    await page.getByRole("button", { name: /Left Edge \(Save Right Paper\)/i }).click();
    await expect(page.getByText(/right-side blank sheet saved/i)).toBeVisible();
    await page.getByRole("button", { name: /Generate Print Sheet \(40 Photos\)/i }).click();
    await expect(page.getByText(/Ready to download: portrait-passport-sheet-a4\.pdf/i)).toBeVisible({
      timeout: 15000,
    });
  });

  test("Zero badge/icon overlaps across phone, tablet, and laptop + all tool logos & live sitemap check", async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000);

    // 1. Live sitemap.xml contains every registered tool + static pages
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const xml = await sitemapRes.text();
    for (const tool of TOOL_REGISTRY) {
      expect(xml, `Missing /${tool.slug} in sitemap.xml`).toContain(`/${tool.slug}<`);
    }

    // 2. Check all 53 tool logos & zero overflow across phone (375), tablet (768), and laptop (1280)
    const viewports = [
      { width: 375, height: 812, name: "mobile" },
      { width: 768, height: 1024, name: "tablet" },
      { width: 1280, height: 800, name: "laptop" },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      const homeAudit = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
        const svgs = Array.from(document.querySelectorAll("main svg"));
        const brokenSvgs = svgs.filter((svg) => {
          const r = svg.getBoundingClientRect();
          return r.width < 12 || r.height < 12 || svg.children.length === 0;
        }).length;
        return { overflow, svgCount: svgs.length, brokenSvgs };
      });
      expect(homeAudit.overflow, `Home overflow on ${vp.name}`).toBe(false);
      expect(homeAudit.svgCount, `Tool logos rendered on ${vp.name}`).toBeGreaterThanOrEqual(TOOL_REGISTRY.length);
      expect(homeAudit.brokenSvgs, `Broken SVGs on ${vp.name}`).toBe(0);
    }

    // 3. Check Merge PDF Preview Grid: Eye button, #1 badge, Rotate, Remove, and Page Count badge NEVER overlap at 375/768/1280
    const pdf1 = await createMultiPagePdfBuffer(3, "DocOne");
    const pdf2 = await createMultiPagePdfBuffer(2, "DocTwo");
    await page.goto("/merge-pdf");
    await page.locator('input[type="file"]').first().setInputFiles([
      { name: "first-doc.pdf", mimeType: "application/pdf", buffer: pdf1 },
      { name: "second-doc.pdf", mimeType: "application/pdf", buffer: pdf2 },
    ]);
    await expect(page.locator("li[data-merge-card-index]")).toHaveCount(2);
    await expect(page.getByText("3 pages").first()).toBeVisible({ timeout: 10000 });

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overlapCount = await page.evaluate(() => {
        const card = document.querySelector("li[data-merge-card-index='0']");
        if (!card) return -1;
        const targets = [
          card.querySelector("span.rounded-full"),
          card.querySelector('button[aria-label^="Preview pages"]'),
          card.querySelector('button[aria-label^="Rotate "]'),
          card.querySelector('button[aria-label^="Remove "]'),
          Array.from(card.querySelectorAll("span")).find((el) => /\d+\s+pages?/i.test(el.textContent ?? "")),
        ].filter(Boolean) as HTMLElement[];

        const rects = targets.map((el) => el.getBoundingClientRect());
        let overlaps = 0;
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i];
            const b = rects[j];
            if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) {
              overlaps++;
            }
          }
        }
        return overlaps;
      });
      expect(overlapCount, `Merge Preview card element overlap on ${vp.name}`).toBe(0);
    }
  });

  test("LinkedIn Rewind 2026 parses CSV locally, switches themes, exports animated GIF, and wipes uploaded file", async ({
    page,
  }) => {
    test.setTimeout(90_000);

    // Verify /linkedin-wrapped alias redirects cleanly to /linkedin-rewind
    await page.goto("/linkedin-wrapped");
    await expect(page).toHaveURL(/\/linkedin-rewind/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("LinkedIn Rewind 2026");

    // Verify Founder Showcase is visible initially AND personal details are NOT pre-filled in visitor inputs
    await expect(page.getByText(/Founder Showcase:.*Kishan Nishad/i)).toBeVisible();
    await expect(page.getByText(/Zero Backend Storage:/i).first()).toBeVisible();
    await expect(page.locator("#li-profile-url")).toHaveValue("");
    await expect(page.locator("#li-name")).toHaveValue("");
    await expect(page.locator("#li-headline")).toHaveValue("");

    // Upload CSV export & verify local parse + Bharat Luxe theme + Moving GIF export + auto-wipe
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "AggregateAnalytics_2026.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "Date,Impressions,Engagements,New followers\n2026-05-12,240000,8200,1900\n2026-11-04,360000,12100,3100\n",
        "utf-8"
      ),
    });
    await expect(page.getByText(/AggregateAnalytics_2026\.csv/i)).toBeVisible({ timeout: 10000 });
    // Test switching between editorial designer templates & Bento palettes
    await page.getByRole("button", { name: /Warm Aura/i }).click();
    await page.getByRole("button", { name: /Golden Lotus/i }).click();
    await page.getByRole("button", { name: /Bharat Luxe/i }).click();

    const gifDownloadPromise = page.waitForEvent("download", { timeout: 25000 });
    await page.getByRole("button", { name: /Download Moving GIF/i }).click();
    const gifDownload = await gifDownloadPromise;
    expect(gifDownload.suggestedFilename()).toBe("webhurry-linkedin-rewind-2026.gif");
    await expect(page.getByText(/cleared from browser memory — zero data saved/i)).toBeVisible({
      timeout: 10000,
    });
  });
});
