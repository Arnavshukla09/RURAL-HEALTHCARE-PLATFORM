import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { AppProvider } from "@/components/providers/AppProvider"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { AccessibilityBar } from "@/components/AccessibilityBar"
import { BottomTabBar } from "@/components/BottomTabBar"
import { Toaster } from "@/components/ui/toaster"
import { Analytics } from "@vercel/analytics/react"
import { PwaUpdaterAndInstaller } from "@/components/PwaUpdaterAndInstaller"
import { FloatingChatClient } from "@/components/FloatingChatClient"
import { LanguageSuggestionBanner } from "@/components/LanguageSuggestionBanner"
import { TranslationRouteObserver } from "@/components/TranslationRouteObserver"
import Script from "next/script"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

export const metadata: Metadata = {
  title: "RuralHealth — Quality Healthcare for Everyone",
  description: "AI-powered rural healthcare platform with specialist consultations, symptom checking, health information, and facility locator for rural India.",
  keywords: "rural healthcare, telemedicine, AI health, India healthcare, symptom checker",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "RuralHealth",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
  authors: [{ name: "Arnav Shukla", url: "https://github.com/Arnavshukla09" }],
  creator: "Arnav Shukla",
}


export const viewport = {
  themeColor: "#0ea5e9",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        {/* Sync html lang attribute, translation cookies, and crash guard before paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
              try {
                var l = localStorage.getItem("rhcp_language");
                if (l) {
                  document.documentElement.lang = l;
                  var host = window.location.hostname;
                  if (l === "en") {
                    document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
                    document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=" + host + ";";
                  } else {
                    document.cookie = "googtrans=/auto/" + l + "; path=/;";
                    document.cookie = "googtrans=/auto/" + l + "; path=/; domain=" + host + ";";
                    document.cookie = "googtrans=/en/" + l + "; path=/;";
                    document.cookie = "googtrans=/en/" + l + "; path=/; domain=" + host + ";";
                  }
                }
              } catch(e) {}
              try {
                if (typeof Node !== 'undefined' && Node.prototype && !window.__rhcpTranslateCrashGuardInstalled) {
                  var origRemoveChild = Node.prototype.removeChild;
                  Node.prototype.removeChild = function(c) {
                    if (c.parentNode !== this) {
                      if (c.parentNode) return c.parentNode.removeChild(c);
                      return c;
                    }
                    return origRemoveChild.call(this, c);
                  };
                  var origInsertBefore = Node.prototype.insertBefore;
                  Node.prototype.insertBefore = function(n, r) {
                    if (r && r.parentNode !== this) {
                      return origInsertBefore.call(this, n, null);
                    }
                    return origInsertBefore.call(this, n, r);
                  };
                  window.__rhcpTranslateCrashGuardInstalled = true;
                }
              } catch(e) {}
              // Continuous early suppression of Google Translate banner to ensure navbar is never covered
              try {
                var cleanBanner = function() {
                  var frames = document.querySelectorAll('iframe.skiptranslate, .goog-te-banner-frame, iframe[id*=":1.container"], iframe[id*=":2.container"], [class*="VIpgJd-ZVi9od"]');
                  for (var i = 0; i < frames.length; i++) {
                    var styles = { display: 'none', visibility: 'hidden', height: '0px', top: '-9999px' };
                    for (var property in styles) {
                      if (frames[i].style.getPropertyValue(property) !== styles[property] || frames[i].style.getPropertyPriority(property) !== 'important') {
                        frames[i].style.setProperty(property, styles[property], 'important');
                      }
                    }
                  }
                  if (document.body) {
                    if (document.body.style.top && document.body.style.top !== '0px') {
                      document.body.style.setProperty('top', '0px', 'important');
                    }
                    if (document.body.style.position && document.body.style.position !== 'static') {
                      document.body.style.setProperty('position', 'static', 'important');
                    }
                    if (document.body.style.marginTop && document.body.style.marginTop !== '0px') {
                      document.body.style.setProperty('margin-top', '0px', 'important');
                    }
                  }
                };
                if (typeof MutationObserver !== 'undefined' && !window.__rhcpTranslateBannerObserver) {
                  var obs = new MutationObserver(cleanBanner);
                  obs.observe(document.documentElement, {
                    childList: true,
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['style', 'class']
                  });
                  window.__rhcpTranslateBannerObserver = obs;
                }
              } catch(e) {}
              // Next.js client navigation preserves the avatar/session in every language.
              // TranslationRouteObserver refreshes online display translations after navigation.
              window.googleTranslateElementInit = function() {
                try {
                  if (window.google && window.google.translate) {
                    new window.google.translate.TranslateElement({
                      pageLanguage: 'en',
                      includedLanguages: 'en,hi,mr,bn,te,ta,gu,kn,pa,or,ml,as,ur',
                      autoDisplay: false
                    }, 'google_translate_element');
                  }
                } catch(e) {}
              };
              })();
            `,
          }}
        />
        {/* Preconnect to critical third-party origins to improve LCP */}
        <link rel="preconnect" href="https://translate.google.com" />
        <link rel="dns-prefetch" href="https://translate.google.com" />
        <link rel="dns-prefetch" href="https://generativelanguage.googleapis.com" />
        <link rel="dns-prefetch" href="https://a.basemaps.cartocdn.com" />
      </head>
      <body className={`${inter.className} min-h-screen bg-gray-50 flex flex-col`}>
        <div id="google_translate_element" className="hidden" style={{ display: "none" }} aria-hidden="true" />
        <Script
          src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
          strategy="afterInteractive"
        />
        <AppProvider>
          <TranslationRouteObserver />
          <LanguageSuggestionBanner />
          <AccessibilityBar />
          <Header />
          <main className="flex-1 pb-16 md:pb-0">
            {children}
          </main>
          <Footer />
          <BottomTabBar />
          <FloatingChatClient />
          <Toaster />
          <PwaUpdaterAndInstaller />
          <Analytics />
        </AppProvider>
      </body>
    </html>
  )
}
