import type { ToolDefinition } from "@/lib/tool-types";

export const IMAGE_TOOLS: ToolDefinition[] = [
  {
    slug: "compress-image",
    name: "Compress Image",
    nameHi: "इमेज कंप्रेस करें",
    category: "image",
    shortDescription: "Compress JPG, PNG, and WebP photos with live before/after size stats.",
    shortDescriptionHi: "JPG, PNG और WebP फ़ोटो का आकार बिना गुणवत्ता खोए कम करें।",
    seoTitle: "Compress JPG, PNG & WebP Online Free — Batch & Quality Control | Webhurry",
    seoDescription: "Reduce image file sizes locally in your browser with quality presets, batch ZIP download, and before/after size savings.",
    icon: "Gauge",
    interactionMode: "compress-image",
    isClientSide: true,
    popularRank: 7,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 80,
    multipleFiles: true,
    privacyNote: "Images are compressed right on your device. Zero server uploads.",
    howToSteps: [
      "Drop one or more JPG, PNG, or WebP images.",
      "Pick a compression preset (High quality, Balanced, Compact) or fine-tune quality.",
      "Click Compress and inspect the exact KB saved before downloading."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP. Single or batch download as ZIP.",
    faqs: [
      {
        question: "Will transparent PNG backgrounds be preserved?",
        answer: "Yes, when compressing PNG or WebP files, clear (transparent) backgrounds are kept intact."
      }
    ],
    relatedSlugs: ["reduce-image-size-kb", "resize-image", "convert-image", "image-to-pdf"],
    keywords: ["compress image", "compress jpg", "compress png", "image optimizer"]
  },
  {
    slug: "resize-image",
    name: "Resize Image",
    nameHi: "इमेज साइज बदलें",
    category: "image",
    shortDescription: "Resize images by exact pixels, percentage, or cm/mm with aspect lock.",
    shortDescriptionHi: "इमेज की चौड़ाई और ऊंचाई पिक्सेल या प्रतिशत में बदलें।",
    seoTitle: "Resize Image Online Free — Pixels, Percentage & Aspect Lock | Webhurry",
    seoDescription: "Change image dimensions accurately in pixels or percentage in your browser with high-quality resampling.",
    icon: "Scaling",
    interactionMode: "resize-image",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 80,
    multipleFiles: false,
    privacyNote: "Resizing happens locally on your device.",
    howToSteps: [
      "Upload an image to inspect its current width and height.",
      "Enter new pixel dimensions or a scale percentage (keep aspect ratio locked if desired).",
      "Download the resized image in your preferred format."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP.",
    faqs: [
      {
        question: "For Indian passport or PAN card dimensions, should I use Resize Image or Passport Photo Resizer?",
        answer: "Use our Passport Photo Resizer for mm/inch presets, DPI settings, and optional KB caps tailored to exam and government forms."
      }
    ],
    relatedSlugs: ["passport-photo-resizer", "crop-image", "compress-image", "reduce-image-size-kb"],
    keywords: ["resize image", "change photo dimensions", "scale image pixels"]
  },
  {
    slug: "crop-image",
    name: "Crop & Rotate Image",
    nameHi: "इमेज क्रॉप व रोटेट करें",
    category: "image",
    shortDescription: "Crop photos interactively, rotate 90°/180°, or flip horizontally & vertically.",
    shortDescriptionHi: "फ़ोटो को फ़्री या निश्चित अनुपात में क्रॉप, रोटेट और फ़्लिप करें।",
    seoTitle: "Crop, Rotate & Flip Image Online Free — Aspect Ratio Presets | Webhurry",
    seoDescription: "Crop, rotate, and flip JPG, PNG, and WebP images with 1:1, 4:3, 16:9, passport 35:45, or custom selection directly on your device.",
    icon: "Crop",
    interactionMode: "crop-image",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 60,
    multipleFiles: false,
    privacyNote: "Cropping and rotation happen privately right on your device.",
    howToSteps: [
      "Upload, drag from folder, or paste (Ctrl+V / Cmd+V) the image you want to edit.",
      "Choose an aspect ratio preset, rotate +/-90° or flip if needed, and adjust the crop box.",
      "Apply changes and download cleanly."
    ],
    supportedFormatsSummary: "JPG, PNG, WebP.",
    faqs: [
      {
        question: "Can I rotate or flip a photo before cropping?",
        answer: "Yes. Use the -90°, +90°, Flip H, and Flip V buttons right beside the aspect ratio presets."
      }
    ],
    relatedSlugs: ["rotate-image", "resize-image", "passport-photo-resizer", "compress-image"],
    keywords: ["crop image", "rotate image", "flip photo", "photo cropper"]
  },
  {
    slug: "rotate-image",
    name: "Rotate & Flip Image",
    nameHi: "इमेज रोटेट और फ़्लिप करें",
    category: "image",
    shortDescription: "Rotate photos by 90°, 180°, 270°, custom angle, or flip horizontally/vertically in batch.",
    shortDescriptionHi: "फ़ोटो को 90°, 180° या कस्टम कोण में रोटेट और फ़्लिप करें।",
    seoTitle: "Rotate & Flip Images Online Free — Batch Rotate 90°, 180° & Mirror | Webhurry",
    seoDescription: "Fix sideways photos, rotate by any angle, or mirror flip JPG, PNG, and WebP images right on your device with zero server uploads.",
    icon: "RotateCw",
    interactionMode: "rotate-image",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 80,
    multipleFiles: true,
    privacyNote: "All rotation and mirror transforms happen privately in your browser.",
    howToSteps: [
      "Drop or paste one or more JPG, PNG, or WebP photos.",
      "Click Rotate 90° Left/Right, 180°, Flip Horizontal/Vertical, or set a custom angle.",
      "Download your transformed image or ZIP archive instantly."
    ],
    supportedFormatsSummary: "Input & Output: JPG, PNG, WebP (single or batch ZIP).",
    faqs: [
      {
        question: "Can I rotate multiple sideways photos at once?",
        answer: "Yes. Drop multiple images together and download them rotated together in one ZIP."
      }
    ],
    relatedSlugs: ["crop-image", "resize-image", "compress-image", "remove-background"],
    keywords: ["rotate image", "flip image horizontal", "mirror photo", "fix sideways jpg"]
  },
  {
    slug: "convert-image",
    name: "Image Format Converter",
    nameHi: "इमेज फ़ॉर्मेट कन्वर्टर",
    category: "image",
    shortDescription: "Convert JPG, PNG, WebP, and HEIC images cleanly in batch.",
    shortDescriptionHi: "JPG, PNG, WebP और HEIC इमेज फ़ॉर्मेट आपस में बदलें।",
    seoTitle: "Convert Image Formats Online Free — HEIC, WebP, PNG, JPG | Webhurry",
    seoDescription: "Convert HEIC, WebP, PNG, and JPG files in your browser with batch ZIP export and zero uploads.",
    icon: "RefreshCw",
    interactionMode: "convert-image",
    isClientSide: true,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"],
    maxRecommendedMb: 80,
    multipleFiles: true,
    privacyNote: "Format decoding and encoding happen locally inside your browser.",
    howToSteps: [
      "Upload one or more JPG, PNG, WebP, or HEIC images.",
      "Select the target output format (JPG, PNG, or WebP) and quality.",
      "Convert all files and download individually or as a ZIP."
    ],
    supportedFormatsSummary: "Input: JPG, PNG, WebP, HEIC/HEIF. Output: JPG, PNG, WebP.",
    faqs: [
      {
        question: "What happens to transparent areas when converting PNG to JPG?",
        answer: "Since JPG does not support transparency, transparent pixels are filled cleanly with solid white."
      }
    ],
    relatedSlugs: ["image-to-pdf", "compress-image", "resize-image", "remove-background"],
    keywords: ["convert image", "heic to jpg", "webp to png", "png to jpg"]
  },
  {
    slug: "remove-background",
    name: "Remove & Change Background",
    nameHi: "बैकग्राउंड हटाएं और बदलें",
    category: "image",
    shortDescription:
      "Auto-detect faces with AI, remove any messy background cleanly, and replace it with White, Passport Blue, transparent PNG, or a custom photo.",
    shortDescriptionHi:
      "AI फेस-लॉक से फ़ोटो का बैकग्राउंड सटीकता से हटाएं और सफ़ेद, नीला, ट्रांसपेरेंट या कस्टम फ़ोटो बैकग्राउंड लगाएं।",
    seoTitle:
      "Remove & Change Image Background Online Free — Neural AI + Face Lock | Webhurry",
    seoDescription:
      "Accurate browser-only AI background remover with automatic face detection & protection. Download transparent PNGs or swap backgrounds to White, Passport Blue, studio colors, or custom photos.",
    icon: "Eraser",
    interactionMode: "remove-background",
    isClientSide: true,
    popularRank: 8,
    acceptedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxRecommendedMb: 40,
    multipleFiles: false,
    privacyNote:
      "Face detection and neural AI background removal run locally on your device. Photos are never uploaded.",
    limitationNote:
      "Auto AI mode automatically detects faces to protect skin/eyes and uses local neural portrait fallback if offline.",
    howToSteps: [
      "Upload any JPG, PNG, or WebP portrait, ID photo, product shot, or logo.",
      "AI automatically detects faces and isolates the foreground cleanly on the live checkerboard preview.",
      "Choose Transparent, Pure White, Passport Blue, Custom Color, or Upload Background Photo.",
      "Download your finished PNG, WebP, or JPG cutout instantly."
    ],
    supportedFormatsSummary: "Input: JPG, PNG, WebP. Output: Transparent PNG, WebP, or JPG with solid/photo backdrop.",
    faqs: [
      {
        question: "Does it avoid erasing parts of my face or hair?",
        answer: "Yes. Webhurry runs automatic MediaPipe face detection paired with neural IS-Net / selfie segmentation to lock detected facial features while cutting cleanly around hair and clothes."
      },
      {
        question: "Can I replace the removed background with another photo or white studio backdrop?",
        answer: "Yes. Under Replacement Background, choose White, Passport Blue, Studio Gray, any custom color, or upload your own background photo."
      },
      {
        question: "Are my personal photos uploaded anywhere for background removal?",
        answer: "Never. All neural inference, face detection, and compositing happen inside your browser."
      }
    ],
    relatedSlugs: [
      "passport-photo-sheet-maker",
      "passport-photo-resizer",
      "signature-resizer",
      "compress-image"
    ],
    keywords: [
      "remove background",
      "change photo background",
      "bg remove",
      "transparent png",
      "image background remover",
      "white background photo"
    ]
  }
];
