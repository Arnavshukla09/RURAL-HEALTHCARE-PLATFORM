/**
 * lib/services/notifications.service.ts
 *
 * Core business logic and database access for User and Broadcast Notifications.
 * Author & Engineering Provenance: Arnav Shukla (github.com/Arnavshukla09)
 * Rural Healthcare Platform — Alert & Notification Infrastructure
 */

import { NextResponse } from "next/server"
import { z } from "zod"
import { getPatientProfile } from "@/lib/auth/guard"
import { parsePaginationParams, paginateResults, paginationContinuation } from "@/lib/pagination"

export const NotificationSchema = z.object({
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  type: z.enum(["info", "warning", "success", "emergency"]).default("info"),
  recipient_type: z.enum(["all", "role", "individual"]).default("all"),
  recipient_role: z.enum(["patient", "doctor", "admin"]).optional().nullable(),
  recipient_id: z.string().uuid().optional().nullable(),
})

export const UpdateNotificationSchema = z
  .object({
    notificationId: z.string().uuid().optional(),
    notificationIds: z.array(z.string().uuid()).max(100).optional(),
    is_read: z.boolean(),
  })
  .refine((data) => !!data.notificationId || (!!data.notificationIds && data.notificationIds.length > 0), {
    message: "Either notificationId or notificationIds is required",
  })

/**
 * Handles GET /api/notifications
 */
export async function handleGetNotifications(supabase: any, user: any, searchParams: URLSearchParams) {
  const patient = await getPatientProfile(user.id)
  if (!patient) {
    return NextResponse.json({ error: "Profile not found", code: "NOT_FOUND" }, { status: 404 })
  }

  const unreadOnly = searchParams.get("unreadOnly") === "true"
  const since = searchParams.get("since")
  const { limit, cursor } = parsePaginationParams(searchParams, 20, 100)

  let query = supabase
    .from("notifications")
    .select("id, title, message, type, recipient_type, recipient_role, recipient_id, is_read, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1)

  if (unreadOnly) {
    query = query.eq("is_read", false)
  }

  if (since) {
    const d = new Date(since)
    if (!isNaN(d.getTime())) {
      query = query.gt("created_at", d.toISOString())
    }
  }

  if (cursor) {
    query = query.or(paginationContinuation(cursor))
  }

  const { data, error } = await query
  if (error) {
    return NextResponse.json({ error: "Failed to fetch notifications", code: "DB_ERROR" }, { status: 500 })
  }

  const paginated = paginateResults(data ?? [], limit)
  return NextResponse.json(paginated, {
    headers: {
      "Cache-Control": "private, no-cache, no-store, must-revalidate",
    },
  })
}

/**
 * Handles POST /api/notifications
 */
export async function handleCreateNotification(supabase: any, user: any, body: any) {
  const patient = await getPatientProfile(user.id)
  if (!patient || patient.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Only admins may create notifications", code: "FORBIDDEN" }, { status: 403 })
  }

  const parsed = NotificationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten(), code: "VALIDATION_ERROR" },
      { status: 400 }
    )
  }

  const { data, error } = await supabase
    .from("notifications")
    .insert([parsed.data])
    .select("id, title, message, type, recipient_type, recipient_role, recipient_id, is_read, created_at")
    .single()

  if (error) {
    return NextResponse.json({ error: "Failed to create notification", code: "DB_ERROR" }, { status: 500 })
  }

  return NextResponse.json({ data }, { status: 201 })
}

/**
 * Handles PATCH /api/notifications
 */
export async function handleUpdateNotification(supabase: any, user: any, body: any) {
  const patient = await getPatientProfile(user.id)
  if (!patient) {
    return NextResponse.json({ error: "Profile not found", code: "NOT_FOUND" }, { status: 404 })
  }

  const parsed = UpdateNotificationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", details: parsed.error.flatten(), code: "VALIDATION_ERROR" },
      { status: 400 }
    )
  }

  const { notificationId, notificationIds, is_read } = parsed.data
  const ids = notificationIds ?? (notificationId ? [notificationId] : [])

  let updateQuery = supabase.from("notifications").update({ is_read }).in("id", ids)

  if (patient.role !== "admin") {
    updateQuery = updateQuery.eq("recipient_type", "individual").eq("recipient_id", patient.id)
  }

  const { data, error } = await updateQuery.select("id, title, message, type, is_read, created_at")
  if (error) {
    return NextResponse.json({ error: "Failed to update notification(s)", code: "DB_ERROR" }, { status: 500 })
  }

  return NextResponse.json({ data: notificationId ? data?.[0] : data, count: data?.length ?? 0 })
}
