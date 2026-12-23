"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";

export type Locale = "en" | "hi" | "bn" | "mr" | "ta" | "es" | "fr" | "de";

export interface LanguageOption {
  code: Locale;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা" },
  { code: "mr", name: "Marathi", nativeName: "मराठी" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "de", name: "German", nativeName: "Deutsch" },
];

const STORAGE_KEY = "webhurry_locale";
const LOCALE_EVENT = "webhurry-locale-change";

const EN_MESSAGES: Record<string, string> = {
  "nav.pdf": "PDF Tools",
  "nav.convert": "Convert",
  "nav.image": "Image Tools",
  "nav.indian": "Indian Docs",
  "nav.workflow": "Workflow Builder",
  "nav.all": "All Tools",
  "nav.guides": "Guides",
  "hero.badge": "India's Fastest Tool · 100% Free · No Data Saved",
  "hero.title": "Everything you need for your documents.",
  "hero.subtitle": "100% free & fastest — your files stay on your device, zero data saved.",
  "hero.searchLabel": "Search document tools",
  "hero.searchPlaceholder": "Search PDF, OCR, background or Office tools...",
  "home.popular": "Popular Tools",
  "home.recent": "Recently Used Tools",
  "home.privacyTitle": "Built for zero-upload privacy",
  "home.privacyBody":
    "All tools on Webhurry run right inside your web browser on your own device. Your files never leave your phone or computer and clear automatically when you close or refresh the tab.",
  "home.featuresTitle": "Designed to save steps, not just clicks",
  "home.guidesTitle": "Practical Document Guides",
  "home.faqTitle": "Frequently Asked Questions",
  "tool.clientBadge": "100% Free · No data saved · Your device only",
  "tool.serverBadge": "Server-assisted · Deleted immediately",
  "tool.howTo": "How to use this tool",
  "tool.supported": "Supported formats & limits",
  "tool.faq": "Frequently Asked Questions",
  "tool.related": "Related tools",
  "tool.privacyHeading": "Privacy & Processing Note",
  "common.chooseFiles": "Choose files",
  "common.dropHint": "or drag and drop files here",
  "common.download": "Download",
  "common.reset": "Start over",
  "common.processing": "Processing...",
  "common.cancel": "Cancel",
  "common.confirm": "Confirm",
};

export const MESSAGES: Record<Locale, Record<string, string>> = {
  en: EN_MESSAGES,
  hi: {
    "nav.pdf": "PDF टूल्स",
    "nav.convert": "कन्वर्ट",
    "nav.image": "इमेज टूल्स",
    "nav.indian": "भारतीय दस्तावेज़",
    "nav.workflow": "वर्कफ़्लो बिल्डर",
    "nav.all": "सभी टूल्स",
    "nav.guides": "गाइड्स",
    "hero.badge": "भारत का सबसे तेज़ टूल · 100% मुफ़्त · कोई डेटा सेव नहीं",
    "hero.title": "आपके दस्तावेज़ों के लिए सब कुछ एक जगह।",
    "hero.subtitle": "100% मुफ़्त और सबसे तेज़ — आपकी फ़ाइलें कभी अपलोड या सेव नहीं होतीं।",
    "hero.searchLabel": "डॉक्यूमेंट टूल खोजें",
    "hero.searchPlaceholder": "आप अपने दस्तावेज़ के साथ क्या करना चाहते हैं?",
    "home.popular": "लोकप्रिय टूल्स",
    "home.recent": "हाल ही में उपयोग किए गए टूल्स",
    "home.privacyTitle": "जीरो-अपलोड गोपनीयता के लिए निर्मित",
    "home.privacyBody":
      "Webhurry पर सभी टूल्स सीधे आपके डिवाइस पर ही चलते हैं। आपकी फ़ाइलें कभी अपलोड नहीं होतीं और आपके फ़ोन या कंप्यूटर पर ही सुरक्षित रहती हैं।",
    "home.featuresTitle": "हर चरण में समय बचाने के लिए डिज़ाइन किया गया",
    "home.guidesTitle": "उपयोगी डॉक्यूमेंट गाइड्स",
    "home.faqTitle": "अक्सर पूछे जाने वाले प्रश्न",
    "tool.clientBadge": "आपके डिवाइस पर ही सुरक्षित · कोई अपलोड नहीं",
    "tool.serverBadge": "सर्वर-सहायता प्राप्त · तुरंत डिलीट",
    "tool.howTo": "इस टूल का उपयोग कैसे करें",
    "tool.supported": "समर्थित फ़ॉर्मेट और सीमाएं",
    "tool.faq": "अक्सर पूछे जाने वाले प्रश्न",
    "tool.related": "संबंधित टूल्स",
    "tool.privacyHeading": "गोपनीयता और प्रोसेसिंग नोट",
    "common.chooseFiles": "फ़ाइलें चुनें",
    "common.dropHint": "या फ़ाइलें यहाँ खींचें और छोड़ें",
    "common.download": "डाउनलोड करें",
    "common.reset": "फिर से शुरू करें",
    "common.processing": "प्रोसेस हो रहा है...",
    "common.cancel": "रद्द करें",
    "common.confirm": "पुष्टि करें",
  },
  bn: {
    ...EN_MESSAGES,
    "nav.convert": "রূপান্তর",
    "nav.workflow": "ওয়ার্কফ্লো",
    "nav.all": "সব টুল",
    "nav.guides": "গাইড",
    "hero.badge": "১০০% ফ্রি · কোনো ডেটা সংরক্ষণ নয়",
    "hero.searchPlaceholder": "আপনার ডকুমেন্ট দিয়ে কী করতে চান?",
    "common.chooseFiles": "ফাইল বেছে নিন",
    "common.dropHint": "অথবা ফাইল এখানে টেনে আনুন",
    "common.download": "ডাউনলোড",
    "common.reset": "আবার শুরু করুন",
    "common.processing": "প্রসেসিং হচ্ছে...",
    "common.cancel": "বাতিল",
    "common.confirm": "নিশ্চিত করুন",
  },
  mr: {
    ...EN_MESSAGES,
    "nav.convert": "रूपांतरित करा",
    "nav.workflow": "वर्कफ्लो",
    "nav.all": "सर्व साधने",
    "nav.guides": "मार्गदर्शिका",
    "hero.badge": "१००% मोफत · कोणताही डेटा सेव्ह नाही",
    "hero.searchPlaceholder": "तुम्हाला तुमच्या कागदपत्रासोबत काय करायचे आहे?",
    "common.chooseFiles": "फायली निवडा",
    "common.dropHint": "किंवा फायली येथे ड्रॅग आणि ड्रॉप करा",
    "common.download": "डाउनलोड करा",
    "common.reset": "पुन्हा सुरू करा",
    "common.processing": "प्रक्रिया सुरू आहे...",
    "common.cancel": "रद्द करा",
    "common.confirm": "पुष्टी करा",
  },
  ta: {
    ...EN_MESSAGES,
    "nav.convert": "மாற்று",
    "nav.workflow": "வொர்க்ஃப்ளோ",
    "nav.all": "அனைத்து கருவிகள்",
    "nav.guides": "வழிகாட்டிகள்",
    "hero.badge": "100% இலவசம் · தரவு சேமிக்கப்படாது",
    "hero.searchPlaceholder": "உங்கள் ஆவணத்தில் என்ன செய்ய விரும்புகிறீர்கள்?",
    "common.chooseFiles": "கோப்புகளைத் தேர்ந்தெடு",
    "common.dropHint": "அல்லது கோப்புகளை இங்கே இழுத்து விடவும்",
    "common.download": "பதிவிறக்கவும்",
    "common.reset": "மீண்டும் தொடங்கு",
    "common.processing": "செயலாக்கப்படுகிறது...",
    "common.cancel": "ரத்து செய்",
    "common.confirm": "உறுதிப்படுத்து",
  },
  es: {
    ...EN_MESSAGES,
    "nav.convert": "Convertir",
    "nav.workflow": "Flujo de trabajo",
    "nav.all": "Todas las herramientas",
    "nav.guides": "Guías",
    "hero.badge": "Herramienta Rápida · 100% Gratis · Sin Guardar Datos",
    "hero.searchPlaceholder": "¿Qué te gustaría hacer con tu documento?",
    "common.chooseFiles": "Elegir archivos",
    "common.dropHint": "o arrastra y suelta archivos aquí",
    "common.download": "Descargar",
    "common.reset": "Empezar de nuevo",
    "common.processing": "Procesando...",
    "common.cancel": "Cancelar",
    "common.confirm": "Confirmar",
  },
  fr: {
    ...EN_MESSAGES,
    "nav.convert": "Convertir",
    "nav.workflow": "Flux de travail",
    "nav.all": "Tous les outils",
    "nav.guides": "Guides",
    "hero.badge": "Outil Rapide · 100% Gratuit · Aucune Donnée Enregistrée",
    "hero.searchPlaceholder": "Que souhaitez-vous faire avec votre document ?",
    "common.chooseFiles": "Choisir des fichiers",
    "common.dropHint": "ou glissez-déposez vos fichiers ici",
    "common.download": "Télécharger",
    "common.reset": "Recommencer",
    "common.processing": "Traitement...",
    "common.cancel": "Annuler",
    "common.confirm": "Confirmer",
  },
  de: {
    ...EN_MESSAGES,
    "nav.convert": "Konvertieren",
    "nav.workflow": "Workflow",
    "nav.all": "Alle Tools",
    "nav.guides": "Anleitungen",
    "hero.badge": "Schnell & Kostenlos · Keine Daten Gespeichert",
    "hero.searchPlaceholder": "Was möchten Sie mit Ihrem Dokument tun?",
    "common.chooseFiles": "Dateien auswählen",
    "common.dropHint": "oder Dateien hierher ziehen und ablegen",
    "common.download": "Herunterladen",
    "common.reset": "Neu starten",
    "common.processing": "Verarbeitung...",
    "common.cancel": "Abbrechen",
    "common.confirm": "Bestätigen",
  },
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "en",
  setLocale: () => {},
  t: (key) => MESSAGES.en[key] ?? key,
});

function subscribeLocale(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCALE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCALE_EVENT, callback);
  };
}

function getLocaleSnapshot(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved && SUPPORTED_LANGUAGES.some((item) => item.code === saved)) {
      return saved;
    }
    return "en";
  } catch {
    return "en";
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore<Locale>(subscribeLocale, getLocaleSnapshot, () => "en");

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: Locale) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(LOCALE_EVENT));
    } catch {
      // ignore localStorage access failures
    }
  };

  const t = (key: string) => MESSAGES[locale][key] ?? MESSAGES.en[key] ?? key;

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
