import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_VIEW, type LibraryView } from '@/lib/library'
import { BOOK_FORMATS } from '@/lib/types'

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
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
    }),
    [params],
  )

  const update = useCallback(
    (patch: Partial<LibraryView>) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch) as [keyof LibraryView, string][]) {
            if (v === DEFAULT_VIEW[k]) next.delete(k)
            else next.set(k, v)
          }
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  return [view, update] as const
}
