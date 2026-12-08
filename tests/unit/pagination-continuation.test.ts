import { beforeEach, describe, expect, it, vi } from "vitest"
import { createClient } from "@supabase/supabase-js"
import { NextRequest } from "next/server"
import { GET as getHealthData } from "@/app/api/health-data/route"
import { handleGetAppointments } from "@/lib/services/appointments.service"
import { handleGetDoctorRequests } from "@/lib/services/doctor-requests.service"
import { handleGetMedicalRecords } from "@/lib/services/medical-records.service"
import { handleGetNotifications } from "@/lib/services/notifications.service"
import { parsePaginationParams } from "@/lib/pagination"
import { getPatientProfile, requireUser, type UserRole } from "@/lib/auth/guard"

vi.mock("@/lib/auth/guard", () => ({
  getPatientProfile: vi.fn(), requireUser: vi.fn(),
  authErrorResponse: (error: unknown) => { throw error },
}))
vi.mock("@/lib/audit", () => ({ logAuditEvent: vi.fn() }))
vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn(async () => ({ success: true })), rateLimitResponse: vi.fn(),
}))

const ids = [
  "33333333-3333-4333-8333-333333333333",
  "22222222-2222-4222-8222-222222222222",
  "11111111-1111-4111-8111-111111111111",
  "44444444-4444-4444-8444-444444444444",
]
const patientId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
const userId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
const providerId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
const timestamp = "2026-12-08T12:00:00.123456+00:00"
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url")
type Row = Record<string, string | boolean>

// Exercise real Supabase query serialization against a deterministic PostgREST fixture.
function database(role: UserRole, table: string, rows: Row[]) {
  const profile = { id: patientId, user_id: userId, role, first_name: "Test", last_name: "Patient", email: "test@example.test" }
  const tables: Record<string, Row[]> = {
    patients: [profile], healthcare_providers: [{ id: providerId, user_id: userId, is_verified: true }], [table]: rows,
  }
  const fetcher: typeof fetch = async (input, init) => {
    const url = new URL(String(input))
    let result = [...(tables[url.pathname.split("/").at(-1)!] ?? [])]
    const comparison = (row: Row, expression: string) => {
      const [, field, operator, value] = expression.match(/^(\w+)\.(eq|lt|gt)\.(.+)$/) ?? []
      if (!field) throw new Error(`Unexpected fixture filter: ${expression}`)
      return operator === "eq" ? String(row[field]) === value : operator === "lt" ? String(row[field]) < value : String(row[field]) > value
    }
    for (const [field, condition] of url.searchParams) {
      if (["select", "order", "limit"].includes(field)) continue
      if (field === "or") {
        const [, first, second, third] = condition.match(/^\(([^,]+),and\(([^,]+),([^,]+)\)\)$/) ?? []
        if (!first) throw new Error(`Unexpected fixture continuation: ${condition}`)
        result = result.filter(row => comparison(row, first) || (comparison(row, second) && comparison(row, third)))
      } else if (condition.startsWith("in.(")) {
        const values = condition.slice(4, -1).split(",")
        result = result.filter(row => values.includes(String(row[field])))
      } else result = result.filter(row => comparison(row, `${field}.${condition}`))
    }
    const order = url.searchParams.get("order")?.split(",") ?? []
    result.sort((left, right) => {
      for (const item of order) {
        const [field, direction] = item.split(".")
        const compared = String(left[field]).localeCompare(String(right[field]))
        if (compared) return direction === "desc" ? -compared : compared
      }
      return 0
    })
    result = result.slice(0, Number(url.searchParams.get("limit") ?? result.length))
    const single = new Headers(init?.headers).get("Accept")?.includes("vnd.pgrst.object")
    return Response.json(single ? result[0] ?? null : result)
  }
  const supabase = createClient("https://pagination.example.test", "fixture-key", {
    auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetcher },
  })
  vi.mocked(getPatientProfile).mockResolvedValue(profile)
  vi.mocked(requireUser).mockResolvedValue({ user: { id: userId }, supabase } as Awaited<ReturnType<typeof requireUser>>)
  return supabase
}

const cases = [
  { name: "patient appointments", table: "appointments", role: "patient", handler: handleGetAppointments },
  { name: "doctor appointments", table: "appointments", role: "doctor", handler: handleGetAppointments },
  { name: "admin appointments", table: "appointments", role: "admin", handler: handleGetAppointments },
  { name: "notifications", table: "notifications", role: "patient", handler: handleGetNotifications },
  { name: "admin doctor requests", table: "doctor_requests", role: "admin", handler: handleGetDoctorRequests },
  { name: "patient medical records", table: "medical_records", role: "patient", handler: handleGetMedicalRecords },
  { name: "doctor medical records", table: "medical_records", role: "doctor", handler: handleGetMedicalRecords },
  { name: "admin medical metadata", table: "medical_records", role: "admin", handler: handleGetMedicalRecords },
] as const

beforeEach(() => { vi.clearAllMocks() })

describe("list continuation through handler interfaces", () => {
  it.each(cases)("retains equal-timestamp rows across pages of $name", async ({ table, role, handler }) => {
    const rows = ids.map((id, index) => ({ id, patient_id: patientId, provider_id: providerId, status: "pending", created_at: index < 3 ? timestamp : "2026-12-07T12:00:00.123456+00:00", content: "Private record" }))
    const supabase = database(role, table, rows)
    const read = async (cursor?: string) => {
      const params = new URLSearchParams({ limit: "2", patient_id: patientId })
      if (cursor) params.set("cursor", cursor)
      const response = await handler(supabase, { id: userId }, params)
      expect(response.status).toBe(200)
      return response.json()
    }
    const first = await read()
    const second = await read(first.nextCursor)
    expect([...first.data, ...second.data].map(row => row.id)).toEqual(ids)
    expect(second.nextCursor).toBeNull()
    if (role === "admin" && table === "medical_records") {
      expect(second.data.every((row: Row) => row.content !== "Private record")).toBe(true)
    }
  })

  it("continues health measurements by recorded time when creation time differs", async () => {
    const rows = ids.map((id, index) => ({ id, patient_id: patientId, recorded_at: index < 3 ? timestamp : "2026-12-07T12:00:00.123456+00:00", created_at: `2026-12-${String(20 + index).padStart(2, "0")}T00:00:00+00:00` }))
    database("patient", "health_data", rows)
    const first = await (await getHealthData(new NextRequest("https://example.test/api/health-data?limit=2"))).json()
    const second = await (await getHealthData(new NextRequest(`https://example.test/api/health-data?limit=2&cursor=${first.nextCursor}`))).json()
    expect([...first.data, ...second.data].map(row => row.id)).toEqual(ids)
    expect(second.nextCursor).toBeNull()
  })

  it("ignores invalid cursor filters consistently at each list interface", async () => {
    const invalid = encode({ createdAt: timestamp, id: `${ids[0]},status.eq.approved` })
    const rows = [{ id: ids[0], patient_id: patientId, provider_id: providerId, status: "pending", created_at: timestamp, recorded_at: timestamp }]
    for (const { table, role, handler } of cases) {
      const supabase = database(role, table, rows)
      const response = await handler(supabase, { id: userId }, new URLSearchParams({ cursor: invalid, patient_id: patientId }))
      expect(response.status).toBe(200)
      expect((await response.json()).data.map((row: Row) => row.id)).toEqual([ids[0]])
    }
    database("patient", "health_data", rows)
    const response = await getHealthData(new NextRequest(`https://example.test/api/health-data?cursor=${invalid}`))
    expect(response.status).toBe(200)
    expect((await response.json()).data.map((row: Row) => row.id)).toEqual([ids[0]])
  })
})

describe("cursor input contract", () => {
  it("preserves database timestamp offsets and microseconds", () => {
    const cursor = { createdAt: "2026-12-08T17:30:00.123456+05:30", id: ids[0] }
    expect(parsePaginationParams(new URLSearchParams({ cursor: encode(cursor) })).cursor).toEqual(cursor)
  })

  it.each([
    null, [], 1, "cursor", {}, { createdAt: timestamp }, { createdAt: timestamp, id: 3 },
    { createdAt: 123, id: ids[0] }, { createdAt: timestamp, id: "not-a-uuid" },
    { createdAt: timestamp, id: `${ids[0]},status.eq.approved` },
    { createdAt: `${timestamp},id.gt.0`, id: ids[0] },
    { createdAt: "2026-02-30T12:00:00Z", id: ids[0] },
    { createdAt: "2026-12-08T12:00:00+99:99", id: ids[0] },
  ])("ignores malformed decoded cursor %j", value => {
    expect(parsePaginationParams(new URLSearchParams({ cursor: encode(value) })).cursor).toBeNull()
  })
})
