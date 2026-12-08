import { describe, expect, it } from "vitest"
import { execFileSync } from "node:child_process"
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { sameVoiceRegistrations } from "../../scripts/data/voice_registry_compare.mjs"
import registrations from "@/lib/assistant/registered-controls.json"

describe("cross-platform voice coverage gate", () => {
  it("registers styled links once for shorthand and explicit asChild wrappers", () => {
    const fixture = mkdtempSync(path.join(tmpdir(), "voice-registry-"))
    try {
      for (const directory of ["app", "components", "lib/assistant"]) mkdirSync(path.join(fixture, directory), { recursive: true })
      const source = '<><Button asChild><Link href="/login">Login</Link></Button><Button asChild={true}><a href="/help">Help</a></Button></>'
      writeFileSync(path.join(fixture, "components/Login.tsx"), source)
      const script = path.resolve("scripts/data/register_voice_controls.mjs")
      execFileSync(process.execPath, [script, "--register"], { cwd: fixture })
      const mapped: Record<string, { tag: string }> = JSON.parse(readFileSync(path.join(fixture, "lib/assistant/registered-controls.json"), "utf8"))
      expect(Object.values(mapped).map(entry => entry.tag)).toEqual(["Link", "a"])
      expect(readFileSync(path.join(fixture, "components/Login.tsx"), "utf8")).toMatch(/<Button asChild>/)
      expect(() => execFileSync(process.execPath, [script], { cwd: fixture })).not.toThrow()
    } finally {
      rmSync(fixture, { recursive: true, force: true })
    }
  })

  it("accepts identical targets when Linux/Windows directory and property order differ", () => {
    const reversed = Object.fromEntries(Object.entries(registrations).reverse().map(([id, entry]) => [id, Object.fromEntries(Object.entries(entry).reverse())]))
    expect(JSON.stringify(reversed)).not.toBe(JSON.stringify(registrations)) // Reproduces the former comparison failure.
    expect(sameVoiceRegistrations(registrations, reversed)).toBe(true)
  })
  it("ignores source line movement while preserving stable target identity", () => {
    const moved = Object.fromEntries(Object.entries(registrations).map(([id, entry]) => [id, { ...entry, line: entry.line + 50 }]))
    expect(sameVoiceRegistrations(registrations, moved)).toBe(true)
    const missing = { ...moved }; delete missing[Object.keys(missing)[0]]
    expect(sameVoiceRegistrations(registrations, missing)).toBe(false)
  })
  it("still rejects changed security, disposition and source properties", () => {
    const id = Object.keys(registrations)[0] as keyof typeof registrations
    const entry = registrations[id]
    for (const change of [{ policy: "local" }, { secure: !entry.secure }, { file: "components/Other.tsx" }]) {
      expect(sameVoiceRegistrations(registrations, { ...registrations, [id]: { ...entry, ...change } })).toBe(false)
    }
  })
})
