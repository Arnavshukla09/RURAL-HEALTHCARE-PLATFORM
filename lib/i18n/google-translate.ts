/**
 * lib/i18n/google-translate.ts
 *
 * Client-Side Google Translate Integration for Zero-Cost Full Site Regional Translation ($0 Free Tier).
 * Enables seamless on-the-fly DOM translation across all 13 supported Indian languages:
 * English (en), Hindi (hi), Marathi (mr), Bengali (bn), Telugu (te), Tamil (ta),
 * Gujarati (gu), Kannada (kn), Punjabi (pa), Odia (or), Malayalam (ml), Assamese (as), Urdu (ur).
 */

declare global {
  interface Window {
    google?: any
    googleTranslateElementInit?: () => void
    __rhcpTranslateCrashGuardInstalled?: boolean
    __rhcpTranslateBannerObserver?: MutationObserver
  }
}

let pendingTranslationRetry: ReturnType<typeof setInterval> | undefined

/**
 * Patch DOM methods to avoid React crashing with:
 * "NotFoundError: Failed to execute 'removeChild' on 'Node'"
 * when Google Translate mutates DOM text nodes into <font> tags.
 */
export function installTranslateCrashGuard() {
  if (typeof window === "undefined" || typeof Node === "undefined" || window.__rhcpTranslateCrashGuardInstalled) return

  try {
    const originalRemoveChild = Node.prototype.removeChild
    Node.prototype.removeChild = function <T extends Node>(child: T): T {
      if (child.parentNode !== this) {
        if (child.parentNode) {
          return child.parentNode.removeChild(child)
        }
        return child
      }
      return originalRemoveChild.call(this, child) as T
    }

    const originalInsertBefore = Node.prototype.insertBefore
    Node.prototype.insertBefore = function <T extends Node>(newNode: T, referenceNode: Node | null): T {
      if (referenceNode && referenceNode.parentNode !== this) {
        return originalInsertBefore.call(this, newNode, null) as T
      }
      return originalInsertBefore.call(this, newNode, referenceNode) as T
    }
    window.__rhcpTranslateCrashGuardInstalled = true
  } catch (err) {
    console.warn("[i18n] Translate crash guard init warning:", err)
  }
}

/**
 * Clean up Google Translate DOM artifacts:
 * - Hides all top banner iframes (.skiptranslate, .goog-te-banner-frame, VIpgJd, etc.)
 * - Resets document.body position and margin offsets so the navigation bar is never obscured.
 */
export function hideGoogleTranslateBanner() {
  if (typeof document === "undefined") return

  try {
    const banners = document.querySelectorAll<HTMLElement>(
      'iframe.skiptranslate, .goog-te-banner-frame, iframe[id*=":1.container"], iframe[id*=":2.container"], iframe[src*="translate.google"], [class*="VIpgJd-ZVi9od-ORHb-Oxf5td"], [class*="VIpgJd-ZVi9od-aZ2wEe-wOHMyf"], [class*="VIpgJd-ZVi9od-ORHb-OEVmcd"], [class*="VIpgJd-ZVi9od-l4eHX"]'
    )
    banners.forEach((el) => {
      // The observer watches style: writing the same value again causes an endless callback loop.
      const styles: Record<string, string> = { display: "none", visibility: "hidden", height: "0px", width: "0px", opacity: "0", "pointer-events": "none", position: "absolute", top: "-9999px", left: "-9999px" }
      for (const [property, value] of Object.entries(styles)) {
        if (el.style.getPropertyValue(property) !== value || el.style.getPropertyPriority(property) !== "important") el.style.setProperty(property, value, "important")
      }
      if (el.getAttribute("aria-hidden") !== "true") el.setAttribute("aria-hidden", "true")
    })

    if (document.body) {
      if (document.body.style.top && document.body.style.top !== "0px") {
        document.body.style.setProperty("top", "0px", "important")
      }
      if (document.body.style.position && document.body.style.position !== "static") {
        document.body.style.setProperty("position", "static", "important")
      }
      if (document.body.style.marginTop && document.body.style.marginTop !== "0px") {
        document.body.style.setProperty("margin-top", "0px", "important")
      }
    }
  } catch (err) {
    // Non-blocking cleanup
  }
}

/**
 * Start an observer to continuously suppress any banner iframes injected by Google Translate.
 */
export function startGoogleTranslateBannerSuppression() {
  if (typeof window === "undefined" || typeof document === "undefined") return

  hideGoogleTranslateBanner()

  if (typeof MutationObserver !== "undefined" && !window.__rhcpTranslateBannerObserver) {
    const observer = new MutationObserver(() => {
      hideGoogleTranslateBanner()
    })

    try {
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["style", "class"],
      })
      window.__rhcpTranslateBannerObserver = observer
    } catch {}
  }
}

/**
 * Preserve Next.js client routing and the mounted assistant in every language.
 * Online DOM translation is refreshed by TranslationRouteObserver after navigation.
 */
export function installNavigationTranslationPreserver() {
  if (typeof window === "undefined" || typeof window.history === "undefined") return

  // Compatibility entry point: intentionally do not override history.pushState.
}

// Ensure crash guard, banner suppression, and route translation preserver are initialized on client
if (typeof window !== "undefined") {
  installTranslateCrashGuard()
  startGoogleTranslateBannerSuppression()
  installNavigationTranslationPreserver()
}

/**
 * Set Google Translate cookies across all relevant host and subdomain paths.
 */
export function setTranslateCookie(langCode: string) {
  if (typeof document === "undefined" || typeof window === "undefined") return

  const isEnglish = langCode === "en"
  const host = window.location.hostname
  const domains = [host, `.${host}`, ""]

  domains.forEach((d) => {
    const domainPart = d ? `; domain=${d}` : ""
    if (isEnglish) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/${domainPart}`
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${domainPart}`
    } else {
      document.cookie = `googtrans=/auto/${langCode}; path=/${domainPart}`
      document.cookie = `googtrans=/en/${langCode}; path=/${domainPart}`
    }
  })
}

/**
 * Force Google Translate to re-evaluate and re-translate newly rendered DOM nodes.
 * Used on SPA route transitions when a regional language is selected.
 */
export function retranslateCurrentPage(langCode: string) {
  if (typeof window === "undefined" || typeof document === "undefined" || !langCode || langCode === "en") return

  setTranslateCookie(langCode)
  hideGoogleTranslateBanner()

  const select = document.querySelector<HTMLSelectElement>(".goog-te-combo")
  if (select) {
    // Toggle select element to force Google Translate to re-scan newly mounted nodes
    select.value = ""
    select.dispatchEvent(new Event("change"))

    setTimeout(() => {
      select.value = langCode
      select.dispatchEvent(new Event("change"))
      setTimeout(hideGoogleTranslateBanner, 50)
      setTimeout(hideGoogleTranslateBanner, 300)
    }, 100)
  }
}

/**
 * Programmatically trigger Google Translate to translate the DOM into targetLang.
 * If the widget combo select is present, dispatches the change event immediately.
 * If not yet in DOM, retries briefly and falls back to a page reload if requested.
 */
export function triggerGoogleTranslate(langCode: string, allowReload = false) {
  if (typeof window === "undefined" || typeof document === "undefined") return

  if (pendingTranslationRetry) {
    clearInterval(pendingTranslationRetry)
    pendingTranslationRetry = undefined
  }

  // 1. Update googtrans cookies
  setTranslateCookie(langCode)

  // 2. Suppress any banner frame that might appear
  hideGoogleTranslateBanner()

  // 3. Select English in the widget so it restores text nodes it translated outside React.
  if (langCode === "en") {
    document.documentElement.classList.remove("translated-ltr", "translated-rtl")
    document.body?.classList.remove("translated-ltr", "translated-rtl")

    const select = document.querySelector<HTMLSelectElement>(".goog-te-combo")
    if (select) {
      // Google Translate uses the empty option to restore the original page language.
      select.value = ""
      select.dispatchEvent(new Event("change", { bubbles: true }))
      setTimeout(hideGoogleTranslateBanner, 50)
      setTimeout(hideGoogleTranslateBanner, 300)
    }

    try {
      const banner = document.querySelector<HTMLIFrameElement>(".goog-te-banner-frame")
      const btn = banner?.contentDocument?.querySelector<HTMLElement>(".goog-te-button button")
      if (btn) btn.click()
    } catch {}

    if (allowReload) {
      window.location.reload()
      return
    }
    return
  }

  // 4. Locate Google Translate select dropdown element (.goog-te-combo)
  const select = document.querySelector<HTMLSelectElement>(".goog-te-combo")
  if (select) {
    if (select.value !== langCode) {
      select.value = langCode
      select.dispatchEvent(new Event("change"))
    }
    setTimeout(hideGoogleTranslateBanner, 50)
    setTimeout(hideGoogleTranslateBanner, 300)
    return
  }

  // 5. Retry finding .goog-te-combo if script is still initializing
  let attempts = 0
  const maxAttempts = 6
  pendingTranslationRetry = setInterval(() => {
    attempts++
    hideGoogleTranslateBanner()
    const retrySelect = document.querySelector<HTMLSelectElement>(".goog-te-combo")
    if (retrySelect) {
      if (pendingTranslationRetry) clearInterval(pendingTranslationRetry)
      pendingTranslationRetry = undefined
      if (retrySelect.value !== langCode) {
        retrySelect.value = langCode
        retrySelect.dispatchEvent(new Event("change"))
      }
      setTimeout(hideGoogleTranslateBanner, 50)
      setTimeout(hideGoogleTranslateBanner, 300)
    } else if (attempts >= maxAttempts) {
      if (pendingTranslationRetry) clearInterval(pendingTranslationRetry)
      pendingTranslationRetry = undefined
      if (allowReload && langCode !== "en") {
        window.location.reload()
      }
    }
  }, 250)
}
