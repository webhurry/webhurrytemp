import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { PwaProvider } from "@/lib/pwa";
import { ToastProvider } from "@/components/ui/Toast";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InstallAppPopup } from "@/components/pwa/InstallAppPopup";
import { AmbientBackgroundShapes } from "@/components/layout/AmbientBackgroundShapes";
import { SITE_NAME, SITE_TAGLINE, buildPageMetadata, getSiteUrl } from "@/lib/seo/metadata";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-jakarta",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#1E1E1E" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  ...buildPageMetadata({
    title: `${SITE_NAME} — Free Private PDF, AI, Office & Exam Tools`,
    description: SITE_TAGLINE,
    path: "/",
  }),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const rawGaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  const gaId = rawGaId && /^G-[A-Z0-9]+$/i.test(rawGaId) ? rawGaId : undefined;
  const gscVerification = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();
  const rawAdsense = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();
  const adsenseClient =
    rawAdsense && /^(ca-)?pub-\d+$/i.test(rawAdsense) ? rawAdsense : undefined;

  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} h-full antialiased`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('webhurry_theme');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}",
          }}
        />
        {gscVerification && (
          <meta name="google-site-verification" content={gscVerification} />
        )}
      </head>
      <body className="min-h-full flex flex-col bg-[var(--color-page-bg)] text-[var(--color-navy)]">
        <I18nProvider>
          <PwaProvider>
            <ToastProvider>
              <Header />
              <main id="main-content" className="relative flex-1 overflow-x-clip">
                <AmbientBackgroundShapes />
                <div className="relative z-10">{children}</div>
              </main>
              <Footer />
              <InstallAppPopup />
            </ToastProvider>
          </PwaProvider>
        </I18nProvider>

        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', ${JSON.stringify(gaId)}, { anonymize_ip: true });`}
            </Script>
          </>
        )}

        {adsenseClient && (
          <Script
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
