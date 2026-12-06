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
