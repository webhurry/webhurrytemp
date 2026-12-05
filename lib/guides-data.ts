export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideArticle {
  slug: string;
  title: string;
  description: string;
  readTimeMinutes: number;
  updatedAt: string;
  categoryLabel: string;
  relatedToolSlugs: string[];
  sections: GuideSection[];
}

export const GUIDES: GuideArticle[] = [
  {
    slug: "compress-pdf-without-losing-readability",
    title: "How to Compress a PDF for Email or Portals Without Ruining Text",
    description:
      "Learn the difference between structural PDF optimization and adaptive page re-encoding, and how to hit 10 MB email or 200 KB portal caps cleanly.",
    readTimeMinutes: 5,
    updatedAt: "2026-12-01",
    categoryLabel: "PDF Optimization",
    relatedToolSlugs: ["compress-pdf", "reduce-pdf-size-kb", "pdf-health-checker"],
    sections: [
      {
        heading: "Why some PDFs shrink 80% while others barely change",
        paragraphs: [
          "Every PDF is either made of digital text (typed text, fonts, and shapes saved from a word processor) or scanned images (scanned pages, phone photos, or high-resolution pictures).",
          "Digital text inside a PDF is already tightly packed, so cleaning up a 120 KB digital invoice may shrink it by only 5–15%. In contrast, a 15 MB scanned certificate packet stores large uncompressed images on every page that compress dramatically.",
        ],
      },
      {
        heading: "Choosing the right compression preset",
        paragraphs: [
          "Match your compression preset to what the recipient actually needs:",
        ],
        bullets: [
          "Keep Text Sharp: Best for text contracts where copy-paste searchability and razor-sharp letters matter more than big size drops.",
          "Print Quality: Ideal for archiving scanned forms or printing without noticeable blur.",
          "Email Attachment (≤10 MB) or Web Compact: Balances crisp readable text with major file-size savings.",
          "Target KB Reducer: Automatically balances clarity and file size when a portal enforces a strict 200 KB, 500 KB, or 1 MB upload limit.",
        ],
      },
      {
        heading: "Inspect before you share",
        paragraphs: [
          "Always zoom in to 100% on the smallest stamps, signatures, and registration numbers after compressing. Webhurry lets you check file size savings and preview pages right in your browser before downloading.",
        ],
      },
    ],
  },
  {
    slug: "prepare-indian-exam-photo-signature-pdf",
    title: "Preparing Photos, Signatures, and Certificates for Indian Exam & Government Portals",
    description:
      "Practical guide to editable mm/pixel dimensions, DPI, signature paper cleanup, and hitting exact KB targets privately without cybercafé uploads.",
    readTimeMinutes: 6,
    updatedAt: "2026-12-01",
    categoryLabel: "Indian Documents",
    relatedToolSlugs: [
      "passport-photo-resizer",
      "signature-resizer",
      "reduce-image-size-kb",
      "certificates-to-pdf",
      "exam-form-pdf-maker",
    ],
    sections: [
      {
        heading: "Why you should avoid hardcoded one-size-fits-all resizers",
        paragraphs: [
          "UPSC, SSC, IBPS, NTA, railway boards, and state portals revise their upload specifications from cycle to cycle. One exam asks for 35×45 mm at 20–50 KB; another specifies 200×230 pixels under 30 KB or 140×60 pixels for a signature.",
          "Because Webhurry keeps every preset editable (millimeters, pixels, DPI, and maximum KB), you can start with Passport, PAN, or Exam defaults and adjust any single field to match the exact official notification.",
        ],
      },
      {
        heading: "Fixing dark gray backgrounds on phone-photographed signatures",
        paragraphs: [
          "Signing on plain white unruled paper with dark blue or black ink is essential, yet phone cameras under indoor lighting turn white paper dull gray. Enabling Paper Clean mode in Webhurry's Signature Resizer lifts bright gray backgrounds toward clean white while preserving dark ink strokes.",
        ],
      },
      {
        heading: "Privacy when handling Aadhaar, marksheets, and identity photos",
        paragraphs: [
          "Identity documents and certificates are risky to upload to random online sites. On Webhurry, photo resizing, signature cleanup, size limits, and PDF bundling all run privately right on your device — nothing is sent to any outside server.",
        ],
      },
    ],
  },
  {
    slug: "convert-scanned-hindi-pdf-to-editable-text",
    title: "Converting Scanned Hindi & Bilingual PDFs into Searchable Text",
    description:
      "How on-device Hindi and English text recognition (OCR) handles Devanagari characters, older Kruti Dev fonts, and bilingual documents privately.",
    readTimeMinutes: 5,
    updatedAt: "2026-12-01",
    categoryLabel: "OCR & Extraction",
    relatedToolSlugs: ["hindi-ocr", "hindi-pdf-text-extractor", "pdf-health-checker"],
    sections: [
      {
        heading: "Searchable PDFs vs. scanned image PDFs vs. older fonts",
        paragraphs: [
          "If you can copy text from a Hindi PDF and paste readable Hindi words, quick extraction works instantly. However, two common situations break normal copy-paste:",
        ],
        bullets: [
          "Scanned image pages: Gazettes, old circulars, and phone photos are flat pictures with no selectable text.",
          "Older Hindi fonts (Kruti Dev / Chanakya): Copy-pasting shows strange English letters like 'kjkj' because those older fonts display Hindi shapes over English letter codes.",
        ],
      },
      {
        heading: "When to turn on Force OCR Mode",
        paragraphs: [
          "Webhurry's Hindi & English PDF Text Extractor checks for readable digital text first. When a PDF has no selectable text — or shows jumbled Kruti Dev symbols — switch to Force OCR Mode. It reads the visual shapes on each page and turns them into clean editable text right on your device.",
        ],
      },
    ],
  },
  {
    slug: "secure-pdf-redaction-vs-black-boxes",
    title: "Why Drawing Black Boxes Isn't Safe — And How True Removal Works",
    description:
      "Learn why simple black boxes can still leak hidden words in PDFs, and how permanent redaction erases sensitive text for good.",
    readTimeMinutes: 4,
    updatedAt: "2026-12-01",
    categoryLabel: "Security & Privacy",
    relatedToolSlugs: ["redact-pdf", "pdf-metadata-editor", "protect-pdf"],
    sections: [
      {
        heading: "The classic PDF black-box leak",
        paragraphs: [
          "Many accidental data leaks happen when someone draws a black rectangle over an ID number, salary figure, or phone number in a basic PDF editor. Even though it looks hidden, the original text is still sitting underneath — anyone can drag-select under the box or search for it.",
        ],
      },
      {
        heading: "How Webhurry ensures hidden details cannot be recovered",
        paragraphs: [
          "Webhurry's Redact PDF tool never just draws a shape on top of text. Every page you redact is converted into a crisp flat image with solid black boxes stamped over the hidden spots, completely erasing all underlying words and notes on that page so nothing can ever be copied or searched.",
          "You can also clear hidden file details like Author or Title in the same step for complete peace of mind.",
        ],
      },
    ],
  },
  {
    slug: "how-on-device-pdf-privacy-works",
    title: "Zero-Upload Privacy: How Webhurry Edits Your Files Right on Your Device",
    description:
      "How Webhurry runs fast document editing directly inside your browser without uploading files, and why we skip unreliable conversions.",
    readTimeMinutes: 5,
    updatedAt: "2026-12-01",
    categoryLabel: "Architecture & Trust",
    relatedToolSlugs: ["merge-pdf", "protect-pdf", "workflow"],
    sections: [
      {
        heading: "What happens when you pick a file",
        paragraphs: [
          "When you drop or choose a file on Webhurry, your browser reads it directly on your phone or computer and checks that it is a valid PDF, JPG, or PNG before opening it.",
          "Heavy tasks like text recognition (OCR), page conversion, and strong 256-bit password locking happen completely on your own device, and temporary file links clear as soon as you finish.",
        ],
      },
      {
        heading: "Why we are honest about what a browser can and cannot do",
        paragraphs: [
          "Some complex conversions — like turning formatted Word, Excel, or PowerPoint files into PDFs with perfect layout — cannot run reliably on your device alone without sending files to a server. Rather than secretly uploading your documents or giving you broken files, Webhurry leaves those out and clearly marks best-effort tools like PDF Repair.",
        ],
      },
    ],
  },
  {
    slug: "search-and-download-files-from-public-google-drive-folders",
    title: "How to Search a Public Google Drive Folder by Name or Roll Number Without Logging In",
    description:
      "Stop scrolling hundreds of files inside university result links, admit card folders, or event photo shares. Learn how to find closest matches and download cleanly.",
    readTimeMinutes: 4,
    updatedAt: "2026-12-05",
    categoryLabel: "Drive & Sharing",
    relatedToolSlugs: ["drive-search", "exam-form-pdf-maker", "merge-pdf"],
    sections: [
      {
        heading: "Why public Google Drive folders are hard to search on mobile",
        paragraphs: [
          "Universities, scholarship boards, event photographers, and coaching centers routinely publish a single public Google Drive folder link containing 200 to 1,000+ student PDFs or certificates. Opening that link on a phone often loads filenames lazily without letting you search your name or roll number cleanly unless you sign into a Google account or manually scroll.",
        ],
      },
      {
        heading: "Finding exact and misspelled filenames in seconds",
        paragraphs: [
          "Webhurry's Drive Search tool reads public 'Anyone with the link' Drive listings (including up to 8 nested subfolders cleanly) and ranks files using closest-match scoring right inside your browser:",
        ],
        bullets: [
          "Out-of-order names match cleanly: Searching 'Kishan Nishad' still surfaces 'Nishad_Kishan_Roll104.pdf' at the top.",
          "Typo tolerance handles small spelling differences in filenames or surnames automatically.",
          "1-click Download and Preview buttons save your matching PDF directly without creating any account.",
        ],
      },
      {
        heading: "What if Google Drive says a link is private?",
        paragraphs: [
          "Drive Search never bypasses logins or private permissions. If the folder shows 'Private or restricted', ask the organization or sender to change Google Drive sharing access to 'Anyone with the link can view'.",
        ],
      },
    ],
  },
  {
    slug: "merge-pdfs-and-images-into-one-document",
    title: "How to Merge PDFs, Marksheets, and Phone Photos Into a Single Ordered PDF",
    description:
      "Step-by-step workflow to turn mixed JPG/PNG document scans and existing PDFs into a clean, single A4 portrait file ready for official submission.",
    readTimeMinutes: 5,
    updatedAt: "2026-12-05",
    categoryLabel: "PDF Workflows",
    relatedToolSlugs: ["merge-pdf", "image-to-pdf", "workflow", "add-page-numbers"],
    sections: [
      {
        heading: "Why mixing phone photos and PDFs directly fails on many portals",
        paragraphs: [
          "Applicants frequently collect an Aadhaar JPG photo, a degree certificate PNG screenshot, and an application receipt PDF — then wonder how to submit one unified document. Most portals reject raw ZIP archives or unsorted mixes.",
        ],
      },
      {
        heading: "Two fast ways to combine mixed files on Webhurry",
        paragraphs: [
          "Depending on how many files you have, pick the cleanest path:",
        ],
        bullets: [
          "Single-tool method: Convert phone photos cleanly with Image to PDF (choose A4 Portrait + Small margins), then combine every PDF with Merge PDF and drag-reorder pages.",
          "1-click Workflow Builder method: Drop all your JPGs, PNGs, and PDFs together into Workflow Builder, tick Normalize Page Size + Add Page Numbers + Compress if needed, and download one ready-to-upload PDF.",
        ],
      },
    ],
  },
  {
    slug: "reduce-image-and-photo-size-in-kb-without-blur",
    title: "How to Reduce JPG & Photo File Size to 20 KB or 50 KB Without Turning Blurry",
    description:
      "Understand pixel resolution versus JPEG compression quality so portrait photos and scanned certificates hit tight KB limits while staying crisp.",
    readTimeMinutes: 5,
    updatedAt: "2026-12-05",
    categoryLabel: "Image Optimization",
    relatedToolSlugs: ["reduce-image-size-kb", "passport-photo-resizer", "compress-image", "resize-image"],
    sections: [
      {
        heading: "Why raw 12 MP phone photos turn blocky at 30 KB",
        paragraphs: [
          "Modern phone cameras capture photos around 4000×3000 pixels (4–8 MB). Trying to cram 12 million pixels into a tiny 30 KB file forces heavy artifacts around eyes, text, and edges unless you shrink pixel dimensions first.",
        ],
      },
      {
        heading: "The right order: crop/resize first, tune target KB second",
        paragraphs: [
          "Start by cropping unused desk/wall background with Crop Image, or picking a clean target width (for example 350–600 px for ID photos or 1000–1400 px width for scanned pages). Then let Reduce Image Size to Target KB binary-search the exact JPEG quality needed to fit just under your 20 KB, 50 KB, or 100 KB cap with maximum detail.",
        ],
      },
    ],
  },
  {
    slug: "protect-and-sign-pdf-safely-in-browser",
    title: "How to Password-Protect and Visually Sign a PDF Safely on Your Device",
    description:
      "Learn how client-side 256-bit PDF encryption keeps private agreements safe, and understand the difference between visual signatures and government eSign certificates.",
    readTimeMinutes: 4,
    updatedAt: "2026-12-05",
    categoryLabel: "Security & Signing",
    relatedToolSlugs: ["protect-pdf", "sign-pdf", "flatten-pdf", "unlock-pdf"],
    sections: [
      {
        heading: "Locking salary slips, ID copies, and agreements locally",
        paragraphs: [
          "Before sending financial statements or KYC scans over email or messaging apps, open Protect PDF to lock the document with a strong password. On Webhurry, password encryption runs directly in your browser memory — your password and PDF are never sent anywhere.",
        ],
      },
      {
        heading: "Visual signatures vs. certified digital certificates",
        paragraphs: [
          "Webhurry's Sign PDF tool stamps a crisp visual handwriting or uploaded PNG signature neatly onto your chosen page for offer letters, consent forms, and receipts. If a tender, tax filing, or court portal explicitly asks for a cryptographic DSC token or Aadhaar eSign, complete that final step inside the portal's official signing gateway.",
        ],
      },
    ],
  },
  {
    slug: "remove-and-change-photo-background-with-ai-face-lock",
    title: "How to Remove & Change Photo Backgrounds Online With AI Face Protection",
    description:
      "Learn how on-device neural segmentation and automatic face detection isolate portraits cleanly without erasing hair, glasses, or facial features — and swap to white, blue, or custom photos.",
    readTimeMinutes: 4,
    updatedAt: "2026-12-05",
    categoryLabel: "Image Editing & AI",
    relatedToolSlugs: [
      "remove-background",
      "passport-photo-sheet-maker",
      "passport-photo-resizer",
      "compress-image",
    ],
    sections: [
      {
        heading: "Why ordinary color-eraser tools ruin portrait photos",
        paragraphs: [
          "Simple flood-fill background removers only compare pixel color brightness. Whenever hair strands, eyeglasses, white shirts, or skin shadows sit near the backdrop color, basic erasers cut holes straight through faces or leave jagged fringes.",
        ],
      },
      {
        heading: "How neural segmentation + automatic face lock fixes cutout errors",
        paragraphs: [
          "Open Remove & Change Background on Webhurry to run browser-side neural subject segmentation paired with automatic face detection. Facial features are locked against accidental erasure, while hair and shoulders separate cleanly from busy rooms or outdoor scenes. Once extracted, click Pure White, Passport Blue, Transparent PNG, or upload any custom backdrop photo in real time.",
        ],
      },
    ],
  },
  {
    slug: "create-a4-passport-size-photo-print-sheet",
    title: "How to Arrange & Print Passport Size Photos on A4 Paper at Home",
    description:
      "Create true-to-millimeter 35×45 mm A4 printable passport photo sheets with optional white/blue background change, custom margins, cut borders, and 300 DPI PDF export.",
    readTimeMinutes: 4,
    updatedAt: "2026-12-05",
    categoryLabel: "Indian Document Prep",
    relatedToolSlugs: [
      "passport-photo-sheet-maker",
      "remove-background",
      "passport-photo-resizer",
      "signature-resizer",
    ],
    sections: [
      {
        heading: "Formatting exact millimeter dimensions without cropping heads",
        paragraphs: [
          "Indian passport, visa, and job forms generally use 35×45 mm photos (or 2×2 inch / 51×51 mm for US/overseas visas). Webhurry's Passport Photo A4 Print Sheet Maker automatically locates faces and eyes inside your portrait so every copy leaves natural headroom and centered shoulders before tiling 25 to 30 crisp copies onto one A4 sheet.",
        ],
      },
      {
        heading: "Printing at exact 100% scale cleanly",
        paragraphs: [
          "Turn on Change Photo Background if you want an instant pure white or passport blue backdrop, adjust margins between photos and scissor cut guides, and download the 300 DPI Print PDF. In your printer dialog, select Actual Size / 100% Scale (disable Fit to Page) so every photo measures an exact 35×45 mm after trimming.",
        ],
      },
    ],
  },
];

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
