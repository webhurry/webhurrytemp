"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";

export type Locale = "en" | "hi";

const STORAGE_KEY = "webhurry_locale";
const LOCALE_EVENT = "webhurry-locale-change";

export const MESSAGES: Record<Locale, Record<string, string>> = {
  en: {
    "nav.pdf": "PDF Tools",
    "nav.convert": "Convert",
    "nav.image": "Image Tools",
    "nav.indian": "Indian Docs",
    "nav.workflow": "Workflow Builder",
    "nav.all": "All Tools",
    "nav.guides": "Guides",
    "hero.badge": "India's Fastest Tool · 100% Free · No Sign-Up",
    "hero.title": "Everything you need for your documents.",
    "hero.subtitle": "India's fastest, free & private PDF, image, and form tools — works right on your device.",
    "hero.searchLabel": "Search document tools",
    "hero.searchPlaceholder": "What would you like to do with your document?",
    "home.popular": "Popular Tools",
    "home.recent": "Recently Used Tools",
    "home.privacyTitle": "Built for zero-upload privacy",
    "home.privacyBody": "All tools on Webhurry run right inside your web browser on your own device. Your files never leave your phone or computer and clear automatically when you close or refresh the tab.",
    "home.featuresTitle": "Designed to save steps, not just clicks",
    "home.guidesTitle": "Practical Document Guides",
    "home.faqTitle": "Frequently Asked Questions",
    "tool.clientBadge": "Stays on your device · No upload",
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
  },
  hi: {
    "nav.pdf": "PDF टूल्स",
    "nav.convert": "कन्वर्ट",
    "nav.image": "इमेज टूल्स",
    "nav.indian": "भारतीय दस्तावेज़",
    "nav.workflow": "वर्कफ़्लो बिल्डर",
    "nav.all": "सभी टूल्स",
    "nav.guides": "गाइड्स",
    "hero.badge": "भारत का सबसे तेज़ टूल · 100% मुफ़्त · बिना लॉगिन",
    "hero.title": "आपके दस्तावेज़ों के लिए सब कुछ एक जगह।",
    "hero.subtitle": "भारत के सबसे तेज़, मुफ़्त और निजी PDF, इमेज और परीक्षा टूल्स — सीधे आपके डिवाइस पर।",
    "hero.searchLabel": "डॉक्यूमेंट टूल खोजें",
    "hero.searchPlaceholder": "आप अपने दस्तावेज़ के साथ क्या करना चाहते हैं?",
    "home.popular": "लोकप्रिय टूल्स",
    "home.recent": "हाल ही में उपयोग किए गए टूल्स",
    "home.privacyTitle": "जीरो-अपलोड गोपनीयता के लिए निर्मित",
    "home.privacyBody": "Webhurry पर सभी टूल्स सीधे आपके डिवाइस पर ही चलते हैं। आपकी फ़ाइलें कभी अपलोड नहीं होतीं और आपके फ़ोन या कंप्यूटर पर ही सुरक्षित रहती हैं।",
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
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "hi" ? "hi" : "en";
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
