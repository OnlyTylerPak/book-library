import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteCoverFile } from '@/lib/covers'
import { sortTitle } from '@/lib/sortTitle'
import { useSession } from './useSession'
import { supabase } from '@/lib/supabase'
import type { Book, BookWithSeries, Series } from '@/lib/types'

export const booksKey = ['books'] as const
export const seriesKey = ['series'] as const

/**
 * The whole library from the database, with series and sub-series names joined. Two links
 * to `series` mean each join names its column. If the database doesn't have sub-series yet
 * (supabase/add-subseries.sql not run), it loads without them.
 */
export async function fetchBooks(): Promise<BookWithSeries[]> {
  const full = await supabase.from('books').select('*, series!series_id(name), subseries:series!subseries_id(name)')
  if (!full.error) return full.data as BookWithSeries[]
  if (full.error.code !== 'PGRST200') throw full.error
  const { data, error } = await supabase.from('books').select('*, series!series_id(name)')
  if (error) throw error
  return (data as Book[] as BookWithSeries[]).map((b) => ({ ...b, subseries_id: null, subseries_number: null, subseries: null }))
}

export async function fetchSeries(): Promise<Series[]> {
  const { data, error } = await supabase.from('series').select('*').order('name')
  if (error) throw error
  return data
}

/**
 * The whole library in one query, with series names joined. Sorting happens client-side.
 * Runs only when signed in: the library is private, so a signed-out request would return
 * an empty list, and caching that would look like an empty library.
 */
export function useBooks() {
  const { session } = useSession()
  return useQuery({
    queryKey: booksKey,
    enabled: !!session,
    // Coming back to the app always checks for changes made on another device.
    refetchOnWindowFocus: 'always',
    queryFn: fetchBooks,
  })
}

/** One book, read from the cached library (no extra request, works offline). */
export function useBook(id: number) {
  const query = useBooks()
  return { ...query, book: query.data?.find((b) => b.id === id) }
}

/**
 * A series' books (from the cached library), ordered by their number in it; unnumbered ones
 * last. A book is in a series as its main series or as its sub-series; `numberIn` gives the
 * book's number in this one. `seriesId` null means books in no series (the "[None]" folder),
 * ordered by title.
 */
export function useSeriesBooks(seriesId: number | null) {
  const query = useBooks()
  const numberIn = (b: Book) => (b.series_id === seriesId ? b.series_number : b.subseries_number)
  const books = (query.data ?? [])
    .filter((b) => b.series_id === seriesId || (seriesId !== null && b.subseries_id === seriesId))
    .sort((a, b) =>
      seriesId === null
        ? titleCollator.compare(sortTitle(a.title), sortTitle(b.title))
        : (numberIn(a) ?? Infinity) - (numberIn(b) ?? Infinity) || a.title.localeCompare(b.title),
    )
  const first = books[0]
  const name =
    seriesId === null
      ? 'Books not in a series'
      : first?.series_id === seriesId
        ? first.series?.name
        : first?.subseries?.name
  return { ...query, books, name, numberIn }
}

const titleCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/** All series names, for the series picker on the form. */
export function useSeriesList() {
  const { session } = useSession()
  return useQuery({
    queryKey: seriesKey,
    enabled: !!session,
    refetchOnWindowFocus: 'always',
    queryFn: fetchSeries,
  })
}

/**
 * Row-level security makes a signed-out UPDATE or DELETE match zero rows instead of
 * erroring, so writes ask for the affected ids back and treat "none" as a failure.
 */
export function assertWritten(rows: unknown[] | null) {
  if (!rows?.length) throw new Error('Not saved. You may be signed out; sign in from the library menu.')
}

type BookPatch = Partial<Pick<Book, 'owned' | 'read' | 'rating'>>

/** Owned/read/rating toggles: the screen updates instantly and rolls back if the save fails. */
export function useUpdateBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, patch }: { id: number; patch: BookPatch }) => {
      const { data, error } = await supabase.from('books').update(patch).eq('id', id).select('id')
      if (error) throw error
      assertWritten(data)
    },
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: booksKey })
      const previous = qc.getQueryData<BookWithSeries[]>(booksKey)
      qc.setQueryData<BookWithSeries[]>(booksKey, (old) => old?.map((b) => (b.id === id ? { ...b, ...patch } : b)))
      return { previous }
    },
    onError: (_error, _vars, context) => qc.setQueryData(booksKey, context?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: booksKey }),
  })
}

export function useDeleteBook() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (book: Book) => {
      const { data, error } = await supabase.from('books').delete().eq('id', book.id).select('id')
      if (error) throw error
      assertWritten(data)
      await deleteCoverFile(book.cover_path)
    },
    onSuccess: (_data, book) =>
      qc.setQueryData<BookWithSeries[]>(booksKey, (old) => old?.filter((b) => b.id !== book.id)),
    onSettled: () => qc.invalidateQueries({ queryKey: booksKey }),
  })
}
