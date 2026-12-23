import type { ToolDefinition } from "@/lib/tool-types";

export const INDIAN_TOOLS: ToolDefinition[] = [
  {
    slug: "passport-photo-resizer",
    name: "Passport & Exam Photo Resizer",
    nameHi: "पासपोर्ट फ़ोटो रीसाइज़र",
    category: "indian-docs",
    shortDescription: "Resize photos for Passport (35×45mm), PAN, Visa, or custom exam portals with KB target.",
    shortDescriptionHi: "पासपोर्ट, पैन कार्ड, वीज़ा और परीक्षा फ़ॉर्म के लिए फ़ोटो का साइज और KB सेट करें।",
    seoTitle: "Passport, PAN & Exam Photo Resizer (Editable mm/px & KB) | Webhurry",
    seoDescription: "Format passport, PAN, visa, and Indian exam application photos with editable dimensions, DPI, and optional KB size target — 100% private in browser.",
    icon: "UserSquare2",
    interactionMode: "passport-photo-resizer",
    isClientSide: true,
    popularRank: 9,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 30,
    multipleFiles: false,
    privacyNote: "Your photo never leaves your device — resizing and size reduction happen right on your device.",
    limitationNote: "Presets reflect common dimensions (e.g., 35×45 mm Passport, 25×35 mm PAN, 2×2 in US Visa), and every field is editable so you can match the latest official portal circular.",
    howToSteps: [
      "Upload your portrait photograph.",
      "Pick a starting preset (Passport 35×45mm, PAN 25×35mm, Visa 2×2in, or Exam 200×230px) and edit dimensions, DPI, or max KB if needed.",
      "Preview the cropped framing and download the exact JPG."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP input → Exact JPG output.",
    faqs: [
      {
        question: "Why are all dimensions and KB limits editable?",
        answer: "Different recruitment boards (UPSC, SSC, IBPS, NTA, state portals) update pixel and KB rules regularly. You can adjust width, height, DPI, and max KB to match your exact form."
      }
    ],
    relatedSlugs: ["signature-resizer", "photo-signature-merger", "reduce-image-size-kb", "exam-form-pdf-maker"],
    keywords: ["passport photo resizer india", "pan card photo resize", "exam photo size kb"]
  },
  {
    slug: "signature-resizer",
    name: "Signature Resizer",
    nameHi: "हस्ताक्षर रीसाइज़र",
    category: "indian-docs",
    shortDescription: "Resize scanned signatures to exact pixel/mm dimensions and 10–50 KB limits.",
    shortDescriptionHi: "स्कैन किए गए हस्ताक्षर को सटीक आकार और KB सीमा में बदलें।",
    seoTitle: "Signature Resizer & Cleaner Online Free — KB | Webhurry",
    seoDescription: "Resize, clean background contrast, and compress scanned signatures to exact dimensions and KB targets for Indian exam and KYC forms.",
    icon: "Signature",
    interactionMode: "signature-resizer",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 20,
    multipleFiles: false,
    privacyNote: "Your signature never leaves your device. Processing runs locally.",
    howToSteps: [
      "Upload a photo or scan of your signature on plain paper.",
      "Optionally enable Paper Clean mode to brighten grayish paper into crisp white.",
      "Set target pixel dimensions (e.g., 140×60 px or custom) and max KB limit, then download."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP → Clean JPG signature.",
    faqs: [
      {
        question: "How does Paper Clean mode work?",
        answer: "It brightens dull gray paper toward crisp white and deepens pen strokes right on your device so phone-camera shadows disappear."
      }
    ],
    relatedSlugs: ["passport-photo-resizer", "photo-signature-merger", "reduce-image-size-kb", "sign-pdf"],
    keywords: ["signature resizer", "resize signature 20kb", "exam signature size"]
  },
  {
    slug: "reduce-image-size-kb",
    name: "Reduce Image Size to Target KB",
    nameHi: "इमेज को तय KB तक कम करें",
    category: "indian-docs",
    shortDescription: "Compress JPG/PNG/WebP images to hit exact portal KB targets like 20 KB or 50 KB.",
    shortDescriptionHi: "इमेज फ़ाइल को 20 KB, 50 KB या 100 KB जैसे तय आकार में बदलें।",
    seoTitle: "Reduce Image Size in KB Free — 20KB, 50KB | Webhurry",
    seoDescription: "Automatically tune image compression to stay under any exact KB target (10 KB to 500 KB+) locally in your browser.",
    icon: "Target",
    interactionMode: "reduce-image-kb",
    isClientSide: true,
    popularRank: 10,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 40,
    multipleFiles: false,
    privacyNote: "Target-KB optimization runs via binary search directly in your browser.",
    howToSteps: [
      "Upload your photo or scanned document image.",
      "Enter your exact maximum KB limit (or pick a quick pill like 20 KB, 50 KB, 100 KB, 200 KB).",
      "Click Optimize to Target KB and compare the exact result size."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP input → Optimized JPG output.",
    faqs: [
      {
        question: "What if quality reduction alone cannot reach a tiny target like 15 KB?",
        answer: "If lowering JPEG quality isn't enough for a very high-resolution photo, Webhurry gently scales dimensions down step by step until it fits under your KB cap."
      }
    ],
    relatedSlugs: ["reduce-pdf-size-kb", "passport-photo-resizer", "signature-resizer", "compress-image"],
    keywords: ["reduce image size kb", "image compressor 50kb", "photo 20kb converter"]
  },
  {
    slug: "reduce-pdf-size-kb",
    name: "Reduce PDF Size to Target KB/MB",
    nameHi: "PDF को तय KB/MB तक कम करें",
    category: "indian-docs",
    shortDescription: "Shrink PDF documents to fit strict 100 KB, 200 KB, 500 KB, or 1 MB upload caps.",
    shortDescriptionHi: "सरकारी और परीक्षा पोर्टल के लिए PDF को 100 KB, 500 KB या 1 MB के भीतर लाएं।",
    seoTitle: "Reduce PDF Size to 100KB, 200KB, 500KB or 1MB Free | Webhurry",
    seoDescription: "Compress scanned certificates and PDFs to meet exact portal KB or MB upload limits in your browser without uploading documents.",
    icon: "FileDown",
    interactionMode: "reduce-pdf-kb",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "PDF size reduction runs directly on your device. Documents stay completely private.",
    limitationNote: "Automatically adjusts page clarity so your PDF fits under strict KB limits. For long documents with very tiny size caps, image clarity may soften slightly to fit.",
    howToSteps: [
      "Upload your PDF certificate or application file.",
      "Select a target cap (100 KB, 200 KB, 500 KB, 1 MB, 2 MB, or custom KB).",
      "Click Compress to Target Size and inspect the before/after size and page preview."
    ],
    supportedFormatsSummary: "PDF (.pdf) up to 80 MB recommended.",
    faqs: [
      {
        question: "Will it always fit under my target KB?",
        answer: "Webhurry runs multi-pass adaptive scaling to get under your target while preserving maximum legibility, and reports clearly if a multi-page file hits the minimum readable floor."
      }
    ],
    relatedSlugs: ["compress-pdf", "certificates-to-pdf", "reduce-image-size-kb", "exam-form-pdf-maker"],
    keywords: ["reduce pdf size kb", "pdf under 200kb", "pdf 1mb compressor"]
  },
  {
    slug: "photo-signature-merger",
    name: "Photo + Signature Merger",
    nameHi: "फ़ोटो + हस्ताक्षर मर्जर",
    category: "indian-docs",
    shortDescription: "Combine passport photo and signature cleanly onto one single sheet or image.",
    shortDescriptionHi: "पासपोर्ट फ़ोटो और हस्ताक्षर को एक ही इमेज या PDF में जोड़ें।",
    seoTitle: "Merge Photo and Signature in One Image or PDF Free | Webhurry",
    seoDescription: "Stack or place your passport photo and signature side-by-side with exact spacing and optional KB limit — locally in your browser.",
    icon: "LayoutGrid",
    interactionMode: "photo-signature-merger",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 30,
    multipleFiles: true,
    privacyNote: "Your photo and signature are combined right on your device and never uploaded.",
    howToSteps: [
      "Upload your passport photo as Image 1 and your signature as Image 2.",
      "Choose Vertical Stack (photo on top, signature below) or Side-by-Side layout.",
      "Export as a crisp JPG image or printable PDF."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP inputs → Combined JPG or PDF output.",
    faqs: [
      {
        question: "Which layout is commonly requested on Indian exam forms?",
        answer: "Many state portals ask for Photo stacked above Signature in one JPG, while verification sheets use side-by-side. Both are one click away."
      }
    ],
    relatedSlugs: ["passport-photo-resizer", "signature-resizer", "exam-form-pdf-maker", "reduce-image-size-kb"],
    keywords: ["merge photo and signature", "combine photo signature", "photo signature joiner"]
  },
  {
    slug: "certificates-to-pdf",
    name: "Multi-Certificate to One PDF",
    nameHi: "प्रमाणपत्र से एक PDF",
    category: "indian-docs",
    shortDescription: "Combine marksheets, IDs, and certificates (images or PDFs) into one sized PDF.",
    shortDescriptionHi: "कई मार्कशीट, आईडी और प्रमाणपत्रों को क्रमबद्ध करके एक PDF बनाएं।",
    seoTitle: "Combine Certificates & Marksheets to One PDF Free | Webhurry",
    seoDescription: "Merge scanned JPG/PNG certificates and existing PDFs into one ordered A4 PDF, with optional portal KB/MB compression.",
    icon: "FolderCheck",
    interactionMode: "certificates-to-pdf",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".pdf"],
    maxRecommendedMb: 120,
    multipleFiles: true,
    privacyNote: "Certificates and identity documents stay 100% on your device.",
    howToSteps: [
      "Upload any mix of scanned certificate photos (JPG/PNG/WebP) and PDFs.",
      "Arrange them in the exact submission order (e.g., ID, 10th, 12th, Degree).",
      "Optionally enable A4 normalization and a portal size target, then build one PDF."
    ],
    supportedFormatsSummary: "Mixed JPG, PNG, WebP, and PDF inputs → Single combined PDF.",
    faqs: [
      {
        question: "Can I mix phone photos of documents with existing PDF certificates?",
        answer: "Yes! Upload both images and PDFs together, order them, and Webhurry merges everything into one clean A4 document."
      }
    ],
    relatedSlugs: ["exam-form-pdf-maker", "reduce-pdf-size-kb", "merge-pdf", "image-to-pdf"],
    keywords: ["certificates to pdf", "combine marksheets pdf", "merge documents to one pdf"]
  },
  {
    slug: "exam-form-pdf-maker",
    name: "Exam Application Bundle Maker",
    nameHi: "परीक्षा फ़ॉर्म PDF मेकर",
    category: "indian-docs",
    shortDescription: "Prepare compliant photo, signature, and ordered certificate PDF in one guided pack.",
    shortDescriptionHi: "एक ही जगह फ़ोटो, हस्ताक्षर और प्रमाणपत्र PDF को परीक्षा फ़ॉर्म के अनुरूप तैयार करें।",
    seoTitle: "Exam Form PDF Bundle Maker — India Portal | Webhurry",
    seoDescription: "Prepare resized photo, cleaned signature, and compressed certificate PDF in a single guided browser workspace without uploads.",
    icon: "GraduationCap",
    interactionMode: "exam-form-pdf-maker",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".pdf"],
    maxRecommendedMb: 120,
    multipleFiles: true,
    privacyNote: "All your application files stay on your device and clear automatically when you close the tab.",
    howToSteps: [
      "Pick a configurable portal profile (UPSC/SSC/IBPS/Custom) and customize targets if needed.",
      "Add your photo, signature, and supporting certificates.",
      "Generate and download your ready-to-upload ZIP pack."
    ],
    supportedFormatsSummary: "JPG/PNG/WebP/PDF inputs → Organized ZIP with resized photo, signature, and combined PDF.",
    faqs: [
      {
        question: "Do I have to upload my Aadhaar, marksheets, or photo to a server?",
        answer: "Never. Everything is resized, merged, and compressed purely inside your browser."
      }
    ],
    relatedSlugs: ["passport-photo-resizer", "signature-resizer", "certificates-to-pdf", "reduce-pdf-size-kb"],
    keywords: ["exam form pdf maker", "upsc ssc ibps document resizer", "indian exam bundle"]
  },
  {
    slug: "hindi-ocr",
    name: "Hindi & English Image OCR",
    nameHi: "हिंदी और अंग्रेजी OCR",
    category: "indian-docs",
    shortDescription: "Extract editable Hindi and English text from photos and scanned pages.",
    shortDescriptionHi: "फ़ोटो या स्कैन इमेज से हिंदी (देवनागरी) और अंग्रेजी टेक्स्ट निकालें।",
    seoTitle: "Hindi & English Image to Text Online Free — Fast OCR | Webhurry",
    seoDescription: "Turn photos and scans of Hindi or English text into editable text right on your device.",
    icon: "Languages",
    interactionMode: "hindi-ocr",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 30,
    multipleFiles: false,
    privacyNote: "Text recognition runs privately on your device. Only the free language dictionary is fetched once if needed — your image never leaves your device.",
    limitationNote: "Clear printed Hindi and English text works best. Handwriting or blurry low-light photos may be less accurate.",
    howToSteps: [
      "Upload a clear scan or photo containing Hindi, English, or mixed text.",
      "Select OCR language: Hindi + English, Hindi only, or English only.",
      "Run text extraction, then copy or download the extracted text."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP images. Saves clean editable text (.txt) for Hindi & English.",
    faqs: [
      {
        question: "Does Hindi OCR send my document to a cloud server?",
        answer: "No. Text recognition runs completely on your device. Only the open-source language pack is downloaded once if not already saved."
      }
    ],
    relatedSlugs: ["hindi-pdf-text-extractor", "pdf-to-text", "text-to-pdf", "pdf-health-checker"],
    keywords: ["hindi ocr", "devanagari image to text", "hindi photo to text"]
  },
  {
    slug: "hindi-pdf-text-extractor",
    name: "Hindi & English PDF Text Extractor",
    nameHi: "हिंदी PDF टेक्स्ट एक्सट्रैक्टर",
    category: "indian-docs",
    shortDescription: "Extract Hindi/English text from searchable PDFs or automatically OCR scanned pages.",
    shortDescriptionHi: "सर्च करने योग्य या स्कैन किए गए PDF से हिंदी और अंग्रेजी टेक्स्ट निकालें।",
    seoTitle: "Extract Hindi & English Text from Scanned or Digital PDF | Webhurry",
    seoDescription: "Extract editable Hindi and English text from any PDF — reads digital text right away or runs text recognition on scanned pages on your device.",
    icon: "ScanText",
    interactionMode: "hindi-pdf-text",
    isClientSide: true,
    acceptedMimeTypes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    maxRecommendedMb: 60,
    multipleFiles: false,
    privacyNote: "Text reading and page scanning both run privately on your device.",
    limitationNote: "Older PDFs typed in legacy Hindi fonts (like Kruti Dev) may show jumbled English letters in quick mode. Switch to Force OCR Mode on those PDFs for clean Hindi text.",
    howToSteps: [
      "Upload a Hindi or bilingual PDF.",
      "Choose Auto (quick text first, OCR on scanned pages) or Force OCR Mode (best for legacy fonts like Kruti Dev).",
      "Copy or download the extracted editable Hindi and English text."
    ],
    supportedFormatsSummary: "Searchable or scanned PDF (.pdf) up to 60 MB recommended.",
    faqs: [
      {
        question: "What if my PDF uses Kruti Dev or Chanakya font and shows strange English symbols?",
        answer: "Turn on 'Force OCR Mode' so Webhurry reads the visual Hindi shapes on each page and turns them into standard editable Hindi text."
      }
    ],
    relatedSlugs: ["hindi-ocr", "pdf-to-text", "pdf-health-checker", "text-to-pdf"],
    keywords: ["hindi pdf text extractor", "scanned hindi pdf ocr", "kruti dev pdf to unicode"]
  },
  {
    slug: "drive-search",
    name: "Drive Search",
    nameHi: "ड्राइव फ़ाइल खोज",
    category: "indian-docs",
    shortDescription: "Paste a public Google Drive folder link, search your name or ID for the closest match, and download.",
    shortDescriptionHi: "पब्लिक गूगल ड्राइव लिंक पेस्ट करें, अपना नाम या रोल नंबर खोजें और फ़ाइल डाउनलोड करें।",
    seoTitle: "Public Google Drive Folder Search & Download | Webhurry",
    seoDescription: "Paste a public Google Drive folder link, search files by name or roll number with instant ranking, and download cleanly free.",
    icon: "Search",
    interactionMode: "drive-search",
    isClientSide: false,
    popularRank: 6,
    acceptedMimeTypes: [],
    acceptedExtensions: [],
    maxRecommendedMb: 0,
    multipleFiles: false,
    privacyNote: "Webhurry only reads public 'Anyone with the link' Google Drive listings on demand — zero login required, and neither your pasted link nor your search queries are saved.",
    limitationNote: "Only works on folders and files shared publicly ('Anyone with the link can view'). Private folders require the owner to enable public link access.",
    howToSteps: [
      "Paste any public Google Drive folder or file link (drive.google.com/drive/folders/...).",
      "Click Load Drive Files to fetch all visible files and subfolders safely.",
      "Type your name, roll number, or keyword to find the closest match and click Download."
    ],
    supportedFormatsSummary: "Public Google Drive folder, file, Docs, Sheets & Slides URLs.",
    faqs: [
      {
        question: "Do I need to sign in to my Google account to search a public Drive link?",
        answer: "No. Webhurry reads public 'Anyone with the link' Drive listings directly with zero Google login or account permissions."
      },
      {
        question: "What if my spelling is slightly different from the filename?",
        answer: "Drive Search ranks exact, out-of-order word matches (for example 'First Last' matching 'Last_First.pdf'), partial prefixes, and small spelling typos so your closest matches always appear first."
      }
    ],
    relatedSlugs: ["exam-form-pdf-maker", "certificates-to-pdf", "merge-pdf", "compress-pdf"],
    keywords: ["google drive search", "search public drive folder by name", "drive link finder download", "student result drive search"]
  },
  {
    slug: "passport-photo-sheet-maker",
    name: "Passport Photo A4 Print Sheet Maker",
    nameHi: "पासपोर्ट फ़ोटो A4 प्रिंट शीट मेकर",
    category: "indian-docs",
    shortDescription:
      "Auto-arrange passport photos neatly on A4 paper for printing — with optional background change, borders, spacing, and cut lines.",
    shortDescriptionHi:
      "पासपोर्ट साइज फ़ोटो को प्रिंट के लिए A4 पेज पर बॉर्डर, मार्जिन और बैकग्राउंड बदलाव के साथ ऑटो-सेट करें।",
    seoTitle:
      "Passport Photo A4 Print Sheet Maker Free | Webhurry",
    seoDescription:
      "Create 300 DPI A4 or 4×6 passport photo sheets in browser with optional background swap, custom counts, margins & cut borders.",
    icon: "Grid",
    interactionMode: "passport-photo-sheet",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".heic"],
    maxRecommendedMb: 40,
    multipleFiles: false,
    privacyNote:
      "Background adjustment and 300 DPI A4 sheet rendering run 100% locally on your device.",
    limitationNote:
      "When printing the downloaded PDF at home or a print shop, select Actual Size / 100% Scale so each photo matches exact millimeter dimensions.",
    howToSteps: [
      "Upload one clear front-facing portrait photo.",
      "Optionally turn on Change Photo Background to swap to White, Passport Blue, or a custom color.",
      "Adjust passport dimensions (35×45 mm default), margin between photos, borders, and copies to fit A4.",
      "Download your 300 DPI print-ready PDF or JPG sheet."
    ],
    supportedFormatsSummary: "Input: JPG, PNG, WebP, HEIC. Output: 300 DPI A4 / 4×6 / Letter PDF, JPG, or PNG.",
    faqs: [
      {
        question: "How many 35×45 mm passport photos fit on one A4 sheet?",
        answer: "With 4 mm spacing and 8 mm margins, 25 to 30 crisp 35×45 mm passport photos fit neatly onto a single A4 page."
      },
      {
        question: "Can I print directly without changing my photo's background?",
        answer: "Yes. Leave Change Photo Background switched off to keep your original background untouched, or turn it on anytime to swap it to pure white or blue."
      }
    ],
    relatedSlugs: [
      "passport-photo-resizer",
      "remove-background",
      "signature-resizer",
      "exam-form-pdf-maker"
    ],
    keywords: [
      "passport photo print sheet",
      "passport size photo a4 paper",
      "passport photo maker a4",
      "multi passport photo sheet",
      "passport photo border margin"
    ]
  },
  {
    slug: "emi-calculator",
    name: "EMI Calculator & Loan Schedule",
    nameHi: "EMI कैलकुलेटर और लोन शेड्यूल",
    category: "indian-docs",
    shortDescription:
      "Calculate monthly loan EMI, total interest, prepayment savings, and download year-wise amortization schedules as PDF or CSV.",
    shortDescriptionHi:
      "होम, कार या पर्सनल लोन की मासिक EMI, कुल ब्याज और PDF/CSV शेड्यूल तुरंत देखें।",
    seoTitle:
      "EMI Calculator India — Loan Schedule PDF | Webhurry",
    seoDescription:
      "Instant Indian Rupee (₹) EMI Calculator with loan presets, prepayment savings, interactive chart, and PDF/CSV amortization schedule.",
    icon: "Calculator",
    interactionMode: "emi-calculator",
    isClientSide: true,
    acceptedMimeTypes: [],
    acceptedExtensions: [],
    maxRecommendedMb: 1,
    multipleFiles: false,
    privacyNote:
      "All loan numbers, prepayment simulations, and PDF exports are computed privately in your browser.",
    howToSteps: [
      "Pick a quick loan preset or enter your Loan Amount (₹), Interest Rate (% p.a.), and Tenure in Years or Months.",
      "Optionally add an extra monthly prepayment to see interest and months saved.",
      "Inspect the live Principal vs Interest breakdown and year-by-year schedule, or export PDF/CSV."
    ],
    supportedFormatsSummary: "Interactive instant calculator with printable A4 PDF & CSV export.",
    faqs: [
      {
        question: "How is monthly EMI calculated?",
        answer: "Webhurry uses the standard reducing-balance EMI formula P × r × (1+r)^n / ((1+r)^n − 1) used across Indian banks and NBFCs."
      },
      {
        question: "Can I see how extra monthly prepayments reduce my loan?",
        answer: "Yes. Enter any amount under Optional Extra Monthly Prepayment to instantly see total interest saved and how many months early the loan closes."
      }
    ],
    relatedSlugs: ["merge-pdf", "compress-pdf", "sign-pdf", "pdf-to-text"],
    keywords: [
      "emi calculator",
      "home loan emi calculator",
      "car loan emi india",
      "loan amortization schedule pdf",
      "emi prepayment calculator"
    ]
  },
  {
    slug: "linkedin-rewind",
    name: "LinkedIn Rewind 2026",
    nameHi: "LinkedIn रिवाइंड 2026",
    category: "indian-docs",
    shortDescription:
      "Turn your 2026 LinkedIn analytics Excel or custom numbers into an animated GIF or HD image card — zero backend storage.",
    shortDescriptionHi:
      "अपने 2026 LinkedIn एनालिटिक्स Excel या नंबरों से चलती हुई GIF और HD कार्ड बनाएं — बिना किसी डेटा सेव किए।",
    seoTitle: "LinkedIn Rewind 2026 — Animated GIF Recap Maker | Webhurry",
    seoDescription:
      "Turn your 2026 LinkedIn analytics Excel or manual stats into a moving GIF or HD image card locally — zero backend storage.",
    icon: "Sparkles",
    interactionMode: "linkedin-rewind",
    isClientSide: true,
    popularRank: 6,
    acceptedMimeTypes: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
    ],
    acceptedExtensions: [".xlsx", ".xls", ".csv"],
    maxRecommendedMb: 40,
    multipleFiles: false,
    privacyNote:
      "100% On-Device Privacy: Your LinkedIn Excel export is parsed right inside your browser memory and can be wiped automatically right after download. We never save or record anything on any backend.",
    howToSteps: [
      "Export your Past 365 Days Excel file from LinkedIn Content Analytics (or click Type numbers by hand).",
      "Paste your LinkedIn profile link to attempt auto-fetching your name & avatar, or upload/paste a photo.",
      "Pick one of 6 signature card themes, an original motion style (Orbital Aura, Pulse Matrix, or Prism Sweep), and your 4 highlight stats.",
      "Download your seamless looping Animated GIF or 1080×1350 HD PNG and share directly on LinkedIn."
    ],
    supportedFormatsSummary: "Input: LinkedIn AggregateAnalytics (.xlsx / .csv) or manual numbers. Output: Looping Animated GIF & 1080×1350 HD PNG.",
    faqs: [
      {
        question: "Is my LinkedIn analytics Excel file uploaded or saved anywhere?",
        answer: "No. Everything is parsed, rendered, and encoded into GIF/PNG inside your browser. With Auto-Delete active, your uploaded file clears from browser memory right after download."
      },
      {
        question: "Why does LinkedIn profile photo fetch sometimes ask me to paste/upload?",
        answer: "LinkedIn sometimes blocks automated unauthenticated profile fetches with HTTP 999. When that happens, simply upload or Ctrl+V / Cmd+V paste your headshot directly — zero data leaves your browser."
      }
    ],
    relatedSlugs: ["remove-background", "passport-photo-sheet-maker", "excel-to-pdf", "file-opener"],
    keywords: [
      "linkedin rewind 2026",
      "linkedin year in review gif",
      "linkedin analytics gif maker",
      "linkedin creator recap india",
      "linkedin wrapped alternative"
    ]
  }
];
