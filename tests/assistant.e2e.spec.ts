import { test, expect, type Page } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  // Isolate speech plumbing; these tests do not certify microphone/model accuracy.
  await page.addInitScript(() => {
    const codes = ["en", "hi", "mr", "bn", "te", "ta", "gu", "kn", "pa", "or", "ml", "as", "ur"]
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      getVoices: () => codes.map(code => ({ lang: `${code}-IN`, localService: true, name: code, default: code === "en", voiceURI: code })),
      speak: (utterance: SpeechSynthesisUtterance) => { (window as any).__speechCalls = ((window as any).__speechCalls || 0) + 1; (window as any).__speechLocales = [...((window as any).__speechLocales || []), utterance.lang]; if (!(window as any).__holdSpeech) setTimeout(() => utterance.onend?.({} as SpeechSynthesisEvent), 10) },
      cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {},
    } })
    // Fake voice records cannot be assigned to a real native utterance.voice setter.
    // Mock both sides of synthesis; otherwise TypeError prevents any speech turn.
    class Utterance { constructor(public text: string) {} }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: Utterance })
    class Recognition {
      static available() { (window as any).__localRecognitionChecks = ((window as any).__localRecognitionChecks || 0) + 1; return Promise.resolve("available") }
      onstart?: () => void
      start() { (window as any).__activeRecognition = this; this.onstart?.() }
      abort() {}
      stop() {}
    }
    Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Recognition })
    ;(window as any).__localRecognitionChecks = 0
  })
  await page.route("https://translate.google.com/**", route => route.abort())
  await page.route("https://translate.googleapis.com/**", route => route.abort())
  await page.route("**/api/assistant/voice", route => route.fulfill({ json: { available: false, asrLanguages: [], ttsLanguages: [] } }))
})

async function openGuide(page: Page) {
  await page.goto("/")
  await page.getByTestId("assistant-open").click()
  return page.getByRole("dialog", { name: "RuralHealth", exact: true })
}
async function send(page: Page, text: string) {
  const input = page.getByRole("textbox", { name: "Type instead", exact: true })
  await input.fill(text)
  await input.press("Enter")
}

test("guides a non-reader through symptom intake with explicit units", async ({ page }) => {
  const guide = await openGuide(page)
  await send(page, "check symptoms")
  await expect(guide).toContainText("How old")
  await send(page, "6 months")
  await expect(guide).toContainText(/how many days/i)
  await send(page, "1")
  await send(page, "mild")
  await expect(guide).toContainText("temperature")
  await send(page, "100")
  await expect(guide.getByRole("button", { name: "1. °C", exact: true })).toBeVisible()
  await guide.getByRole("button", { name: "2. °F", exact: true }).click()
  await send(page, "cough")
  await expect(guide).toContainText("health centre")
})

test("emergency guidance interrupts intake and works after network loss", async ({ page, context }) => {
  const guide = await openGuide(page)
  await context.setOffline(true)
  await send(page, "book an appointment and I have chest pain")
  await expect(guide.getByRole("link", { name: "Call 108", exact: true })).toHaveAttribute("href", "tel:108")
  await expect(guide).toContainText("Do not wait")
})

test("all13 language options include Assamese and Urdu direction", async ({ page }) => {
  const guide = await openGuide(page)
  await guide.getByRole("button", { name: "Settings", exact: true }).click()
  const selector = guide.getByRole("combobox")
  await expect(selector.locator("option")).toHaveCount(13)
  await selector.selectOption("as")
  await expect(guide).toContainText("স্বাস্থ্য")
  await selector.selectOption("ur")
  await expect(page.getByTestId("voice-assistant")).toHaveAttribute("dir", "rtl")
})

test("switching from Telugu to English restores the page and assistant immediately", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("rhcp_language", "te"))
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const selector = document.createElement("select")
      selector.className = "goog-te-combo"
      selector.add(new Option("English", ""))
      selector.add(new Option("Telugu", "te"))
      selector.addEventListener("change", () => {
        const translations = new Map([
          ["main h1", "గ్రామీణ సమాజాలను నాణ్యమైన ఆరోగ్య సంరక్షణతో అనుసంధానించడం"],
          ["main section p", "డిజిటల్ ఆవిష్కరణల ద్వారా గ్రామాలకు మరియు వైద్య సంరక్షణకు మధ్య ఉన్న అంతరాన్ని పూడ్చడం"],
          ['main button[data-voice-control="ui.141f698945606c64"] span', "అత్యవసర SOS"],
        ])
        for (const [targetSelector, translated] of translations) {
          const element = document.querySelector<HTMLElement>(targetSelector)
          if (!element) continue
          element.dataset.originalText ||= element.textContent || ""
          element.textContent = selector.value
            ? translated
            : element.dataset.originalText
        }
      })
      document.body.append(selector)
    }, { once: true })
  })
  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("lang", "te")

  const guide = await openGuide(page)
  await expect(guide).toContainText("నమస్కారం")

  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toContainText("గ్రామీణ")
  await expect(page.locator("main section p").first()).toContainText("డిజిటల్ ఆవిష్కరణల")
  await expect(page.locator('main button[data-voice-control="ui.141f698945606c64"] span')).toContainText("అత్యవసర SOS")

  await page.getByRole("button", { name: "Select language", exact: true }).click()
  const options = page.locator("#header-language-options")
  await options.getByRole("button", { name: "English English", exact: true }).click()

  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Connecting Rural Communities")
  await expect(page.locator("main section p").first()).toContainText("Bridging the gap")
  await expect(page.locator('main button[data-voice-control="ui.141f698945606c64"] span')).toHaveText("Emergency SOS")
  await expect(guide).toContainText("Hello. I am your health guide.")

  await expect.poll(() => page.evaluate(() => (window as any).__speechLocales || [])).toContain("en-IN")
})

test("arbitrary URL identity cannot enter a consultation", async ({ page }) => {
  await page.goto("/teleconsult/room?id=unverified-room&role=doctor&name=Fake")
  await expect(page.locator("iframe")).toHaveCount(0)
  await expect(page.getByRole("heading", { name: "Unable to join consultation" })).toBeVisible()
  await expect(page.getByRole("alert").filter({ hasText: "Open a valid appointment link to join" })).toBeVisible()
})

test("denied appointment authorization cannot initialize a conference", async ({ page }) => {
  await page.route("**/api/teleconsult/room", route => route.fulfill({ status: 403, json: { error: "Consultation access denied" } }))
  await page.goto("/teleconsult/room?appointmentId=55555555-5555-4555-8555-555555555555&role=doctor&name=Fake")
  await expect(page.getByRole("alert").filter({ hasText: "Consultation access denied" })).toBeVisible()
  await expect(page.locator("iframe")).toHaveCount(0)
})

test("probes offline recognition only after the user activates offline voice", async ({ page, context }) => {
  const guide = await openGuide(page)
  expect(await page.evaluate(() => (window as any).__localRecognitionChecks)).toBe(0)
  await guide.getByRole("button", { name: "Stop", exact: true }).click()
  await context.setOffline(true)
  await guide.getByRole("button", { name: "Speak", exact: true }).click()
  await expect.poll(() => page.evaluate(() => (window as any).__localRecognitionChecks)).toBeGreaterThan(0)
})

test("font and contrast commands share toolbar state without trapping an ongoing task", async ({ page }) => {
  const guide = await openGuide(page)
  await send(page, "check symptoms")
  await send(page, "Increase the font size.")
  await expect(page.locator("html")).toHaveCSS("font-size", "18px")
  await send(page, "accessibility options")
  await expect(page.getByTestId("accessibility-font-size")).toHaveText("18px")
  await page.getByTestId("accessibility-toolbar").getByRole("button", { name: "Increase font size", exact: true }).click()
  await expect(page.locator("html")).toHaveCSS("font-size", "20px")
  await send(page, "high contrast on")
  await expect(page.locator("html")).toHaveAttribute("data-high-contrast", "")
  await send(page, "30")
  await expect(guide).toContainText("how many days")
  await send(page, "correct last answer")
  await expect(guide.locator("p").filter({ hasText: "How old" }).last()).toBeVisible()
  await send(page, "31")
  await expect(guide).toContainText("how many days")
  await send(page, "new request health information")
  await expect(page).toHaveURL(/health-info/)
  await expect(guide).toBeVisible()
  await send(page, "reset accessibility")
  await expect(page.locator("html")).toHaveCSS("font-size", "16px")
  await expect(page.locator("html")).not.toHaveAttribute("data-high-contrast")
})

test("all thirteen native accessibility commands change actual root settings", async ({ page }) => {
  const guide = await openGuide(page)
  await guide.getByRole("button", { name: "Settings", exact: true }).click()
  const { CONTROL_PROMPTS } = await import("../lib/assistant/control-catalog")
  for (const [code, catalog] of Object.entries(CONTROL_PROMPTS)) {
    await page.getByRole("dialog", { name: "RuralHealth", exact: true }).getByRole("combobox").selectOption(code)
    const input = page.getByTestId("voice-assistant").locator('input')
    await input.fill(catalog.resetAccessibility); await input.press("Enter")
    await input.fill(catalog.increaseFont); await input.press("Enter")
    await expect(page.locator("html")).toHaveCSS("font-size", "18px")
    await input.fill(catalog.contrastOn); await input.press("Enter")
    await expect(page.locator("html")).toHaveAttribute("data-high-contrast", "")
  }
})

test("keeps conversation and action buttons separate on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const guide = await openGuide(page)
  await expect(guide.getByTestId("assistant-conversation")).toBeVisible()
  await expect(guide.getByTestId("assistant-action-panel")).toBeHidden()
  await expect(guide.getByTestId("assistant-conversation").getByRole("button")).toHaveCount(0)
  await expect(guide.getByRole("textbox", { name: "Type instead", exact: true })).toBeInViewport()
  await send(page, "show actions")
  await expect(guide.getByTestId("assistant-action-panel").getByRole("button", { name: "Book a doctor", exact: true })).toBeVisible()
  await send(page, "open chat")
  await expect(guide.getByTestId("assistant-conversation")).toContainText("health guide")
  await expect(guide.getByRole("button", { name: "Cancel task", exact: true })).toBeInViewport()
  await page.screenshot({ path: "scratch/assistant-chat-mobile.png" })
})

test("groups map controls and keeps nearest within the chosen service", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route("**/api/facilities/nearby?**", route => route.fulfill({ json: { facilities: [{ id: "test-clinic", name: "Test Clinic", type: "clinic", lat: 23.26, lon: 77.41, distance_km: 1, phone: null, address: "Bhopal", district: "Bhopal" }] } }))
  await page.route("**/api/facilities/district/**", route => route.fulfill({ json: { facilities: [{ id: "test-clinic", nameEn: "Test Clinic", nameHi: "परीक्षण क्लिनिक", tier: "chc", lat: 23.26, lon: 77.41, phone: null, addressEn: "Bhopal", addressHi: "भोपाल", blockName: "Bhopal" }] } }))
  await page.route("https://*.tile.openstreetmap.org/**", route => route.abort())
  await page.goto("/locations")
  const search = page.getByTestId("facility-search-controls")
  await expect(search.getByTestId("facility-location-search")).toBeVisible()
  const filters = search.getByTestId("facility-service-filters")
  const clinic = filters.getByRole("button").filter({ hasText: "Clinic" })
  await clinic.click()
  await search.getByTestId("facility-location-actions").getByRole("button", { name: "Nearest", exact: true }).click()
  await expect(clinic).toHaveAttribute("aria-pressed", "true")
  await expect(search.getByRole("status")).toContainText("Test Clinic")
  await expect(page.getByTestId("map-navigation-controls").getByRole("button")).toHaveCount(7)
  await page.getByTestId("map-navigation-controls").getByRole("button", { name: "Zoom in", exact: true }).click()
  await page.getByTestId("map-navigation-controls").getByRole("button", { name: "Move map up", exact: true }).click()
  await expect(page.locator(".leaflet-control-zoom")).toHaveCount(0)
  await search.getByRole("button", { name: "Expand map", exact: true }).click()
  await expect(page.getByTestId("map-navigation-controls")).toBeVisible()
  await search.getByRole("button", { name: "Compact map", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Something went wrong", exact: true })).toHaveCount(0)
  await page.screenshot({ path: "scratch/facility-map-mobile.png", fullPage: true })
})

test("a new task interrupts a slow question and late replies cannot resurrect it", async ({ page }) => {
  let release: (() => void) | undefined
  let requested = false
  await page.route("**/api/assistant/voice", async route => {
    if (route.request().method() === "GET") return route.fulfill({ json: { available: false, conversationAvailable: true, asrLanguages: [], ttsLanguages: [] } })
    requested = true
    await new Promise<void>(resolve => { release = resolve })
    await route.fulfill({ json: { reply: "STALE QUESTION REPLY" } }).catch(() => {})
  })
  const guide = await openGuide(page)
  await send(page, "Explain drinking water")
  await expect.poll(() => requested).toBe(true)
  await expect(guide.getByRole("textbox", { name: "Type instead", exact: true })).toBeEnabled()
  await send(page, "check symptoms")
  await expect(guide).toContainText("How old")
  release?.()
  await send(page, "30")
  await expect(guide).toContainText("how many days")
  await expect(guide).not.toContainText("STALE QUESTION REPLY")
  await guide.getByRole("button", { name: "Cancel task", exact: true }).click()
  await send(page, "health information")
  await expect(page).toHaveURL(/health-info/)
})

test("wake-prefixed barge-in replaces a spoken reply without waiting for playback", async ({ page }) => {
  await page.addInitScript(() => { (window as any).__holdSpeech = true })
  const guide = await openGuide(page)
  await guide.getByRole("button", { name: "Listen again", exact: true }).click()
  await expect.poll(() => page.evaluate(() => Boolean((window as any).__activeRecognition?.continuous))).toBe(true)
  await page.evaluate(() => {
    const recognition = (window as any).__activeRecognition
    recognition.onresult({ resultIndex: 0, results: [{ 0: { transcript: "RuralHealth new request health information", confidence: 1 }, isFinal: true }] })
  })
  await expect(page).toHaveURL(/health-info/)
})

test("page options invoke registered navigation and refuse stale selections", async ({ page }) => {
  const guide = await openGuide(page)
  await send(page, "page options")
  await expect(guide.getByTestId("page-voice-options").getByRole("button")).toHaveCount(5)
  await send(page, "more options")
  await expect(guide.getByTestId("page-voice-options")).toBeVisible()
  await send(page, "select Symptoms")
  await expect(page).toHaveURL(/symptom-checker/)
  await send(page, "page options")
  await expect(guide.getByTestId("page-voice-options")).toBeVisible()
  await send(page, "cancel task")
  await expect(guide.getByTestId("page-voice-options")).toHaveCount(0)
  await expect(guide).toContainText("Task cancelled")
})

test("changed or disabled control targets cannot execute an old numbered option", async ({ page }) => {
  const guide = await openGuide(page)
  await send(page, "page options")
  const control = page.locator('nav [data-voice-control]').filter({ hasText: "Symptoms" }).first()
  await control.evaluate(element => element.setAttribute("disabled", ""))
  await send(page, "select 3")
  await expect(page).toHaveURL("/")
  await expect(guide).toContainText("page or options changed")
})

test("a newly opened modal revokes old page selections", async ({ page }) => {
  const guide = await openGuide(page)
  await send(page, "page options")
  await page.evaluate(() => { const modal = document.createElement("div"); modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.textContent = "Fixture modal"; document.body.append(modal) })
  await send(page, "select 3")
  await expect(page).toHaveURL("/")
  await expect(guide).toContainText("page or options changed")
})

test("owned synthesis failure leaves controls usable without automatic paid-model switching", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { getVoices: () => [], cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {} } }))
  let synthesisRequests = 0
  await page.route("**/api/assistant/voice", route => {
    if (route.request().method() === "GET") return route.fulfill({ json: { available: true, asrLanguages: [], ttsLanguages: ["en"] } })
    synthesisRequests++; return route.fulfill({ status: 503, json: { error: "Unavailable" } })
  })
  const guide = await openGuide(page)
  await guide.getByRole("button", { name: "Listen again", exact: true }).click()
  await expect.poll(() => synthesisRequests).toBeGreaterThan(0)
  await send(page, "increase font size")
  await expect(page.locator("html")).toHaveCSS("font-size", "18px")
  await send(page, "page options")
  await expect(guide.getByTestId("page-voice-options")).toBeVisible()
})

test("registered form fields update React state and secure fields stay outside chat", async ({ page }) => {
  await page.goto("/login")
  await page.getByTestId("assistant-open").click()
  const guide = page.getByRole("dialog", { name: "RuralHealth", exact: true })
  await send(page, "select Email Address")
  await expect(guide).toContainText("Enter a value")
  await send(page, "voice-test@example.test")
  await expect(page.locator("#login-email")).toHaveValue("voice-test@example.test")
  await expect(guide).not.toContainText("voice-test@example.test")
  await send(page, "cancel task")
  await send(page, "select Password")
  await expect(guide).toContainText("secure device input")
  await expect(page.locator("#login-password")).toHaveValue("")
})

test("accessibility remains available on the emergency page", async ({ page }) => {
  await page.goto("/emergency")
  await page.getByTestId("assistant-open").click()
  await send(page, "increase font size")
  await expect(page.locator("html")).toHaveCSS("font-size", "18px")
  await send(page, "accessibility options")
  await expect(page.getByTestId("accessibility-font-size")).toHaveText("18px")
  await send(page, "new request decrease font size")
  await expect(page.locator("html")).toHaveCSS("font-size", "16px")
  await send(page, "close assistant")
  await expect(page.getByTestId("assistant-open")).toBeVisible()
})
