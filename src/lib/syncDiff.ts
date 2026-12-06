import type { BookWithSeries } from '@/lib/types'

/**
 * What syncing would change on this device: books new or different in the cloud copy
 * (adds/edits) and books on this device that the cloud no longer has (removals).
 * Rows are compared whole; both copies come from the same query, so fields line up.
 */
export function diffLibrary(local: BookWithSeries[], cloud: BookWithSeries[]) {
  const localRows = new Map(local.map((b) => [b.id, JSON.stringify(b)]))
  const cloudIds = new Set(cloud.map((b) => b.id))
  return {
    changes: cloud.filter((b) => localRows.get(b.id) !== JSON.stringify(b)).length,
    removals: local.filter((b) => !cloudIds.has(b.id)).length,
  }
}
