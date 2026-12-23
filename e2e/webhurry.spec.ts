import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PDFDocument } from "@cantoo/pdf-lib";

async function createValidPdfBuffer(text = "Sample"): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([300, 400]);
  page.drawText(text, { x: 40, y: 320, size: 16 });
  const bytes = await doc.save();
  return Buffer.from(bytes);
}

// 1x1 PNG buffer (valid PNG signature + IHDR/IDAT/IEND)
const VALID_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC";

test.describe("Webhurry E2E & Accessibility", () => {
  test("homepage loads with search autocomplete, zero login wall, and passes axe-core", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Everything you need to work with your documents."
    );

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Search autocomplete test
    const searchInput = page.getByRole("combobox");
    await searchInput.fill("passport");
    await expect(
      page.getByRole("option", { name: /Passport & Exam Photo Resizer/i })
    ).toBeVisible();

    // PWA Install App popup appears cleanly, passes axe-core, shows install steps, and dismisses
    await expect(page.locator("#pwa-install-popup")).toBeVisible({ timeout: 5000 });
    await page.locator("#pwa-install-popup").getByRole("button", { name: /^Install App$/i }).click();
    await expect(page.getByText(/How to Install & Set as Default Opener/i)).toBeVisible();
    await page.getByRole("button", { name: /Dismiss install app prompt/i }).click();
    await expect(page.locator("#pwa-install-popup")).toBeHidden();

    // Minimal top bar + Three-line Sidebar with strict single-open auto-closing accordion groups
    await page.getByRole("button", { name: /Open navigation sidebar/i }).click();
    await expect(page.locator("#app-sidebar")).toBeVisible();
    await page.locator("#app-sidebar").getByRole("button", { name: /Organize PDF/i }).click();
    await expect(page.locator("#sidebar-cat-organize-pdf")).toBeVisible();
    await expect(page.locator("#sidebar-cat-organize-pdf").getByText("Merge PDF")).toBeVisible();

    // Clicking another category auto-closes Organize PDF
    await page.locator("#app-sidebar").getByRole("button", { name: /Convert PDF & Office/i }).click();
    await expect(page.locator("#sidebar-cat-convert-office")).toBeVisible();
    await expect(page.locator("#sidebar-cat-organize-pdf")).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(page.locator("#app-sidebar")).toBeHidden();

    // Web App Manifest & Service Worker verification (OS Default File Opener + Share Target)
    const manifestRes = await page.request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.file_handlers?.[0]?.action).toBe("/file-opener");
    expect(manifestJson.share_target?.action).toBe("/file-opener");
    const swRes = await page.request.get("/sw.js");
    expect(swRes.status()).toBe(200);

    // Footer hover/click multi-language selector check
    const footerLangBtn = page.locator("footer button[aria-controls='footer-language-menu']");
    await expect(footerLangBtn).toBeVisible();
    await footerLangBtn.hover();
    await expect(page.locator("#footer-language-menu")).toBeVisible();
    await expect(page.locator("#footer-language-menu").getByText("हिन्दी")).toBeVisible();
    await expect(page.locator("#footer-language-menu").getByText("Español")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#footer-language-menu")).toBeHidden();

    // Axe-core accessibility gate (Light Mode)
    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);

    // Switch to Dark Mode and re-verify WCAG 2.1 AA contrast & support email visibility
    const themeToggle = page.getByRole("button", { name: /Switch to dark mode/i });
    await expect(themeToggle).toBeVisible();
    await themeToggle.click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(30, 30, 30)");
    await expect(page.getByRole("combobox")).toHaveCSS("background-color", "rgb(37, 37, 38)");
    await expect(page.getByRole("link", { name: "Workflows" })).toHaveCSS(
      "background-color",
      "rgb(45, 45, 48)"
    );
    await expect(page.getByRole("link", { name: "contact@webhurry.com" })).toBeVisible();

    const darkA11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(darkA11y.violations).toEqual([]);

    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("key pages pass axe-core WCAG 2.1 AA checks", async ({ page }) => {
    test.setTimeout(120_000);
    const routes = [
      "/merge-pdf",
      "/pdf-to-jpg",
      "/compress-image",
      "/passport-photo-resizer",
      "/workflow",
      "/guides",
      "/guides/search-and-download-files-from-public-google-drive-folders",
      "/about",
      "/contact",
      "/privacy",
    ];

    for (const route of routes) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const a11y = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(a11y.violations, `Axe violations on ${route}`).toEqual([]);
    }
  });

  test("PDF category E2E flow: Merge two PDFs end-to-end", async ({ page }) => {
    const pdf1 = await createValidPdfBuffer("Doc One");
    const pdf2 = await createValidPdfBuffer("Doc Two");

    await page.goto("/merge-pdf");
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles([
      { name: "first.pdf", mimeType: "application/pdf", buffer: pdf1 },
      { name: "second.pdf", mimeType: "application/pdf", buffer: pdf2 },
    ]);

    await expect(page.getByText("2 file(s) selected")).toBeVisible();
    await expect(page.getByAltText("Page 1 preview of first.pdf")).toBeVisible({ timeout: 10000 });
    await expect(page.getByAltText("Page 1 preview of second.pdf")).toBeVisible({ timeout: 10000 });
    await page.getByRole("button", { name: "Merge PDF" }).click();

    await expect(page.getByText(/Ready to download: webhurry-merged\.pdf/i)).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText(/Processed in /i)).toBeVisible();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /Download File/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("webhurry-merged.pdf");
  });

  test("Image category E2E flow: Resize an image end-to-end", async ({ page }) => {
    const pngBuffer = Buffer.from(VALID_PNG_BASE64, "base64");

    await page.goto("/resize-image");
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: "sample.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });

    await expect(page.getByLabel("Width (px)")).toBeVisible();
    await page.getByLabel("Width (px)").fill("120");
    await page.getByRole("button", { name: "Resize Image", exact: true }).click();

    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 10000 });
  });

  test("Convert E2E flow: Image to PDF option cards & axe-core accessibility", async ({ page }) => {
    const pngBuffer = Buffer.from(VALID_PNG_BASE64, "base64");

    await page.goto("/image-to-pdf");
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });

    await expect(page.getByText(/PDF Layout & Page Setup/i)).toBeVisible();
    await page.getByText("A4", { exact: true }).click();
    await page.getByText("Portrait", { exact: true }).click();
    await page.getByRole("button", { name: "Small", exact: true }).click();
    await expect(page.getByText("12 pt", { exact: true })).toBeVisible();
    await expect(page.getByText(/A4 · Portrait · 12 pt margin/i)).toBeVisible();

    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);

    await page.getByRole("button", { name: "Image to PDF", exact: true }).click();
    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 10000 });
  });

  test("Indian Docs E2E flow: Passport photo resizer with editable presets", async ({ page }) => {
    const pngBuffer = Buffer.from(VALID_PNG_BASE64, "base64");

    await page.goto("/passport-photo-resizer");
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: "portrait.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });

    await page.getByRole("button", { name: /PAN Card/i }).click();
    await expect(page.getByLabel(/Width/i)).toHaveValue("25");
    await page.getByRole("button", { name: "Passport & Exam Photo Resizer" }).click();

    await expect(page.getByText(/Ready to download:/i)).toBeVisible({ timeout: 10000 });
  });

  test("Drive Search E2E flow: Load public Drive listing, rank closest name match, expose download link", async ({
    page,
  }) => {
    await page.route("**/api/drive-search", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          folderId: "1SamplePublicFolderId001",
          kind: "folder",
          scannedSubfolders: 1,
          entries: [
            {
              id: "file-aman-01",
              title: "Aman_Sharma_Roll101_Result.pdf",
              kind: "file",
              viewUrl: "https://drive.google.com/file/d/file-aman-01/view",
              downloadUrl: "https://drive.google.com/uc?export=download&id=file-aman-01",
              folderPath: "Semester 4",
            },
            {
              id: "file-kishan-02",
              title: "Nishad_Kishan_Roll102_Certificate.pdf",
              kind: "file",
              viewUrl: "https://drive.google.com/file/d/file-kishan-02/view",
              downloadUrl: "https://drive.google.com/uc?export=download&id=file-kishan-02",
              folderPath: "Semester 4",
            },
          ],
        }),
      });
    });

    await page.goto("/drive-search");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Drive Search");

    await page
      .getByLabel(/Paste Public Google Drive Link/i)
      .fill("https://drive.google.com/drive/folders/1SamplePublicFolderId001");
    await page.getByRole("button", { name: "Load Drive Files" }).click();

    const searchBox = page.getByRole("searchbox");
    await expect(searchBox).toBeVisible();
    await searchBox.fill("Kishan Nishad");

    await expect(page.getByText("Nishad_Kishan_Roll102_Certificate.pdf")).toBeVisible();
    await expect(page.getByText("Exact Match")).toBeVisible().catch(async () => {
      await expect(page.getByText("Close Match")).toBeVisible();
    });
    const downloadLink = page.getByRole("link", { name: "Download" }).first();
    await expect(downloadLink).toHaveAttribute(
      "href",
      "https://drive.google.com/uc?export=download&id=file-kishan-02"
    );

    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);
  });

  test("AI Content Detector E2E flow: Analyze pasted text, PDF text, and check accessibility", async ({
    page,
  }) => {
    await page.goto("/ai-content-detector");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("AI Content Detector");

    await page.getByRole("button", { name: "Try AI Sample" }).click();
    await expect(page.getByText(/High AI-Style Patterns/i)).toBeVisible();
    await expect(page.getByText(/5-Signal Stylometric Breakdown/i)).toBeVisible();

    const pdfBuffer = await createValidPdfBuffer(
      "Honestly, I didn't expect the deadline to change today. Quick PDF check!"
    );
    await page.getByRole("tab", { name: "Upload PDF" }).click();
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "essay.pdf",
      mimeType: "application/pdf",
      buffer: pdfBuffer,
    });

    await expect(page.getByText(/Source: essay\.pdf/i)).toBeVisible({ timeout: 10000 });

    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);
  });

  test("Workflow Builder E2E flow: Chain image/PDF normalization, numbering, and compression", async ({
    page,
  }) => {
    const pdfBuffer = await createValidPdfBuffer("Workflow Doc");
    const pngBuffer = Buffer.from(VALID_PNG_BASE64, "base64");

    await page.goto("/workflow");
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles([
      { name: "page1.pdf", mimeType: "application/pdf", buffer: pdfBuffer },
      { name: "photo.png", mimeType: "image/png", buffer: pngBuffer },
    ]);

    await expect(page.getByText(/Arrange input files \(2\)/i)).toBeVisible();
    await page.getByRole("button", { name: /Configure Pipeline Steps/i }).click();
    await expect(page.getByText(/Choose processing steps to chain/i)).toBeVisible();

    await page.getByRole("button", { name: /Run Workflow/i }).click();
    await expect(page.getByText(/Ready to download: webhurry-workflow-output\.pdf/i)).toBeVisible({
      timeout: 20000,
    });
  });

  test("SEO endpoints: sitemap.xml and robots.txt respond cleanly", async ({ page, request }) => {
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("https://www.webhurry.com/");
    expect(sitemapXml).not.toContain("<loc>https://webhurry.com/");
    expect(sitemapXml).toContain("/merge-pdf");
    expect(sitemapXml).toContain("/passport-photo-resizer");
    expect(sitemapXml).toContain("/remove-background");
    expect(sitemapXml).toContain("/rotate-image");
    expect(sitemapXml).toContain("/watermark-remover");
    expect(sitemapXml).toContain("/passport-photo-sheet-maker");
    expect(sitemapXml).toContain("/emi-calculator");
    expect(sitemapXml).toContain("/remove-and-change-photo-background-with-ai-face-lock");
    expect(sitemapXml).toContain("/create-a4-passport-size-photo-print-sheet");
    expect(sitemapXml).toContain("/about");
    expect(sitemapXml).toContain("/workflow");
    const locCount = (sitemapXml.match(/<loc>/g) ?? []).length;
    expect(locCount).toBeGreaterThanOrEqual(67);

    const legacyRes = await request.get("/tools/pdf/merge-pdf", { maxRedirects: 0 });
    expect([301, 308]).toContain(legacyRes.status());
    expect(legacyRes.headers()["location"]).toContain("/merge-pdf");

    await page.goto("/merge_pdf");
    await expect(page).toHaveURL(/\/merge-pdf/, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Merge PDF");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Sitemap: https://www.webhurry.com/sitemap.xml");
    expect(robotsTxt).not.toContain("/_next/");

    await page.goto("/merge-pdf");
    const canonicalHref = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonicalHref).toBe("https://www.webhurry.com/merge-pdf");

    const adsRes = await request.get("/ads.txt");
    expect(adsRes.status()).toBe(200);
    expect(adsRes.headers()["content-type"]).toContain("text/plain");

    const iconRes = await request.get("/favicon.ico");
    expect(iconRes.status()).toBe(200);
    const logoRes = await request.get("/logo/logo-icon.webp");
    expect(logoRes.status()).toBe(200);
    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const healthJson = (await healthRes.json()) as { status: string; tools: number };
    expect(healthJson.status).toBe("ok");
    expect(healthJson.tools).toBeGreaterThanOrEqual(41);
  });

  test("Compress PDF UI exposes 3 compression levels + KB leveler and Compress Image decodes misnamed .jpg", async ({
    page,
  }) => {
    const pdfBuffer = await createValidPdfBuffer(
      "JEE Master Planner Sample Schedule Table — Physics Chemistry Mathematics Revision"
    );

    await page.goto("/compress-pdf");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Compress PDF");
    await expect(
      page.getByText(/Reduce file size while optimizing for maximum PDF quality/i)
    ).toBeVisible();

    await page.locator('input[type="file"]').first().setInputFiles({
      name: "planner.pdf",
      mimeType: "application/pdf",
      buffer: pdfBuffer,
    });

    await expect(page.getByText("Compression level", { exact: true })).toBeVisible();
    await expect(page.getByText("Extreme compression", { exact: true })).toBeVisible();
    await expect(page.getByText("Recommended compression", { exact: true })).toBeVisible();
    await expect(page.getByText("Less compression", { exact: true })).toBeVisible();
    await expect(page.getByText("Set exact target size (KB)", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Target file size in KB")).toBeVisible();
    await expect(page.getByLabel("Exact target KB")).toBeVisible();

    // Test selecting Extreme compression and running it cleanly
    await page.getByText("Extreme compression", { exact: true }).click();
    await page.getByRole("button", { name: /^Compress PDF$/i }).click();
    await expect(page.getByText(/Ready to download: planner-compressed\.pdf/i)).toBeVisible({
      timeout: 20000,
    });

    const a11yPdf = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(a11yPdf.violations).toEqual([]);

    // Verify misnamed PNG bytes saved with .jpg extension decode cleanly in Compress Image
    const pngBuffer = Buffer.from(VALID_PNG_BASE64, "base64");
    await page.goto("/compress-image");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "whatsapp-photo.jpg",
      mimeType: "image/jpeg",
      buffer: pngBuffer,
    });
    await page.getByRole("button", { name: /^Compress Image$/i }).click();
    await expect(
      page.getByText(/Ready to download: whatsapp-photo-compressed\.jpg/i)
    ).toBeVisible({ timeout: 15000 });
  });

  test("Remove Background UI works cleanly on-device with live cutout preview & passes axe-core", async ({
    page,
  }) => {
    const pngBuffer = Buffer.from(VALID_PNG_BASE64, "base64");
    await page.goto("/remove-background");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Remove & Change Background"
    );

    await page.locator('input[type="file"]').first().setInputFiles({
      name: "portrait.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });

    await expect(page.getByText("AI Cutout Engine", { exact: true })).toBeVisible();
    await expect(page.getByText("Upload Background Photo", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Edge Smoothness")).toBeVisible();
    await expect(page.getByAltText("Background removed preview")).toBeVisible({ timeout: 15000 });

    await page.getByRole("button", { name: "Remove & Change Background", exact: true }).click();
    await expect(page.getByText(/Ready to download: portrait-no-bg\.png/i)).toBeVisible({
      timeout: 20000,
    });

    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);
  });

  test("Passport Photo A4 Print Sheet Maker renders A4 layout with border/margin/bg options & passes axe-core", async ({
    page,
  }) => {
    const pngBuffer = Buffer.from(VALID_PNG_BASE64, "base64");
    await page.goto("/passport-photo-sheet-maker");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Passport Photo A4 Print Sheet Maker"
    );

    await page.locator('input[type="file"]').first().setInputFiles({
      name: "me.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });

    await expect(page.getByAltText(/Live A4 passport print sheet preview/i)).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByLabel("Margin Between Photos")).toBeVisible();
    await expect(page.getByText("Auto-Detect Face & Smart Passport Crop", { exact: true })).toBeVisible();
    await expect(page.getByText("Change Photo Background (Optional)", { exact: true })).toBeVisible();
    await expect(page.getByText("Show photo border", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: /Generate Print Sheet/i }).click();
    await expect(page.getByText(/Ready to download: me-passport-sheet-a4\.pdf/i)).toBeVisible({
      timeout: 20000,
    });

    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);
  });

  test("EMI Calculator computes monthly EMI, prepayment savings & passes axe-core", async ({
    page,
  }) => {
    await page.goto("/emi-calculator");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "EMI Calculator & Loan Schedule"
    );

    await expect(page.getByTestId("emi-monthly-output")).toContainText("12,399");
    await page.getByRole("button", { name: "Home Loan" }).click();
    await expect(page.getByTestId("emi-monthly-output")).toContainText("34,713");

    await page.getByLabel(/Optional Extra Monthly Prepayment/i).fill("10000");
    await expect(page.getByText(/Prepayment saves/i)).toBeVisible();

    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(a11y.violations).toEqual([]);
  });
});
