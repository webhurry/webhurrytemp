import type { ToolDefinition } from "@/lib/tool-types";

export const CONVERT_TOOLS: ToolDefinition[] = [
  {
    slug: "pdf-to-jpg",
    name: "PDF to JPG",
    nameHi: "PDF से JPG",
    category: "convert",
    shortDescription: "Render PDF pages as crisp JPG images with DPI and quality controls.",
    shortDescriptionHi: "PDF के पेजों को उच्च गुणवत्ता वाली JPG इमेज में बदलें।",
    seoTitle: "Convert PDF to JPG Online Free — High-DPI Browser Renderer | Webhurry",
    seoDescription: "Convert every PDF page into JPG images right in your browser with selectable DPI scale, quality slider, and single-click ZIP download.",
    icon: "Image",
    interactionMode: "pdf-to-image",
    isClientSide: true,
    popularRank: 4,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Pages are converted right on your device. Nothing is uploaded.",
    howToSteps: [
      "Upload your PDF document.",
      "Select rendering resolution (1x, 2x, or 3x DPI) and JPG quality.",
      "Click Convert to JPG and download single pages or all pages as a ZIP."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended. Multi-page PDFs export as a .zip of JPG images.",
    faqs: [
      {
        question: "Which DPI scale should I choose?",
        answer: "Use 1.5x–2x for sharp web/screen viewing, or 3x when you need crisp zoomable images of small text."
      }
    ],
    relatedSlugs: ["pdf-to-png", "pdf-to-webp", "image-to-pdf", "compress-image"],
    keywords: ["pdf to jpg", "pdf to jpeg", "save pdf pages as images"]
  },
  {
    slug: "pdf-to-png",
    name: "PDF to PNG",
    nameHi: "PDF से PNG",
    category: "convert",
    shortDescription: "Export PDF pages as lossless PNG images with sharp text edges.",
    shortDescriptionHi: "PDF पेजों को लॉसलेस PNG इमेज के रूप में सेव करें।",
    seoTitle: "Convert PDF to PNG Online Free — Lossless Page Export | Webhurry",
    seoDescription: "Turn PDF pages into sharp lossless PNG files locally in your browser without compression artifacts or uploads.",
    icon: "FileImage",
    interactionMode: "pdf-to-image",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Pages are converted privately right on your device.",
    howToSteps: [
      "Upload your PDF file.",
      "Choose output quality (1x, 2x, or 3x clarity).",
      "Convert and download individual PNGs or a combined ZIP."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended.",
    faqs: [
      {
        question: "When is PNG better than JPG for PDF pages?",
        answer: "PNG keeps edges crisp with zero blurriness, making text, tables, and diagrams look much sharper than JPG."
      }
    ],
    relatedSlugs: ["pdf-to-jpg", "pdf-to-webp", "image-to-pdf", "convert-image"],
    keywords: ["pdf to png", "export pdf as png", "lossless pdf image"]
  },
  {
    slug: "pdf-to-webp",
    name: "PDF to WebP",
    nameHi: "PDF से WebP",
    category: "convert",
    shortDescription: "Convert PDF pages into modern, lightweight WebP images for the web.",
    shortDescriptionHi: "PDF पेजों को हल्की WebP इमेज में बदलें।",
    seoTitle: "Convert PDF to WebP Online Free — Compact Web Images | Webhurry",
    seoDescription: "Render PDF pages directly to WebP images in your browser for faster website embeds and smaller file sizes.",
    icon: "Sparkles",
    interactionMode: "pdf-to-image",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "All rendering and WebP encoding occur locally in your browser.",
    howToSteps: [
      "Upload your PDF document.",
      "Adjust resolution and WebP quality.",
      "Convert and download your WebP images or ZIP bundle."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended.",
    faqs: [
      {
        question: "How much smaller is WebP compared to PNG or JPG?",
        answer: "WebP typically produces 25–35% smaller files than equivalent-quality JPGs while keeping clean edges."
      }
    ],
    relatedSlugs: ["pdf-to-jpg", "pdf-to-png", "convert-image", "compress-image"],
    keywords: ["pdf to webp", "convert pdf to webp", "pdf web image"]
  },
  {
    slug: "pdf-to-text",
    name: "PDF to Text",
    nameHi: "PDF से टेक्स्ट",
    category: "convert",
    shortDescription: "Extract selectable text from PDF documents into plain text (.txt).",
    shortDescriptionHi: "PDF दस्तावेज़ से टेक्स्ट निकालकर .txt फ़ाइल बनाएं।",
    seoTitle: "PDF to Text Converter Online Free — Extract Text Locally | Webhurry",
    seoDescription: "Extract all readable text from PDF pages in your browser, copy to clipboard, or download as a clean .txt file.",
    icon: "FileText",
    interactionMode: "pdf-to-text",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Text is read directly on your device. Nothing is sent to any server.",
    limitationNote: "Works on PDFs that contain embedded text. For scanned image PDFs, use our Hindi & English PDF Text Extractor (OCR) tool.",
    howToSteps: [
      "Upload a PDF with selectable text.",
      "Optionally toggle page separator headers.",
      "Preview the extracted text, copy it, or download as .txt."
    ],
    supportedFormatsSummary: "Searchable PDF (.pdf). Scanned PDFs require OCR.",
    faqs: [
      {
        question: "What if the output is blank on a scanned PDF?",
        answer: "Scanned PDFs contain images without text layers. Switch to our Hindi & English PDF Text Extractor tool to run in-browser OCR."
      }
    ],
    relatedSlugs: ["hindi-pdf-text-extractor", "pdf-to-html", "text-to-pdf", "pdf-health-checker"],
    keywords: ["pdf to text", "extract text from pdf", "pdf to txt"]
  },
  {
    slug: "pdf-to-html",
    name: "PDF to HTML",
    nameHi: "PDF से HTML",
    category: "convert",
    shortDescription: "Convert structured PDF text into clean, semantic HTML markup.",
    shortDescriptionHi: "PDF टेक्स्ट को साफ-सुथरे HTML कोड में बदलें।",
    seoTitle: "Convert PDF to HTML Online Free — Clean Semantic Markup | Webhurry",
    seoDescription: "Transform PDF page text into clean semantic HTML (<section>, <h2>, <p>) right in your browser without bloated inline positioning.",
    icon: "Code2",
    interactionMode: "pdf-to-html",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "HTML generation runs locally in your browser.",
    limitationNote: "Extracts structured text paragraphs and headings per page into clean HTML; complex multi-column magazine layouts and vector diagrams are simplified to semantic text flow.",
    howToSteps: [
      "Upload a searchable PDF.",
      "Generate clean semantic HTML output.",
      "Preview the rendered HTML or copy/download the .html file."
    ],
    supportedFormatsSummary: "Searchable PDF (.pdf).",
    faqs: [
      {
        question: "Does it preserve exact magazine columns and graphics?",
        answer: "No — Webhurry intentionally exports clean semantic HTML text blocks rather than fragile absolute-positioned divs."
      }
    ],
    relatedSlugs: ["pdf-to-text", "text-to-pdf", "pdf-health-checker", "hindi-pdf-text-extractor"],
    keywords: ["pdf to html", "convert pdf to html", "extract html from pdf"]
  },
  {
    slug: "image-to-pdf",
    name: "Image to PDF",
    nameHi: "इमेज से PDF",
    category: "convert",
    shortDescription: "Convert JPG, PNG, WebP, or HEIC images into a single ordered PDF.",
    shortDescriptionHi: "JPG, PNG, WebP या HEIC फ़ोटो को एक PDF फ़ाइल में बदलें।",
    seoTitle: "Image to PDF Converter Online Free — JPG, PNG, WebP, HEIC | Webhurry",
    seoDescription: "Combine JPG, PNG, WebP, and HEIC photos into an A4, Letter, or auto-sized PDF with margin and orientation options in your browser.",
    icon: "Images",
    interactionMode: "image-to-pdf",
    isClientSide: true,
    popularRank: 5,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"],
    maxRecommendedMb: 120,
    multipleFiles: true,
    privacyNote: "Images are decoded and embedded into a PDF directly in your browser. Zero upload.",
    howToSteps: [
      "Add one or more JPG, PNG, WebP, or HEIC images.",
      "Reorder images and select page size (Auto fit, A4, Letter), orientation, and margins.",
      "Click Create PDF and download immediately."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP, HEIC/HEIF. Batch multi-image support.",
    faqs: [
      {
        question: "Are iPhone HEIC photos supported?",
        answer: "Yes. HEIC/HEIF photos are decoded locally in your browser before embedding into the PDF."
      }
    ],
    relatedSlugs: ["certificates-to-pdf", "merge-pdf", "compress-pdf", "convert-image"],
    keywords: ["image to pdf", "jpg to pdf", "png to pdf", "heic to pdf"]
  },
  {
    slug: "text-to-pdf",
    name: "Text to PDF",
    nameHi: "टेक्स्ट से PDF",
    category: "convert",
    shortDescription: "Turn typed text or .txt/.md files into a cleanly formatted PDF document.",
    shortDescriptionHi: "टेक्स्ट या .txt/.md फ़ाइल को साफ PDF दस्तावेज़ में बदलें।",
    seoTitle: "Text to PDF Converter Online Free — Clean Formatting | Webhurry",
    seoDescription: "Paste text or upload a .txt/.md file and export a cleanly paginated A4 or US Letter PDF right in your browser.",
    icon: "FileType2",
    interactionMode: "text-to-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["text/plain", "text/markdown"],
    acceptedExtensions: [".txt", ".md"],
    maxRecommendedMb: 20,
    multipleFiles: false,
    privacyNote: "Text formatting and PDF creation run privately right on your device.",
    limitationNote: "Supports English, Hindi (Devanagari), and global scripts smoothly inside the generated PDF.",
    howToSteps: [
      "Paste text into the editor or upload a .txt / .md file.",
      "Choose page size (A4 or Letter), font style, font size, and margin.",
      "Click Generate PDF and download."
    ],
    supportedFormatsSummary: "Direct text input or .txt / .md files.",
    faqs: [
      {
        question: "Does Text to PDF wrap long lines and create multiple pages automatically?",
        answer: "Yes. Text automatically wraps within your chosen margin and creates additional pages as needed."
      }
    ],
    relatedSlugs: ["pdf-to-text", "image-to-pdf", "add-page-numbers", "merge-pdf"],
    keywords: ["text to pdf", "txt to pdf", "convert notes to pdf"]
  },
  {
    slug: "word-to-pdf",
    name: "Word to PDF",
    nameHi: "Word से PDF",
    category: "convert",
    shortDescription: "Convert Word (.docx / .doc / .rtf) documents into crisp PDF pages in your browser.",
    shortDescriptionHi: "Word (.docx / .doc) दस्तावेज़ों को बिना अपलोड किए PDF में बदलें।",
    seoTitle: "Word to PDF Converter Online Free — DOCX to PDF in Browser | Webhurry",
    seoDescription: "Convert Microsoft Word (.docx, .doc, .rtf) headings, tables, lists, and embedded images into a clean A4 or US Letter PDF directly on your device.",
    icon: "FileText",
    interactionMode: "word-to-pdf",
    isClientSide: true,
    popularRank: 6,
    acceptedMimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "application/rtf",
      "text/plain",
      "text/html",
    ],
    acceptedExtensions: [".docx", ".doc", ".rtf", ".txt", ".html"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Word parsing and PDF rendering execute 100% locally in browser memory.",
    limitationNote: "Full headings, tables, lists, and embedded media are preserved for modern .docx files; legacy binary .doc files extract readable text.",
    howToSteps: [
      "Upload or drag and drop your .docx (or .doc / .rtf) file.",
      "Choose A4 or US Letter page size.",
      "Click Word to PDF and download your converted PDF instantly."
    ],
    supportedFormatsSummary: "Word (.docx, .doc), RTF (.rtf), Plain Text (.txt), HTML (.html).",
    faqs: [
      {
        question: "Are my confidential Word documents uploaded to a server?",
        answer: "Never. All XML unpacking and PDF page generation run offline inside your own browser."
      }
    ],
    relatedSlugs: ["pdf-to-word", "excel-to-pdf", "ppt-to-pdf", "file-opener"],
    keywords: ["word to pdf", "docx to pdf", "doc to pdf", "convert word to pdf free"]
  },
  {
    slug: "pdf-to-word",
    name: "PDF to Word",
    nameHi: "PDF से Word",
    category: "convert",
    shortDescription: "Convert PDF documents into editable Microsoft Word (.docx) files locally.",
    shortDescriptionHi: "PDF दस्तावेज़ को एडिट करने योग्य Word (.docx) फ़ाइल में बदलें।",
    seoTitle: "PDF to Word (DOCX) Converter Online Free — Editable DOCX | Webhurry",
    seoDescription: "Turn searchable PDF pages into structured, editable .docx Word documents with headings and paragraphs right in your browser.",
    icon: "FileText",
    interactionMode: "pdf-to-word",
    isClientSide: true,
    popularRank: 7,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "PDF text extraction and .docx packaging happen completely on your device.",
    limitationNote: "Works on searchable PDFs containing embedded text; scanned image PDFs should be run through Hindi & English PDF OCR first.",
    howToSteps: [
      "Upload any searchable PDF file.",
      "Click PDF to Word to reconstruct headings and paragraphs.",
      "Preview the text and download the real .docx document."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended.",
    faqs: [
      {
        question: "Will the output open in Microsoft Word and Google Docs?",
        answer: "Yes. Webhurry builds a valid OpenXML .docx package compatible with Microsoft Word, Google Docs, and LibreOffice."
      }
    ],
    relatedSlugs: ["word-to-pdf", "pdf-to-excel", "pdf-to-text", "file-opener"],
    keywords: ["pdf to word", "pdf to docx", "convert pdf to editable word"]
  },
  {
    slug: "excel-to-pdf",
    name: "Excel to PDF",
    nameHi: "Excel से PDF",
    category: "convert",
    shortDescription: "Convert Excel (.xlsx / .csv) workbooks into cleanly bordered PDF tables.",
    shortDescriptionHi: "Excel (.xlsx / .csv) शीट्स को साफ PDF तालिकाओं में बदलें।",
    seoTitle: "Excel to PDF Converter Online Free — XLSX & CSV to PDF | Webhurry",
    seoDescription: "Export Excel (.xlsx, .xls, .csv) spreadsheets into neat bordered A4 or Landscape PDF pages locally with multi-sheet support.",
    icon: "FileSpreadsheet",
    interactionMode: "excel-to-pdf",
    isClientSide: true,
    acceptedMimeTypes: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
      "text/tab-separated-values",
    ],
    acceptedExtensions: [".xlsx", ".xls", ".csv", ".tsv"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Financial sheets and tables never leave your browser.",
    howToSteps: [
      "Drop your .xlsx or .csv spreadsheet.",
      "Choose A4/Letter size and Portrait, Landscape, or Auto-Fit orientation.",
      "Generate and download your multi-page PDF report."
    ],
    supportedFormatsSummary: "Excel (.xlsx, .xls), CSV (.csv), TSV (.tsv).",
    faqs: [
      {
        question: "What happens if my spreadsheet has many columns?",
        answer: "Auto Fit automatically switches wide sheets (6+ columns) to Landscape orientation so columns remain readable without clipping."
      }
    ],
    relatedSlugs: ["pdf-to-excel", "word-to-pdf", "ppt-to-pdf", "file-opener"],
    keywords: ["excel to pdf", "xlsx to pdf", "csv to pdf", "spreadsheet to pdf"]
  },
  {
    slug: "pdf-to-excel",
    name: "PDF to Excel",
    nameHi: "PDF से Excel",
    category: "convert",
    shortDescription: "Extract tabular data and columns from PDFs into real Excel (.xlsx) spreadsheets.",
    shortDescriptionHi: "PDF की तालिकाओं और डेटा को सीधे Excel (.xlsx) फ़ाइल में निकालें।",
    seoTitle: "PDF to Excel (XLSX) Converter Online Free — Extract Tables | Webhurry",
    seoDescription: "Detect aligned PDF rows and columns in-browser and export multi-sheet Excel (.xlsx) workbooks plus CSV copies privately.",
    icon: "FileSpreadsheet",
    interactionMode: "pdf-to-excel",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Invoices, bank statements, and marksheets are parsed strictly on your device.",
    limitationNote: "Best for digital PDFs with selectable table text; numeric values are stored cleanly as numbers in Excel cells.",
    howToSteps: [
      "Upload your PDF containing tables or reports.",
      "Click PDF to Excel to group rows and align columns.",
      "Inspect the live table preview and download the .xlsx workbook or CSV."
    ],
    supportedFormatsSummary: "Searchable PDF (.pdf).",
    faqs: [
      {
        question: "Are numbers exported as real Excel numbers?",
        answer: "Yes — numeric cells (outside header rows) are written as Excel numeric values so SUM/AVERAGE formulas work immediately."
      }
    ],
    relatedSlugs: ["excel-to-pdf", "pdf-to-word", "file-opener", "pdf-to-text"],
    keywords: ["pdf to excel", "pdf to xlsx", "extract table from pdf", "pdf table to csv"]
  },
  {
    slug: "ppt-to-pdf",
    name: "PPT to PDF",
    nameHi: "PPT से PDF",
    category: "convert",
    shortDescription: "Convert PowerPoint (.pptx / .ppt) decks into crisp 16:9 widescreen PDF slides.",
    shortDescriptionHi: "PowerPoint (.pptx) स्लाइड्स को 16:9 वाइडस्क्रीन PDF में बदलें।",
    seoTitle: "PPT / PPTX to PDF Converter Online Free — Slide Deck to PDF | Webhurry",
    seoDescription: "Convert PowerPoint (.pptx, .ppt) presentations into crisp 16:9 PDF slides with titles, bullet points, tables, images, and optional notes in your browser.",
    icon: "Presentation",
    interactionMode: "ppt-to-pdf",
    isClientSide: true,
    acceptedMimeTypes: [
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.ms-powerpoint",
    ],
    acceptedExtensions: [".pptx", ".ppt"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Presentations stay strictly on your device during slide rendering.",
    howToSteps: [
      "Upload a PowerPoint (.pptx or .ppt) file.",
      "Optionally enable speaker notes below each slide.",
      "Click PPT to PDF and download your printable 16:9 deck."
    ],
    supportedFormatsSummary: "PowerPoint (.pptx, .ppt) up to 100 MB recommended.",
    faqs: [
      {
        question: "Does it include tables, images, and speaker notes from slides?",
        answer: "Yes. Titles, bullets, embedded slide images, tables, and optional speaker notes are rendered cleanly for modern .pptx files."
      }
    ],
    relatedSlugs: ["word-to-pdf", "excel-to-pdf", "file-opener", "compress-pdf"],
    keywords: ["ppt to pdf", "pptx to pdf", "powerpoint to pdf", "slides to pdf"]
  },
  {
    slug: "file-opener",
    name: "Universal File Opener",
    nameHi: "यूनिवर्सल फाइल ओपनर",
    category: "convert",
    shortDescription: "Open and preview ANY file right inside your browser—no external apps needed.",
    shortDescriptionHi: "PDF, Word, Excel, PPT, फ़ोटो, वीडियो, ZIP या कोड—कोई भी फ़ाइल सीधे ब्राउज़र में खोलें।",
    seoTitle: "Universal File Opener Online Free — Open Any File Type in Browser | Webhurry",
    seoDescription: "Instantly open and preview PDF, Word (.docx), Excel (.xlsx/.csv), PowerPoint (.pptx), images, audio, video, ZIP archives, JSON, Markdown, code, and unknown binary files without installing apps.",
    icon: "FolderOpen",
    interactionMode: "file-opener",
    isClientSide: true,
    popularRank: 8,
    acceptedMimeTypes: [],
    acceptedExtensions: ["*"],
    maxRecommendedMb: 120,
    multipleFiles: true,
    privacyNote: "Every file is inspected, decoded, and previewed locally on your device. Zero upload.",
    howToSteps: [
      "Select, drag from folder, or Ctrl+V / Cmd+V paste one or multiple files of any format.",
      "Switch tabs to preview PDFs, Office docs, spreadsheets, slides, media, ZIP contents, code, or hex dumps.",
      "Inspect nested files inside ZIP archives or save copies directly without external software."
    ],
    supportedFormatsSummary: "PDF, DOCX/DOC, XLSX/CSV/TSV, PPTX/PPT, JPG/PNG/WebP/SVG, MP4/WebM/MP3/WAV, ZIP (browse & open inner files), JSON/Markdown/HTML/Code, and raw Hex inspector for unknown binaries.",
    faqs: [
      {
        question: "What if I upload a ZIP archive or a file with a missing extension?",
        answer: "Webhurry inspects true magic-byte signatures to identify disguised files, shows a SHA-256 fingerprint, lets you open files inside ZIPs in new tabs, and falls back to a hex + ASCII inspector for unknown binaries."
      }
    ],
    relatedSlugs: ["word-to-pdf", "pdf-to-word", "excel-to-pdf", "pdf-health-checker"],
    keywords: ["universal file opener", "open any file online", "view docx online", "xlsx viewer", "pptx viewer", "zip viewer"]
  }
];
