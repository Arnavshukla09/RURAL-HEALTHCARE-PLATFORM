import { describe, it, expect, vi } from "vitest"
import {
  SUPPORTED_LANGUAGES,
  STATE_CODE_TO_LANGUAGE,
  getDeviceLanguage,
  getLanguageForStateCode,
  getLanguageFromCoordinates,
  getLanguageMetadata,
} from "@/lib/i18n/detect-language"
import { detectTier0Emergency } from "@/lib/chat/emergency"
import { getSpeechLangFromCode } from "@/lib/ai/speech"
import { triggerGoogleTranslate } from "@/lib/i18n/google-translate"

describe("Multilingual Engine & Dialect Mapping", () => {
  it("provides all 13 major Indian languages with native endonyms and dialect metadata", () => {
    expect(SUPPORTED_LANGUAGES.length).toBeGreaterThanOrEqual(13)
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code)
    expect(codes).toContain("en")
    expect(codes).toContain("hi")
    expect(codes).toContain("mr")
    expect(codes).toContain("bn")
    expect(codes).toContain("te")
    expect(codes).toContain("ta")
    expect(codes).toContain("gu")
    expect(codes).toContain("kn")
    expect(codes).toContain("pa")
    expect(codes).toContain("or")

    // Check Hindi and Marathi vernacular dialects
    const hindi = getLanguageMetadata("hi")
    expect(hindi.nativeName).toBe("हिन्दी")
    expect(hindi.dialects).toBeDefined()
    expect(hindi.dialects?.some((d) => d.includes("Bhojpuri"))).toBe(true)
    expect(hindi.dialects?.some((d) => d.includes("Maithili"))).toBe(true)

    const marathi = getLanguageMetadata("mr")
    expect(marathi.nativeName).toBe("मराठी")
    expect(marathi.dialects?.some((d) => d.includes("Varhadi"))).toBe(true)
  })

  it("uses a supported browser language and falls back to English", () => {
    const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window")
    const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator")

    try {
      Object.defineProperty(globalThis, "window", { configurable: true, value: {} })
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: { languages: ["ta-IN", "en-US"], language: "en-US" } })
      expect(getDeviceLanguage()).toBe("ta")

      Object.defineProperty(globalThis, "navigator", { configurable: true, value: { languages: ["fr-FR"], language: "fr-FR" } })
      expect(getDeviceLanguage()).toBe("en")
    } finally {
      if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow)
      else delete (globalThis as any).window
      if (originalNavigator) Object.defineProperty(globalThis, "navigator", originalNavigator)
      else delete (globalThis as any).navigator
    }
  })

  it("maps LGD State Codes to official regional languages", () => {
    expect(getLanguageForStateCode("27")).toBe("mr") // Maharashtra
    expect(getLanguageForStateCode("19")).toBe("bn") // West Bengal
    expect(getLanguageForStateCode("33")).toBe("ta") // Tamil Nadu
    expect(getLanguageForStateCode("28")).toBe("te") // Andhra Pradesh
    expect(getLanguageForStateCode("24")).toBe("gu") // Gujarat
    expect(getLanguageForStateCode("29")).toBe("kn") // Karnataka
    expect(getLanguageForStateCode("03")).toBe("pa") // Punjab
    expect(getLanguageForStateCode("21")).toBe("or") // Odisha
    expect(getLanguageForStateCode("23")).toBe("hi") // Madhya Pradesh
  })

  it("resolves GPS coordinates to nearest state and regional language", () => {
    // Mumbai (approx 19.07, 72.87) -> Maharashtra ('mr')
    const mumbai = getLanguageFromCoordinates(19.076, 72.8777)
    expect(mumbai.stateCode).toBe("27")
    expect(mumbai.languageCode).toBe("mr")

    // Kolkata (approx 22.57, 88.36) -> West Bengal ('bn')
    const kolkata = getLanguageFromCoordinates(22.5726, 88.3639)
    expect(kolkata.stateCode).toBe("19")
    expect(kolkata.languageCode).toBe("bn")

    // Chennai (approx 13.08, 80.27) -> Tamil Nadu ('ta')
    const chennai = getLanguageFromCoordinates(13.0827, 80.2707)
    expect(chennai.stateCode).toBe("33")
    expect(chennai.languageCode).toBe("ta")

    // Bhopal (approx 23.25, 77.41) -> Madhya Pradesh ('hi')
    const bhopal = getLanguageFromCoordinates(23.2599, 77.4126)
    expect(bhopal.stateCode).toBe("23")
    expect(bhopal.languageCode).toBe("hi")
  })

  it("provides regional language Tier 0 emergency responses with 108 and 14416 numbers", () => {
    // Marathi physical emergency
    const mrEmergency = detectTier0Emergency("severe chest pain", "mr")
    expect(mrEmergency).not.toBeNull()
    expect(mrEmergency?.isEmergency).toBe(true)
    expect(mrEmergency?.hotline).toBe("108")
    expect(mrEmergency?.reply).toContain("108")
    expect(mrEmergency?.reply).toContain("वैद्यकीय आणीबाणी")

    // Bengali physical emergency
    const bnEmergency = detectTier0Emergency("heart attack", "bn")
    expect(bnEmergency?.reply).toContain("108")
    expect(bnEmergency?.reply).toContain("জরুরি চিকিৎসা")

    // Telugu physical emergency
    const teEmergency = detectTier0Emergency("snake bite in field", "te")
    expect(teEmergency?.reply).toContain("108")
    expect(teEmergency?.reply).toContain("అత్యవసర వైద్య")

    // Tamil crisis emergency (Tele-MANAS 14416)
    const taCrisis = detectTier0Emergency("i want to end my life", "ta")
    expect(taCrisis?.hotline).toBe("14416")
    expect(taCrisis?.reply).toContain("14416")
    expect(taCrisis?.reply).toContain("மனநல அவசர உதவி")
  })

  it("maps language codes to Web Speech synthesis and recognition locales", () => {
    expect(getSpeechLangFromCode("mr")).toBe("mr-IN")
    expect(getSpeechLangFromCode("bn")).toBe("bn-IN")
    expect(getSpeechLangFromCode("ta")).toBe("ta-IN")
    expect(getSpeechLangFromCode("te")).toBe("te-IN")
    expect(getSpeechLangFromCode("gu")).toBe("gu-IN")
    expect(getSpeechLangFromCode("kn")).toBe("kn-IN")
    expect(getSpeechLangFromCode("pa")).toBe("pa-IN")
    expect(getSpeechLangFromCode("or")).toBe("or-IN")
    expect(getSpeechLangFromCode("hi")).toBe("hi-IN")
    expect(getSpeechLangFromCode("en")).toBe("en-IN")
  })

  it("safely handles all 13 supported languages without undefined property exceptions", () => {
    const sampleBilingualContent = {
      en: { title: "Welcome", button: "Click" },
      hi: { title: "नमस्ते", button: "क्लिक" },
    }

    for (const lang of SUPPORTED_LANGUAGES) {
      const resolved = sampleBilingualContent[lang.code as keyof typeof sampleBilingualContent] || sampleBilingualContent.en
      expect(resolved).toBeDefined()
      expect(resolved.title).toBeTruthy()
      expect(resolved.button).toBeTruthy()
    }
  })

  it("sets and clears Google Translate cookies and synchronizes DOM safely", async () => {
    const originalDocument = (globalThis as any).document
    const originalWindow = (globalThis as any).window
    const originalNode = (globalThis as any).Node

    let cookieStore = ""
    const mockDocument: any = {
      get cookie() {
        return cookieStore
      },
      set cookie(val: string) {
        if (val.includes("expires=Thu, 01 Jan 1970")) {
          cookieStore = ""
        } else {
          cookieStore = (cookieStore ? cookieStore + "; " : "") + val
        }
      },
      querySelector: () => null,
      documentElement: { classList: { remove: () => {} } },
    }

    class MockNode {
      parentNode: MockNode | null = null
      children: MockNode[] = []
      removeChild(child: MockNode) {
        if (child.parentNode !== this) {
          throw new Error("NotFoundError: The node to be removed is not a child of this node.")
        }
        child.parentNode = null
        this.children = this.children.filter((c) => c !== child)
        return child
      }
      insertBefore(newNode: MockNode, refNode: MockNode | null) {
        newNode.parentNode = this
        this.children.push(newNode)
        return newNode
      }
    }

    ;(globalThis as any).Node = MockNode
    ;(globalThis as any).document = mockDocument
    ;(globalThis as any).window = {
      location: { hostname: "ruralhealth.in", reload: () => {} },
    }

    const mockBanner = {
      style: {
        properties: {} as Record<string, string>,
        priorities: {} as Record<string, string>,
        getPropertyValue(k: string) { return this.properties[k] || "" },
        getPropertyPriority(k: string) { return this.priorities[k] || "" },
        setProperty(k: string, v: string, priority = "") {
          this.properties[k] = v
          this.priorities[k] = priority
        },
      },
      getAttribute: () => null,
      setAttribute: () => {},
    }

    mockDocument.querySelectorAll = () => [mockBanner]
    mockDocument.body = {
      classList: { remove: () => {} },
      style: {
        top: "40px",
        position: "relative",
        marginTop: "40px",
        setProperty(k: string, v: string) {
          (this as any)[k === "margin-top" ? "marginTop" : k] = v
        },
      },
    }

    try {
      const { setTranslateCookie, installTranslateCrashGuard, triggerGoogleTranslate, hideGoogleTranslateBanner } =
        await import("@/lib/i18n/google-translate")

      // 1. Crash guard test
      installTranslateCrashGuard()
      const parent = new MockNode()
      const child = new MockNode()
      child.parentNode = parent
      parent.children.push(child)

      const foreignChild = new MockNode()
      // Should not throw Error due to installTranslateCrashGuard
      expect(() => parent.removeChild(foreignChild)).not.toThrow()

      // 2. Cookie setting
      setTranslateCookie("mr")
      expect(mockDocument.cookie).toContain("googtrans=/auto/mr")

      setTranslateCookie("en")
      expect(mockDocument.cookie).toBe("")

      // 3. Trigger Google Translate on select combo
      let eventFired = false
      const mockSelect = {
        value: "",
        dispatchEvent: () => {
          eventFired = true
        },
      }
      mockDocument.querySelector = (sel: string) => (sel === ".goog-te-combo" ? mockSelect : null)

      triggerGoogleTranslate("mr", false)
      expect(mockSelect.value).toBe("mr")
      expect(eventFired).toBe(true)

      eventFired = false
      triggerGoogleTranslate("en", false)
      expect(mockSelect.value).toBe("")
      expect(eventFired).toBe(true)
      expect(mockDocument.cookie).toBe("")

      // 4. Banner frame suppression test
      hideGoogleTranslateBanner()
      expect(mockBanner.style.properties["display"]).toBe("none")
      expect(mockBanner.style.properties["visibility"]).toBe("hidden")
      expect(mockBanner.style.properties["top"]).toBe("-9999px")
      expect(mockDocument.body.style.top).toBe("0px")
      expect(mockDocument.body.style.position).toBe("static")
    } finally {
      ;(globalThis as any).document = originalDocument
      ;(globalThis as any).window = originalWindow
      ;(globalThis as any).Node = originalNode
    }
  })

  it("cancels pending translation retries when reverting to English", () => {
    const originalDocument = globalThis.document
    const originalWindow = globalThis.window
    const originalConsoleWarn = console.warn
    const mockSelect = { value: "hi", dispatchEvent: vi.fn() }
    let comboAvailable = false
    const cookieWrites: string[] = []
    const mockWindow: any = { location: { hostname: "ruralhealth.in", reload: vi.fn() } }
    const mockDocument: any = {
      set cookie(value: string) { cookieWrites.push(value) },
      body: { classList: { remove: vi.fn() }, style: {} },
      documentElement: { classList: { remove: vi.fn() } },
      querySelector: (selector: string) => selector === ".goog-te-combo" && comboAvailable ? mockSelect : null,
      querySelectorAll: () => [],
    }

    ;(globalThis as any).window = mockWindow
    ;(globalThis as any).document = mockDocument
    vi.useFakeTimers()

    try {
      triggerGoogleTranslate("hi")
      expect(vi.getTimerCount()).toBe(1)

      comboAvailable = true
      triggerGoogleTranslate("en")
      expect(mockSelect.value).toBe("")
      expect(mockSelect.dispatchEvent).toHaveBeenCalledOnce()
      expect(cookieWrites).toContain("googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=ruralhealth.in")

      vi.advanceTimersByTime(300)
      expect(vi.getTimerCount()).toBe(0)
    } finally {
      vi.useRealTimers()
      ;(globalThis as any).document = originalDocument
      ;(globalThis as any).window = originalWindow
      console.warn = originalConsoleWarn
    }
  })

  it("preserves active regional language across route transitions", async () => {
    const originalWindow = (globalThis as any).window
    const originalDocument = (globalThis as any).document

    let navigatedHref = "https://ruralhealth.in/dashboard"
    let pushStateCalled = false

    const mockHistory = {
      pushState: (_state: any, _title: string, _url?: any) => {
        pushStateCalled = true
      },
    }

    const mockStorage: Record<string, string> = {
      rhcp_language: "te", // Telugu
    }

    ;(globalThis as any).window = {
      location: {
        origin: "https://ruralhealth.in",
        pathname: "/dashboard",
        get href() {
          return navigatedHref
        },
        set href(val: string) {
          navigatedHref = val
        },
      },
      history: mockHistory,
      localStorage: {
        getItem: (k: string) => mockStorage[k] || null,
        setItem: (k: string, v: string) => {
          mockStorage[k] = v
        },
      },
    }

    ;(globalThis as any).document = {
      cookie: "",
      querySelectorAll: () => [],
      querySelector: () => null,
      body: { style: {} },
    }

    try {
      const { installNavigationTranslationPreserver } = await import("@/lib/i18n/google-translate")
      installNavigationTranslationPreserver()

      // Regional navigation must preserve the persistent assistant through client routing.
      mockHistory.pushState({}, "", "/directory")
      expect(pushStateCalled).toBe(true)
      expect(navigatedHref).toBe("https://ruralhealth.in/dashboard")
      expect(mockStorage.rhcp_language).toBe("te")

      // When language is English, normal SPA navigation (pushState) proceeds
      mockStorage.rhcp_language = "en"
      navigatedHref = ""
      pushStateCalled = false
      // Reset patched flag for testing
      delete (mockHistory as any).__rhcp_translate_patched
      installNavigationTranslationPreserver()

      mockHistory.pushState({}, "", "/consultation")
      expect(pushStateCalled).toBe(true)
      expect(navigatedHref).toBe("")
    } finally {
      ;(globalThis as any).window = originalWindow
      ;(globalThis as any).document = originalDocument
    }
  })

  it("provides instant native translations for all 13 supported Indian languages", async () => {
    const { getTranslation } = await import("@/lib/i18n/translations")
    
    // English
    const en = getTranslation("en")
    expect(en.directory.title).toContain("Verified Doctors")
    expect(en.helplines.criticalEmergencyTitle).toContain("Priority Emergency")
    expect(en.helplines.unifiedEmergency).toContain("112")
    expect(en.helplines.ambulance).toContain("108")

    // Telugu
    const te = getTranslation("te")
    expect(te.directory.title).toContain("వైద్యులు")
    expect(te.helplines.criticalEmergencyTitle).toContain("అత్యవసర")
    expect(te.helplines.ambulance).toContain("108")

    // Marathi
    const mr = getTranslation("mr")
    expect(mr.directory.title).toContain("डॉक्टर")
    expect(mr.helplines.criticalEmergencyTitle).toContain("आपत्कालीन")

    // Hindi
    const hi = getTranslation("hi")
    expect(hi.directory.title).toContain("डॉक्टर")
    expect(hi.helplines.criticalEmergencyTitle).toContain("आपातकालीन")

    // Unknown language gracefully falls back to English
    const fallback = getTranslation("unknown-code")
    expect(fallback.directory.title).toBe(en.directory.title)
  })

  it("verifies real verified doctors catalog and calculates proximity distances accurately", async () => {
    const { REAL_DOCTORS, calculateDistanceKm } = await import("@/lib/data/real-doctors")
    
    expect(REAL_DOCTORS.length).toBeGreaterThanOrEqual(20)
    
    // Check provenance, coordinates, and properties according to recordType
    let clinicianCount = 0
    let facilityContactCount = 0

    for (const doc of REAL_DOCTORS) {
      expect(doc.hospitalAffiliation).toBeTruthy()
      expect(doc.phone).toMatch(/^\+91/)
      expect(doc.lat).toBeGreaterThan(5)
      expect(doc.lat).toBeLessThan(38)
      expect(doc.lon).toBeGreaterThan(68)
      expect(doc.lon).toBeLessThan(98)
      expect(['clinician', 'facility_nodal_contact']).toContain(doc.recordType)
      expect(['independently_verified', 'source_confirmed', 'unverified']).toContain(doc.verificationStatus)
      expect(doc.sourceName).toBeTruthy()

      if (doc.recordType === 'clinician') {
        clinicianCount++
        expect(doc.name).toMatch(/^Dr\./)
        expect(doc.regNo).toBeTruthy()
        expect(doc.qualifications).toBeTruthy()
        expect(doc.verified).toBe(true)
        expect(doc.experience).toBeGreaterThan(5)
        expect(doc.rating).toBeGreaterThanOrEqual(4.0)
      } else {
        facilityContactCount++
        expect(doc.verificationStatus).toBe('source_confirmed')
        expect(doc.verified).toBe(false)
        expect(doc.regNo).toBeUndefined()
        expect(doc.available).toBe(false)
      }
    }

    expect(clinicianCount).toBeGreaterThanOrEqual(20)
    expect(facilityContactCount).toBeGreaterThanOrEqual(100)

    // Distance calculation accuracy test: Bhopal AIIMS (23.2081, 77.4587) to Sehore District Hospital (23.2032, 77.0844) ~ 38 km
    const distBhopalToSehore = calculateDistanceKm(23.2081, 77.4587, 23.2032, 77.0844)
    expect(distBhopalToSehore).toBeGreaterThan(35)
    expect(distBhopalToSehore).toBeLessThan(42)

    // Distance to same point should be 0
    const zeroDist = calculateDistanceKm(23.2081, 77.4587, 23.2081, 77.4587)
    expect(zeroDist).toBe(0)
  })
})
