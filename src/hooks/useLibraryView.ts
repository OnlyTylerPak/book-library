import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_VIEW, type GroupBy, type LibraryView } from '@/lib/library'
import { BOOK_FORMATS } from '@/lib/types'

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

// Group-by is a lasting preference (like CLZ's folder setting), so it's also remembered on
// this device and used whenever the URL doesn't say. Storage can be unavailable; that's fine.
const GROUP_KEY = 'library-group'
const GROUPS: readonly GroupBy[] = ['none', 'series']
function storedGroup(): GroupBy {
  try {
    return pick(localStorage.getItem(GROUP_KEY), GROUPS, DEFAULT_VIEW.group)
  } catch {
    return DEFAULT_VIEW.group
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
      group: pick(params.get('group'), GROUPS, storedGroup()),
    }),
    [params],
  )

  const update = useCallback(
    (patch: Partial<LibraryView>) => {
      if (patch.group) {
        try {
          localStorage.setItem(GROUP_KEY, patch.group)
        } catch {
          // Not remembered this time; the URL still carries it.
        }
      }
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch) as [keyof LibraryView, string][]) {
            // group is always written: its fallback is the stored preference, not the default.
            if (v === DEFAULT_VIEW[k] && k !== 'group') next.delete(k)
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
