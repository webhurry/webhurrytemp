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
];

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
