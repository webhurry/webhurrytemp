import type { ToolDefinition } from "@/lib/tool-types";

export const PDF_TOOLS: ToolDefinition[] = [
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    nameHi: "PDF मर्ज करें",
    category: "pdf",
    shortDescription: "Combine multiple PDFs into one ordered file right in your browser.",
    shortDescriptionHi: "कई PDF फ़ाइलों को क्रम में जोड़कर एक PDF बनाएं।",
    seoTitle: "Merge PDF Files Online Free — Fast & Private Combiner | Webhurry",
    seoDescription: "Combine two or more PDF files in exact order without uploading them. Drag, reorder with keyboard or mouse, and download one merged PDF.",
    icon: "Layers",
    interactionMode: "merge-pdf",
    isClientSide: true,
    popularRank: 1,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 120,
    multipleFiles: true,
    privacyNote: "Your PDFs are combined right on your device. Nothing is uploaded to any server.",
    howToSteps: [
      "Select or drag two or more PDF documents into the upload box.",
      "Reorder files using the Up/Down buttons or drag handles until the sequence is right.",
      "Click Merge PDF to combine your files cleanly.",
      "Download your merged PDF immediately."
    ],
    supportedFormatsSummary: "PDF (.pdf). Recommended total size under 120 MB for best speed on your device.",
    faqs: [
      {
        question: "Does merging PDFs reduce image or text quality?",
        answer: "No. Pages are combined at their original quality without blurring images or altering text."
      },
      {
        question: "Can I merge password-protected PDFs?",
        answer: "Encrypted PDFs must be unlocked first with their valid password before their pages can be copied into a merged document."
      },
      {
        question: "Is there a limit on how many PDFs I can combine?",
        answer: "There is no artificial file count limit, though keeping total combined size under 120 MB avoids browser tab memory limits."
      }
    ],
    relatedSlugs: ["split-pdf", "reorder-pdf-pages", "compress-pdf", "add-page-numbers"],
    keywords: ["merge pdf", "combine pdf", "join pdf files", "pdf combiner"]
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    nameHi: "PDF विभाजित करें",
    category: "pdf",
    shortDescription: "Separate a PDF by page ranges, fixed intervals, or single-page files.",
    shortDescriptionHi: "PDF को पेज रेंज या अलग-अलग पेजों में विभाजित करें।",
    seoTitle: "Split PDF Pages Online Free — Extract Ranges & ZIP Export | Webhurry",
    seoDescription: "Split large PDF files into smaller documents by page ranges, every N pages, or individual pages packaged in a ZIP archive locally.",
    icon: "Scissors",
    interactionMode: "split-pdf",
    isClientSide: true,
    popularRank: 3,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Splitting runs completely in your browser. Your document never leaves your device.",
    howToSteps: [
      "Upload the PDF document you want to split.",
      "Choose a split mode: custom page ranges (e.g., 1-3, 4-8), fixed intervals, or every page individually.",
      "Preview the resulting output parts.",
      "Download a single PDF or a ZIP bundle containing all split files."
    ],
    supportedFormatsSummary: "Single PDF (.pdf) up to 100 MB recommended. Multi-file outputs download as a .zip archive.",
    faqs: [
      {
        question: "How do I write custom page ranges?",
        answer: "Separate ranges with commas, such as 1-3, 5, 7-10. Each range becomes its own output PDF inside the ZIP download."
      },
      {
        question: "Are bookmarks or fonts preserved in split PDFs?",
        answer: "Fonts, vector text, and page graphics inside each extracted page are preserved cleanly."
      }
    ],
    relatedSlugs: ["extract-pdf-pages", "delete-pdf-pages", "merge-pdf", "reorder-pdf-pages"],
    keywords: ["split pdf", "divide pdf", "cut pdf pages", "separate pdf"]
  },
  {
    slug: "compress-pdf",
    name: "Compress PDF",
    nameHi: "PDF कंप्रेस करें",
    category: "pdf",
    shortDescription:
      "Reduce file size while optimizing for maximum PDF quality — or set an exact KB limit without losing readability.",
    shortDescriptionHi:
      "अधिकतम PDF गुणवत्ता बनाए रखते हुए फ़ाइल का आकार घटाएं, या सटीक KB सीमा चुनें।",
    seoTitle:
      "Compress PDF Online Free — Maximum Quality & Target KB Leveler | Webhurry",
    seoDescription:
      "Reduce PDF file size while optimizing for maximum PDF quality using Extreme, Recommended, or Less compression — or set an exact target KB limit locally in your browser.",
    icon: "Minimize2",
    interactionMode: "compress-pdf",
    isClientSide: true,
    popularRank: 2,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Compression happens right on your device. Your files are never uploaded.",
    limitationNote:
      "Use Recommended or Extreme compression for maximum file reduction, Less compression for minimal quality change, or the KB leveler to hit a strict upload limit.",
    howToSteps: [
      "Drop your PDF into the uploader.",
      "Choose Extreme compression, Recommended compression, or Less compression — or set your exact target size using the KB leveler.",
      "Click Compress PDF and compare the before and after file sizes.",
      "Download the smaller PDF."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 100 MB recommended. Works best on scanned or photo-rich documents.",
    faqs: [
      {
        question: "What is the difference between Extreme, Recommended, and Less compression?",
        answer: "Extreme compression delivers the highest size reduction, Recommended compression balances clear visuals with tight file size savings, and Less compression preserves maximum detail with lighter size reduction."
      },
      {
        question: "How do I compress a PDF to an exact KB size?",
        answer: "Turn on Set exact target size (KB) and slide the leveler or type your exact KB limit. Webhurry will adaptively tighten the PDF until it fits your target."
      }
    ],
    relatedSlugs: ["reduce-pdf-size-kb", "merge-pdf", "pdf-health-checker", "pdf-to-jpg"],
    keywords: ["compress pdf", "shrink pdf", "reduce pdf size", "pdf optimizer"]
  },
  {
    slug: "rotate-pdf",
    name: "Rotate PDF",
    nameHi: "PDF पेज घुमाएं",
    category: "pdf",
    shortDescription: "Rotate individual PDF pages or the whole file by 90°, 180°, or 270°.",
    shortDescriptionHi: "PDF के एक या सभी पेजों को 90°, 180° या 270° पर घुमाएं।",
    seoTitle: "Rotate PDF Pages Online Free — Per-Page Preview | Webhurry",
    seoDescription: "Fix sideways or upside-down PDF pages individually or all at once with instant visual thumbnails right in your browser.",
    icon: "RotateCw",
    interactionMode: "rotate-pdf",
    isClientSide: true,
    popularRank: 8,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Page rotation updates PDF page metadata locally in your browser without uploading.",
    howToSteps: [
      "Open a PDF file to view thumbnails of every page.",
      "Rotate individual pages left or right, or apply a rotation to all pages at once.",
      "Save and download your properly oriented PDF."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 100 MB recommended.",
    faqs: [
      {
        question: "Does rotating a PDF re-compress its images?",
        answer: "No. Rotation sets the PDF page rotation dictionary directly, keeping original quality intact."
      }
    ],
    relatedSlugs: ["reorder-pdf-pages", "crop-pdf", "delete-pdf-pages", "merge-pdf"],
    keywords: ["rotate pdf", "turn pdf page", "fix upside down pdf"]
  },
  {
    slug: "reorder-pdf-pages",
    name: "Reorder PDF Pages",
    nameHi: "PDF पेज क्रम बदलें",
    category: "pdf",
    shortDescription: "Rearrange PDF pages visually with drag-and-drop or keyboard controls.",
    shortDescriptionHi: "थंबनेल ग्रिड में PDF पेजों का क्रम आसानी से बदलें।",
    seoTitle: "Reorder PDF Pages Online Free — Visual Page Organizer | Webhurry",
    seoDescription: "Move PDF pages into any order with a keyboard-accessible thumbnail organizer. No upload required.",
    icon: "ArrowUpDown",
    interactionMode: "reorder-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Page previews and reordering happen privately right on your device.",
    howToSteps: [
      "Upload a multi-page PDF.",
      "Move pages earlier or later using drag handles or the Move Earlier / Move Later keyboard buttons.",
      "Click Save Reordered PDF and download."
    ],
    supportedFormatsSummary: "Multi-page PDF (.pdf) up to 100 MB recommended.",
    faqs: [
      {
        question: "Can I reorder pages using only a keyboard?",
        answer: "Yes. Every page card includes accessible Move Earlier and Move Later buttons alongside pointer drag handles."
      }
    ],
    relatedSlugs: ["delete-pdf-pages", "rotate-pdf", "extract-pdf-pages", "merge-pdf"],
    keywords: ["reorder pdf pages", "rearrange pdf", "sort pdf pages"]
  },
  {
    slug: "delete-pdf-pages",
    name: "Delete PDF Pages",
    nameHi: "PDF पेज हटाएं",
    category: "pdf",
    shortDescription: "Select unwanted pages from a PDF, confirm removal, and save the rest.",
    shortDescriptionHi: "PDF से अनावश्यक पेज चुनकर हटाएं और नई फ़ाइल सेव करें।",
    seoTitle: "Delete Pages from PDF Online Free — Instant Preview | Webhurry",
    seoDescription: "Remove blank or unwanted pages from any PDF in your browser with preview thumbnails and confirmation before saving.",
    icon: "Trash2",
    interactionMode: "delete-pdf-pages",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Pages are removed right on your device. Your original file stays untouched.",
    howToSteps: [
      "Upload your PDF to preview all page thumbnails.",
      "Click or toggle the pages you want to remove (or enter page numbers).",
      "Confirm the page deletion and download the updated PDF."
    ],
    supportedFormatsSummary: "PDF (.pdf) with at least 2 pages so at least 1 page remains.",
    faqs: [
      {
        question: "Does this modify my original file?",
        answer: "No. Webhurry generates a brand-new PDF download with the selected pages omitted; your original file stays untouched."
      }
    ],
    relatedSlugs: ["extract-pdf-pages", "reorder-pdf-pages", "split-pdf", "compress-pdf"],
    keywords: ["delete pdf pages", "remove pages from pdf", "trim pdf"]
  },
  {
    slug: "extract-pdf-pages",
    name: "Extract PDF Pages",
    nameHi: "PDF पेज निकालें",
    category: "pdf",
    shortDescription: "Pull selected pages into a new PDF or export each as a separate file.",
    shortDescriptionHi: "चुने हुए पेजों को अलग नई PDF फ़ाइल में निकालें।",
    seoTitle: "Extract Pages from PDF Online Free — Single or ZIP | Webhurry",
    seoDescription: "Select specific PDF pages by clicking thumbnails or typing ranges, then export them as one PDF or individual files in a ZIP.",
    icon: "FileOutput",
    interactionMode: "extract-pdf-pages",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Extraction happens locally in your browser without transmitting any pages.",
    howToSteps: [
      "Upload the source PDF.",
      "Pick the pages you want to keep via thumbnails or page range input.",
      "Choose combined PDF or separate files (ZIP) and export."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 100 MB recommended.",
    faqs: [
      {
        question: "What is the difference between Split PDF and Extract PDF Pages?",
        answer: "Split divides a full PDF into multiple chunks by ranges or intervals, whereas Extract lets you hand-pick specific pages into a clean new document."
      }
    ],
    relatedSlugs: ["split-pdf", "delete-pdf-pages", "duplicate-pdf-pages", "merge-pdf"],
    keywords: ["extract pdf pages", "save selected pdf pages", "pull pages from pdf"]
  },
  {
    slug: "duplicate-pdf-pages",
    name: "Duplicate PDF Pages",
    nameHi: "PDF पेज डुप्लिकेट करें",
    category: "pdf",
    shortDescription: "Repeat specific PDF pages multiple times or insert copies inline.",
    shortDescriptionHi: "PDF के किसी भी पेज की एक से अधिक प्रतियां जोड़ें।",
    seoTitle: "Duplicate PDF Pages Online Free — Repeat Pages Locally | Webhurry",
    seoDescription: "Clone selected pages inside a PDF one or more times for handouts, forms, or print layouts without uploading.",
    icon: "Copy",
    interactionMode: "duplicate-pdf-pages",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Pages are duplicated privately right on your device.",
    howToSteps: [
      "Upload your PDF document.",
      "Choose which page(s) to duplicate and how many copies to insert.",
      "Save and download the updated PDF."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended.",
    faqs: [
      {
        question: "Where are duplicated pages placed?",
        answer: "You can insert copies immediately after each selected page or append them to the end of the document."
      }
    ],
    relatedSlugs: ["reorder-pdf-pages", "extract-pdf-pages", "merge-pdf", "add-page-numbers"],
    keywords: ["duplicate pdf page", "clone pdf page", "repeat pdf pages"]
  },
  {
    slug: "crop-pdf",
    name: "Crop PDF",
    nameHi: "PDF क्रॉप करें",
    category: "pdf",
    shortDescription: "Trim excess margins from PDF pages with live visual preview.",
    shortDescriptionHi: "PDF पेजों के किनारे और अतिरिक्त मार्जिन काटें।",
    seoTitle: "Crop PDF Pages Online Free — Visual Margin Trimmer | Webhurry",
    seoDescription: "Adjust top, right, bottom, and left crop margins on a live PDF preview and apply to the current page or entire document.",
    icon: "Crop",
    interactionMode: "crop-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Your page crops are applied right on your device without uploading anything.",
    limitationNote: "Standard PDF cropping hides outer margins without altering text sharpness. If you want sensitive details permanently erased, use Redact PDF.",
    howToSteps: [
      "Upload your PDF to preview page 1 (or pick any page).",
      "Adjust the top, right, bottom, and left crop margins visually.",
      "Apply the crop to the selected page or all pages and download."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended.",
    faqs: [
      {
        question: "Does cropping permanently remove content outside the frame?",
        answer: "Standard cropping only hides the outer margins while keeping text sharp. Use Redact PDF if you want sensitive information permanently removed."
      }
    ],
    relatedSlugs: ["resize-pdf", "redact-pdf", "rotate-pdf", "compress-pdf"],
    keywords: ["crop pdf", "trim pdf margins", "cut pdf border"]
  },
  {
    slug: "resize-pdf",
    name: "Resize PDF",
    nameHi: "PDF पेज साइज बदलें",
    category: "pdf",
    shortDescription: "Standardize PDF pages to A4, Letter, Legal, A3, or A5 dimensions.",
    shortDescriptionHi: "PDF पेजों को A4, Letter, Legal, A3 या A5 आकार में बदलें।",
    seoTitle: "Resize PDF Pages Online Free — A4, Letter & Standard Sizes | Webhurry",
    seoDescription: "Convert mixed-size PDF pages to uniform A4, US Letter, Legal, A3, or A5 dimensions locally in your browser.",
    icon: "Maximize2",
    interactionMode: "resize-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Page scaling and resizing happen privately right on your device.",
    howToSteps: [
      "Upload a PDF file with any page dimensions.",
      "Pick a target size (A4, Letter, Legal, A3, A5) and orientation (Portrait or Landscape).",
      "Click Resize PDF to scale and center every page cleanly."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended.",
    faqs: [
      {
        question: "Will my page content be stretched or distorted?",
        answer: "No. Content is scaled proportionally to fit inside the target page size and centered cleanly."
      }
    ],
    relatedSlugs: ["crop-pdf", "merge-pdf", "compress-pdf", "add-page-numbers"],
    keywords: ["resize pdf", "change pdf page size", "pdf to a4"]
  },
  {
    slug: "add-page-numbers",
    name: "Add Page Numbers",
    nameHi: "पेज नंबर जोड़ें",
    category: "pdf",
    shortDescription: "Insert customizable page numbers in headers or footers of your PDF.",
    shortDescriptionHi: "PDF के हेडर या फुटर में कस्टम पेज नंबर जोड़ें।",
    seoTitle: "Add Page Numbers to PDF Online Free — Custom Position & Format | Webhurry",
    seoDescription: "Stamp '1', 'Page 1', or 'Page 1 of N' page numbers onto any PDF with font size, margin, and position controls in your browser.",
    icon: "Hash",
    interactionMode: "add-page-numbers",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Page numbers are added privately right on your device.",
    howToSteps: [
      "Upload the PDF document.",
      "Select position (bottom center, bottom right, top right, etc.), format style, starting number, and font size.",
      "Generate and download your numbered PDF."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 100 MB recommended.",
    faqs: [
      {
        question: "Can I skip numbering on the cover page?",
        answer: "Yes. Set 'Start applying from page' to 2 (or any page number) while optionally choosing the starting label number."
      }
    ],
    relatedSlugs: ["add-watermark", "merge-pdf", "resize-pdf", "workflow"],
    keywords: ["add page numbers to pdf", "number pdf pages", "pdf footer numbers"]
  },
  {
    slug: "add-watermark",
    name: "Add Watermark",
    nameHi: "वॉटरमार्क जोड़ें",
    category: "pdf",
    shortDescription: "Stamp custom text or image watermarks onto PDF pages with opacity control.",
    shortDescriptionHi: "PDF पेजों पर टेक्स्ट या इमेज वॉटरमार्क लगाएं।",
    seoTitle: "Add Watermark to PDF Online Free — Text or Logo Stamp | Webhurry",
    seoDescription: "Apply diagonal, centered, or tiled text and PNG/JPG logo watermarks to PDF pages locally with full opacity and angle controls.",
    icon: "Stamp",
    interactionMode: "add-watermark",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Watermarks are stamped directly in your browser. Files never leave your computer.",
    howToSteps: [
      "Upload the PDF file you want to watermark.",
      "Enter watermark text (or upload a PNG/JPG logo), set opacity, font size, rotation angle, and placement.",
      "Apply watermark and download the updated PDF."
    ],
    supportedFormatsSummary: "PDF (.pdf), with optional PNG/JPG watermark image.",
    faqs: [
      {
        question: "Can I make the watermark faint so text remains easy to read?",
        answer: "Yes. Adjust opacity anywhere from 10% to 100% and preview the exact angle and layout before downloading."
      }
    ],
    relatedSlugs: ["protect-pdf", "flatten-pdf", "add-page-numbers", "sign-pdf"],
    keywords: ["add watermark to pdf", "stamp pdf", "confidential watermark pdf"]
  },
  {
    slug: "flatten-pdf",
    name: "Flatten PDF",
    nameHi: "PDF फ्लैटन करें",
    category: "pdf",
    shortDescription: "Bake fillable PDF form fields into static content so values cannot be edited.",
    shortDescriptionHi: "भरने योग्य PDF फ़ॉर्म फ़ील्ड को स्थायी गैर-संपादन योग्य टेक्स्ट में बदलें।",
    seoTitle: "Flatten PDF Forms Online Free — Lock Form Fields | Webhurry",
    seoDescription: "Lock fillable PDF form answers so text stays visible and cannot be edited on any phone or computer.",
    icon: "Layers3",
    interactionMode: "flatten-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Form locking happens right on your device. Nothing is sent anywhere.",
    limitationNote: "Standard locking makes fillable form fields permanent while keeping text sharp. Or pick Full Page Lock to turn every signature, note, and stamp into a flat page image.",
    howToSteps: [
      "Upload a fillable PDF containing form inputs or checkboxes.",
      "Choose Lock Form Fields (keeps text selectable) or Full Page Lock (turns all notes and overlays into flat images).",
      "Download your locked PDF."
    ],
    supportedFormatsSummary: "PDF (.pdf) with fillable form fields, notes, or stamps.",
    faqs: [
      {
        question: "Why flatten a PDF before emailing or submitting it?",
        answer: "Flattening ensures recipients cannot accidentally edit form inputs and prevents mobile viewers from hiding filled field text."
      }
    ],
    relatedSlugs: ["sign-pdf", "protect-pdf", "redact-pdf", "compress-pdf"],
    keywords: ["flatten pdf", "lock pdf form fields", "make pdf non editable"]
  },
  {
    slug: "repair-pdf",
    name: "Repair PDF (Best-Effort)",
    nameHi: "PDF रिपेयर करें",
    category: "pdf",
    shortDescription: "Try recovering damaged or unreadable PDF files automatically.",
    shortDescriptionHi: "क्षतिग्रस्त PDF फ़ाइल की संरचना को ठीक करने का प्रयास करें।",
    seoTitle: "Repair Corrupted PDF Online Free — Best-Effort Recovery | Webhurry",
    seoDescription: "Attempt to recover damaged PDFs directly on your device by rebuilding broken structure or saving readable pages into a new PDF.",
    icon: "Wrench",
    interactionMode: "repair-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 60,
    multipleFiles: false,
    privacyNote: "Recovery attempts run strictly on your device. Nothing is uploaded.",
    limitationNote: "Please note: PDF repair is best-effort. Severely damaged or incomplete files cannot always be fixed, and Webhurry will tell you clearly if recovery is not possible.",
    howToSteps: [
      "Upload the damaged or unreadable PDF file.",
      "Webhurry tries rebuilding the file structure first, and saves readable pages visually if needed.",
      "Review the recovery report and download if pages were recovered."
    ],
    supportedFormatsSummary: "PDF (.pdf). Recovery depends on how much readable data remains in the file.",
    faqs: [
      {
        question: "Can every corrupted PDF be repaired?",
        answer: "No. If essential parts of the file are missing or blanked out, no tool can bring back lost pages. Webhurry reports clearly whether recovery worked."
      }
    ],
    relatedSlugs: ["pdf-health-checker", "flatten-pdf", "compress-pdf", "unlock-pdf"],
    keywords: ["repair pdf", "fix corrupted pdf", "recover damaged pdf"]
  },
  {
    slug: "protect-pdf",
    name: "Protect PDF",
    nameHi: "PDF पासवर्ड सुरक्षा",
    category: "pdf",
    shortDescription: "Lock a PDF with strong password protection right on your device.",
    shortDescriptionHi: "अपने डिवाइस पर मजबूत पासवर्ड से PDF को सुरक्षित करें।",
    seoTitle: "Protect PDF with Password Online Free — Strong Private Encryption | Webhurry",
    seoDescription: "Lock PDF documents with strong password protection right on your device — neither your password nor your file is ever uploaded.",
    icon: "Lock",
    interactionMode: "protect-pdf",
    isClientSide: true,
    popularRank: 6,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 60,
    multipleFiles: false,
    privacyNote: "Your file and password never leave your device. Protection is added right on your device.",
    howToSteps: [
      "Select the PDF you want to lock.",
      "Enter a strong open password (and optional permissions password for printing/copying).",
      "Click Protect PDF and download the locked document."
    ],
    supportedFormatsSummary: "Unencrypted PDF (.pdf) up to 60 MB recommended.",
    faqs: [
      {
        question: "How strong is the password protection?",
        answer: "Webhurry protects PDFs with modern 256-bit security directly on your device, compatible with all major PDF readers."
      },
      {
        question: "Can you recover my password if I forget it?",
        answer: "No. Because neither your file nor password ever touches a server, there is no recovery backdoor. Keep your password somewhere safe."
      }
    ],
    relatedSlugs: ["unlock-pdf", "redact-pdf", "flatten-pdf", "pdf-metadata-editor"],
    keywords: ["protect pdf", "password protect pdf", "encrypt pdf aes 256"]
  },
  {
    slug: "unlock-pdf",
    name: "Unlock PDF",
    nameHi: "PDF अनलॉक करें",
    category: "pdf",
    shortDescription: "Remove password protection from a PDF when you know the existing password.",
    shortDescriptionHi: "सही पासवर्ड दर्ज करके अपनी PDF फ़ाइल से पासवर्ड हटाएं।",
    seoTitle: "Unlock PDF Online Free — Remove Known Password Locally | Webhurry",
    seoDescription: "Decrypt and save an unlocked copy of your password-protected PDF in your browser by entering its valid password.",
    icon: "Unlock",
    interactionMode: "unlock-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 60,
    multipleFiles: false,
    privacyNote: "Your PDF is unlocked right on your device. Neither your file nor password ever leaves your device.",
    limitationNote: "Webhurry only unlocks PDFs when you supply the valid existing password. It does not crack or bypass unknown passwords.",
    howToSteps: [
      "Select your password-protected PDF.",
      "Enter the document's existing open/owner password.",
      "Click Unlock PDF to save an unencrypted copy."
    ],
    supportedFormatsSummary: "Password-protected PDF (.pdf) with known password.",
    faqs: [
      {
        question: "Can this tool unlock a PDF if I forgot the password?",
        answer: "No. By design, Webhurry does not attempt password cracking or bypassing. You must provide the authorized password."
      }
    ],
    relatedSlugs: ["protect-pdf", "pdf-health-checker", "merge-pdf", "compress-pdf"],
    keywords: ["unlock pdf", "remove pdf password", "decrypt pdf"]
  },
  {
    slug: "pdf-metadata-editor",
    name: "PDF Metadata Viewer & Editor",
    nameHi: "PDF मेटाडेटा एडिटर",
    category: "pdf",
    shortDescription: "Inspect, edit, or strip Title, Author, Subject, Keywords, and Producer tags.",
    shortDescriptionHi: "PDF के Title, Author, Subject और Keywords मेटाडेटा देखें या बदलें।",
    seoTitle: "Edit or Strip PDF Metadata Online Free — Privacy Cleaner | Webhurry",
    seoDescription: "View and update PDF Title, Author, Subject, Keywords, and Creator fields — or wipe identifying metadata before sharing.",
    icon: "FileCode2",
    interactionMode: "pdf-metadata-editor",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Metadata inspection and updates run completely inside your browser.",
    howToSteps: [
      "Upload any PDF to inspect its hidden Title, Author, Subject, Keywords, Creator, and Producer tags.",
      "Edit fields directly or click Clear Metadata Fields to strip identifying strings.",
      "Save and download the updated PDF."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended.",
    faqs: [
      {
        question: "Why check or clear PDF metadata before sharing?",
        answer: "PDFs exported from word processors often store your full name, software version, or internal project title inside document properties."
      }
    ],
    relatedSlugs: ["pdf-health-checker", "redact-pdf", "protect-pdf", "flatten-pdf"],
    keywords: ["pdf metadata editor", "remove pdf author", "edit pdf properties"]
  },
  {
    slug: "pdf-health-checker",
    name: "PDF Health & Analyzer",
    nameHi: "PDF हेल्थ चेकर",
    category: "pdf",
    shortDescription: "Check PDF structure, page sizes, embedded fonts, encryption, and scanned status.",
    shortDescriptionHi: "PDF की संरचना, फ़ॉन्ट, पेज साइज और स्कैन स्टेटस जांचें।",
    seoTitle: "PDF Health Checker & Analyzer — Fonts, Dimensions & Scan Check | Webhurry",
    seoDescription: "Inspect PDF page counts, exact page dimensions, font inventory, searchable text vs scanned-only status, and structural validity locally.",
    icon: "Activity",
    interactionMode: "pdf-health-checker",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 100,
    multipleFiles: false,
    privacyNote: "Inspection runs privately on your device. Your file is never uploaded.",
    howToSteps: [
      "Drop any PDF into the analyzer.",
      "Review the instant report: page count, dimensions, file size, password lock status, embedded fonts, and searchable text.",
      "Follow recommended next steps (such as extracting text for scanned PDFs or reducing file size)."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 100 MB recommended.",
    faqs: [
      {
        question: "How does it detect whether a PDF is scanned-only?",
        answer: "It checks each page for selectable text. Pages with no readable text characters are flagged as scanned images that need text recognition (OCR)."
      }
    ],
    relatedSlugs: ["hindi-pdf-text-extractor", "repair-pdf", "compress-pdf", "pdf-metadata-editor"],
    keywords: ["pdf health checker", "pdf analyzer", "scanned pdf detector", "pdf font checker"]
  },
  {
    slug: "redact-pdf",
    name: "Redact PDF",
    nameHi: "PDF रेडैक्ट करें",
    category: "pdf",
    shortDescription: "Permanently black out and erase sensitive information from PDF pages.",
    shortDescriptionHi: "संवेदनशील जानकारी को स्थायी रूप से हटाकर पेज से पूरी तरह मिटाएं।",
    seoTitle: "Redact PDF Permanently Online Free — Erase Sensitive Text | Webhurry",
    seoDescription: "Permanently black out and erase sensitive text or details on selected PDF pages right on your device.",
    icon: "Eraser",
    interactionMode: "redact-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 60,
    multipleFiles: false,
    privacyNote: "Redaction runs strictly on your device. Sensitive documents are never uploaded.",
    limitationNote: "How permanent removal works: any page you redact is turned into a flat image with solid black boxes stamped permanently over the hidden details, stripping all underlying text and notes so nothing can be copied or searched. Pages without redactions stay unchanged.",
    howToSteps: [
      "Upload the PDF document to preview pages.",
      "Click and drag over sensitive text or numbers on any page to mark redaction boxes.",
      "Optionally clear document details too, then click Apply Permanent Redaction.",
      "Verify in the output that hidden areas cannot be copied or searched."
    ],
    supportedFormatsSummary: "Unencrypted PDF (.pdf) up to 60 MB recommended.",
    faqs: [
      {
        question: "Why does Webhurry save redacted pages as flat images instead of just drawing black boxes?",
        answer: "Simply drawing a black rectangle over text leaves the hidden words right underneath, where anyone can copy or search them. Saving the page as a flat image completely erases the hidden text."
      }
    ],
    relatedSlugs: ["pdf-metadata-editor", "protect-pdf", "flatten-pdf", "crop-pdf"],
    keywords: ["redact pdf", "permanently black out pdf", "remove sensitive text pdf"]
  },
  {
    slug: "sign-pdf",
    name: "Sign PDF (Visual Signature)",
    nameHi: "PDF पर हस्ताक्षर लगाएं",
    category: "pdf",
    shortDescription: "Draw, type, or upload a signature image and place it visually on any PDF page.",
    shortDescriptionHi: "PDF पेज पर हाथ से बने या अपलोड किए गए हस्ताक्षर लगाएं।",
    seoTitle: "Sign PDF Visually Online Free — Draw or Upload Signature | Webhurry",
    seoDescription: "Place a drawn, typed, or uploaded PNG signature image onto any PDF page locally in your browser.",
    icon: "PenTool",
    interactionMode: "sign-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Your signature is added right on your device and never leaves it.",
    limitationNote: "Please note: This tool places a visual image of your signature onto your PDF. It is NOT a legally certified digital signature (such as Aadhaar eSign or certificate-based e-signatures).",
    howToSteps: [
      "Upload the PDF document you want to visually sign.",
      "Draw your signature on the pad, type your name, or upload a signature image.",
      "Pick the target page and click where you want the signature placed, adjust size, and save."
    ],
    supportedFormatsSummary: "PDF (.pdf) with optional PNG/JPG signature image.",
    faqs: [
      {
        question: "Is this a legally certified digital signature?",
        answer: "No. This is visual signature placement only — similar to printing, signing by hand, and scanning — without official digital certificate verification."
      }
    ],
    relatedSlugs: ["flatten-pdf", "signature-resizer", "add-watermark", "protect-pdf"],
    keywords: ["sign pdf", "visual signature pdf", "add signature image to pdf"]
  },
  {
    slug: "ai-content-detector",
    name: "AI Content Detector",
    nameHi: "AI कंटेंट डिटेक्टर",
    category: "pdf",
    shortDescription: "Estimate AI writing pattern likelihood locally across pasted text, PDFs, or images — zero API.",
    shortDescriptionHi: "टेक्स्ट, PDF या इमेज में AI लेखन पैटर्न की संभावना जांचें — बिना किसी API या अपलोड के।",
    seoTitle: "Free AI Content Detector (Text, PDF & Image OCR) — Zero API | Webhurry",
    seoDescription: "Check pasted text, uploaded PDFs, or screenshots for AI writing patterns right in your browser with sentence-by-sentence breakdown, zero API calls, and zero uploads.",
    icon: "Sparkles",
    interactionMode: "ai-content-detector",
    isClientSide: true,
    popularRank: 7,
    acceptedMimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".pdf", ".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 60,
    multipleFiles: false,
    privacyNote: "100% private on your device — your pasted text, PDFs, and screenshots never leave your browser and no external AI API is called.",
    limitationNote: "Uses fast local stylometric & statistical pattern analysis (sentence burstiness, repetition, phrase markers, and human voice signals) rather than an external LLM API. Best treated as a helpful pattern indicator (~70–80% on 100+ word passages), not 100% forensic proof.",
    howToSteps: [
      "Choose Paste Text, Upload PDF, or Upload Image / Screenshot.",
      "Click Analyze AI Patterns (or let Webhurry extract PDF/image text automatically on your device).",
      "Review the overall pattern percentage, 5-signal breakdown, and sentence highlights."
    ],
    supportedFormatsSummary: "Direct text, searchable/scanned PDF (.pdf), JPG, PNG, and WebP images.",
    faqs: [
      {
        question: "Is this AI detector 100% accurate?",
        answer: "No AI detector — even paid cloud tools — is 100% accurate. Webhurry runs a fast, zero-API stylometric analyzer that spots common AI phrasing, uniform sentence rhythm, and repetition while highlighting specific sentences honestly."
      },
      {
        question: "Are my PDFs, essays, or screenshots uploaded anywhere?",
        answer: "Never. Text extraction, OCR scanning, and pattern scoring all happen inside your browser on your own device."
      }
    ],
    relatedSlugs: ["pdf-to-text", "hindi-ocr", "pdf-health-checker", "redact-pdf"],
    keywords: ["ai content detector", "ai text checker pdf image", "no api ai detector", "chatgpt pattern detector"]
  },
  {
    slug: "watermark-remover",
    name: "Watermark Remover (PDF & Image)",
    nameHi: "वॉटरमार्क हटाएं (PDF व इमेज)",
    category: "pdf",
    shortDescription:
      "Remove corner logos, stamps, PDF watermark annotations, or faint paper watermarks cleanly on your device.",
    shortDescriptionHi:
      "अपने डिवाइस पर PDF या फ़ोटो से लोगो, स्टैम्प और हल्के वॉटरमार्क साफ़ करें।",
    seoTitle:
      "Remove Watermark from PDF & Image Online Free — Mask Brush & Annotation Stripper | Webhurry",
    seoDescription:
      "Erase logos, date stamps, PDF watermark annotations, or faint gray document watermarks locally in your browser with interactive mask painting and patch inpainting.",
    icon: "Eraser",
    interactionMode: "watermark-remover",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".pdf", ".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 60,
    multipleFiles: false,
    privacyNote:
      "All watermark cleanup and PDF annotation removal run strictly inside your browser with zero uploads.",
    limitationNote:
      "Works cleanest on PDF stamp/watermark annotations, corner logos, date marks, and pale watermarks on paper. Heavy opaque marks across intricate faces or busy scenes cannot be recreated with generative detail offline.",
    howToSteps: [
      "Upload any PDF or image (.pdf, .jpg, .png, .webp).",
      "Drag a rectangle or brush stroke directly over the watermark logo/stamp (or check Auto-Clean Pale Watermarks).",
      "For PDFs, optionally strip PDF /Watermark and /Stamp annotations cleanly in vector mode.",
      "Click Remove Watermark and download your cleaned file."
    ],
    supportedFormatsSummary: "Input: PDF, JPG, PNG, WebP. Output: Cleaned PDF, PNG, WebP, or JPG.",
    faqs: [
      {
        question: "Can it remove PDF text/stamp watermark annotations without blurring?",
        answer: "Yes. When Stripping PDF Watermark & Stamp Annotations without box/paper cleanup, vector text on every page remains crisp and selectable."
      },
      {
        question: "How does image watermark removal work offline?",
        answer: "Draw a tight box or brush mask over the stamp or logo; Webhurry seamlessly inpaints the region from surrounding textures right inside your browser."
      }
    ],
    relatedSlugs: ["add-watermark", "redact-pdf", "remove-background", "compress-pdf"],
    keywords: [
      "watermark remover",
      "remove watermark from pdf",
      "remove logo from image",
      "erase photo stamp",
      "clean scanned pdf watermark"
    ]
  }
];
