/**
 * lib/pagination.ts
 *
 * Cursor-based pagination utilities for scalable list endpoints.
 * Prevents unbounded queries (H8) while maintaining deterministic ordering.
 */

import { z } from "zod"

const CursorSchema = z.object({
  createdAt: z.string().datetime({ offset: true }).refine(value => Number.isFinite(Date.parse(value))),
  id: z.string().uuid(),
})

export interface CursorPayload {
  createdAt: string
  id: string
}

export interface PaginationParams {
  limit: number
  cursor: CursorPayload | null
}

export interface PaginatedResponse<T> {
  data: T[]
  nextCursor: string | null
  totalLoaded?: number
}

/**
 * Parses limit and cursor from URL search parameters.
 */
export function parsePaginationParams(
  searchParams: URLSearchParams,
  defaultLimit = 20,
  maxLimit = 100
): PaginationParams {
  const rawLimit = parseInt(searchParams.get("limit") || `${defaultLimit}`, 10)
  const limit = Math.min(Math.max(isNaN(rawLimit) ? defaultLimit : rawLimit, 1), maxLimit)

  const cursorStr = searchParams.get("cursor")
  let cursor: CursorPayload | null = null

  if (cursorStr) {
    try {
      const decoded = Buffer.from(cursorStr, "base64url").toString("utf-8")
      const parsed = CursorSchema.safeParse(JSON.parse(decoded))
      if (parsed.success) cursor = parsed.data
    } catch {
      // Invalid cursor string is safely ignored
      cursor = null
    }
  }

  return { limit, cursor }
}

/**
 * Encodes a row's created_at and id into a base64url cursor.
 */
export function encodeCursor(item: { created_at: string; id: string }, timestamp = item.created_at): string {
  // Keep the existing payload key for lists ordered by a different timestamp.
  const payload = JSON.stringify({ createdAt: timestamp, id: item.id })
  return Buffer.from(payload, "utf-8").toString("base64url")
}

export function paginationContinuation(cursor: CursorPayload, timestamp: "created_at" | "recorded_at" = "created_at"): string {
  return `${timestamp}.lt.${cursor.createdAt},and(${timestamp}.eq.${cursor.createdAt},id.lt.${cursor.id})`
}

/**
 * Processes Supabase query results (fetched with limit + 1)
 * into a PaginatedResponse.
 */
export function paginateResults<T extends { created_at: string; id: string }>(
  items: T[],
  limit: number,
  timestamp: (item: T) => string = item => item.created_at
): PaginatedResponse<T> {
  const hasMore = items.length > limit
  const data = hasMore ? items.slice(0, limit) : items
  const lastItem = data[data.length - 1]
  const nextCursor = hasMore && lastItem ? encodeCursor(lastItem, timestamp(lastItem)) : null

  return {
    data,
    nextCursor,
    totalLoaded: data.length,
  }
}
