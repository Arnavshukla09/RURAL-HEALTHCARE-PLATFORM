import { beforeEach, describe, expect, it, vi } from "vitest"
import { createClient } from "@supabase/supabase-js"
import { NextRequest } from "next/server"
import { POST } from "@/app/api/health-data/route"
import { getPatientProfile, requireUser } from "@/lib/auth/guard"

vi.mock("@/lib/auth/guard", () => ({
  getPatientProfile: vi.fn(),
  requireUser: vi.fn(),
  authErrorResponse: (error: { status?: number }) => Response.json({ error: "Request failed" }, { status: error.status ?? 500 }),
}))
vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn(async () => ({ success: true })), rateLimitResponse: vi.fn(),
}))

const patientId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
const user = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: "2026-12-08T00:00:00Z" }
const profile = { id: patientId, user_id: user.id, role: "patient" as const, first_name: "Test", last_name: "Patient", email: "test@example.test" }
const request = (body: unknown) => new NextRequest("https://example.test/api/health-data", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
})
const fetcher = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.clearAllMocks()
  const supabase = createClient("https://health-data.example.test", "fixture-key", {
    auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetcher },
  })
  vi.mocked(requireUser).mockResolvedValue({ user, supabase })
  vi.mocked(getPatientProfile).mockResolvedValue(profile)
  fetcher.mockImplementation(async (_input, init) => Response.json(JSON.parse(String(init?.body))))
})

describe("health measurement ownership", () => {
  it("binds new measurements to the authenticated profile, ignoring client ownership", async () => {
    const response = await POST(request({ data_type: "heart_rate", value: 72, patient_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([{ data_type: "heart_rate", value: 72, patient_id: patientId }])
    expect(getPatientProfile).toHaveBeenCalledWith(user.id)
    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, init] = fetcher.mock.calls[0]
    expect(new URL(String(url)).pathname).toBe("/rest/v1/health_data")
    expect(init?.method).toBe("POST")
  })

  it("does not write when the authenticated account has no patient profile", async () => {
    vi.mocked(getPatientProfile).mockResolvedValue(null)
    const response = await POST(request({ data_type: "heart_rate", value: 72 }))
    expect(response.status).toBe(404)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("rejects anonymous requests before resolving a profile or writing", async () => {
    vi.mocked(requireUser).mockRejectedValue({ status: 401 })
    const response = await POST(request({ data_type: "heart_rate", value: 72 }))
    expect(response.status).toBe(401)
    expect(getPatientProfile).not.toHaveBeenCalled()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("rejects invalid measurements without writing", async () => {
    const response = await POST(request({ data_type: "heart_rate", value: "72" }))
    expect(response.status).toBe(400)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("does not report success when the database rejects a write", async () => {
    fetcher.mockResolvedValue(Response.json({ code: "23514", message: "Fixture constraint failure" }, { status: 400 }))
    const response = await POST(request({ data_type: "heart_rate", value: 72 }))
    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ error: "Health data service unavailable" })
  })
})
