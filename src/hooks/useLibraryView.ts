import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_VIEW, type GroupBy, type Layout, type LibraryView } from '@/lib/library'
import { BOOK_FORMATS } from '@/lib/types'

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

// Group-by and layout are lasting preferences (like CLZ's folder and view settings), so they're
// also remembered on this device and used whenever the URL doesn't say. Storage can be
// unavailable; that's fine.
const GROUPS: readonly GroupBy[] = ['none', 'series', 'author']
const LAYOUTS: readonly Layout[] = ['list', 'shelf']
const STORED = { group: 'library-group', layout: 'library-layout' } as const

function stored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    return pick(localStorage.getItem(key), allowed, fallback)
  } catch {
    return fallback
  }
}

/**
 * Search, sort and filters live in the URL (/#/?q=dune&sort=year), so they survive
 * opening a book and coming back, and a filtered view can be bookmarked.
 */
export function useLibraryView() {
  const [params, setParams] = useSearchParams()

  const view = useMemo<LibraryView>(
    () => ({
      q: params.get('q') ?? '',
      sort: pick(params.get('sort'), ['title', 'author', 'year', 'added'], 'title'),
      owned: pick(params.get('owned'), ['all', 'owned', 'wishlist'], 'all'),
      read: pick(params.get('read'), ['all', 'read', 'unread'], 'all'),
      format: pick(params.get('format'), ['', ...BOOK_FORMATS], ''),
      group: pick(params.get('group'), GROUPS, stored(STORED.group, GROUPS, DEFAULT_VIEW.group)),
      layout: pick(params.get('layout'), LAYOUTS, stored(STORED.layout, LAYOUTS, DEFAULT_VIEW.layout)),
    }),
    [params],
  )

  const update = useCallback(
    (patch: Partial<LibraryView>) => {
      for (const k of ['group', 'layout'] as const) {
        if (!patch[k]) continue
        try {
          localStorage.setItem(STORED[k], patch[k])
        } catch {
          // Not remembered this time; the URL still carries it.
        }
      }
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch) as [keyof LibraryView, string][]) {
            // group and layout are always written: their fallback is the stored preference, not the default.
            if (v === DEFAULT_VIEW[k] && k !== 'group' && k !== 'layout') next.delete(k)
            else next.set(k, v)
          }
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return [view, update] as const
}
