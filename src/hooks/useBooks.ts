import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { BookWithSeries } from '@/lib/types'

export const booksKey = ['books'] as const

/** The whole library in one query, with series names joined. Sorting happens client-side. */
export function useBooks() {
  return useQuery({
    queryKey: booksKey,
    queryFn: async (): Promise<BookWithSeries[]> => {
      const { data, error } = await supabase.from('books').select('*, series(name)')
      if (error) throw error
      return data as BookWithSeries[]
    },
  })
}

/** One book, read from the cached library (no extra request, works offline). */
export function useBook(id: number) {
  const query = useBooks()
  return { ...query, book: query.data?.find((b) => b.id === id) }
}

/** A series' books (from the cached library), ordered by series number; unnumbered ones last. */
export function useSeriesBooks(seriesId: number) {
  const query = useBooks()
  const books = (query.data ?? [])
    .filter((b) => b.series_id === seriesId)
    .sort(
      (a, b) =>
        (a.series_number ?? Infinity) - (b.series_number ?? Infinity) || a.title.localeCompare(b.title),
    )
  return { ...query, books, name: books[0]?.series?.name }
}
