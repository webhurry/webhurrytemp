export type ToolCategoryId = "pdf" | "convert" | "image" | "indian-docs";

export type ToolInteractionMode =
  | "merge-pdf"
  | "split-pdf"
  | "compress-pdf"
  | "rotate-pdf"
  | "reorder-pdf"
  | "delete-pdf-pages"
  | "extract-pdf-pages"
  | "duplicate-pdf-pages"
  | "crop-pdf"
  | "resize-pdf"
  | "add-page-numbers"
  | "add-watermark"
  | "flatten-pdf"
  | "repair-pdf"
  | "protect-pdf"
  | "unlock-pdf"
  | "pdf-metadata-editor"
  | "pdf-health-checker"
  | "redact-pdf"
  | "sign-pdf"
  | "pdf-to-image"
  | "pdf-to-text"
  | "pdf-to-html"
  | "image-to-pdf"
  | "text-to-pdf"
  | "word-to-pdf"
  | "pdf-to-word"
  | "excel-to-pdf"
  | "pdf-to-excel"
  | "ppt-to-pdf"
  | "file-opener"
  | "compress-image"
  | "resize-image"
  | "crop-image"
  | "rotate-image"
  | "convert-image"
  | "remove-background"
  | "watermark-remover"
  | "passport-photo-resizer"
  | "signature-resizer"
  | "reduce-image-kb"
  | "reduce-pdf-kb"
  | "photo-signature-merger"
  | "certificates-to-pdf"
  | "exam-form-pdf-maker"
  | "hindi-ocr"
  | "hindi-pdf-text"
  | "drive-search"
  | "ai-content-detector"
  | "passport-photo-sheet"
  | "emi-calculator"
  | "linkedin-rewind";

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  slug: string;
  name: string;
  nameHi: string;
  category: ToolCategoryId;
  shortDescription: string;
  shortDescriptionHi: string;
  seoTitle: string;
  seoDescription: string;
  icon: string;
  interactionMode: ToolInteractionMode;
  isClientSide: boolean;
  popularRank?: number;
  acceptedMimeTypes: string[];
  acceptedExtensions: string[];
  maxRecommendedMb: number;
  multipleFiles: boolean;
  privacyNote: string;
  limitationNote?: string;
  howToSteps: string[];
  supportedFormatsSummary: string;
  faqs: ToolFaq[];
  relatedSlugs: string[];
  keywords: string[];
}

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  name: string;
  nameHi: string;
  description: string;
  href: string;
}
