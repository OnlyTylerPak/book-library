export type BookFormat = 'Hardcover' | 'Paperback' | 'Mass market' | 'Ebook' | 'Audiobook'

export const BOOK_FORMATS: BookFormat[] = [
  'Hardcover',
  'Paperback',
  'Mass market',
  'Ebook',
  'Audiobook',
]

export interface Series {
  id: number
  created_at: string
  name: string
  /** Books in the whole series (set by hand), for progress and "complete". Null when not set. */
  total_books?: number | null
}

export interface Book {
  id: number
  created_at: string
  title: string
  author: string | null
  series_id: number | null
  series_number: number | null
  /** Optional second, smaller series the book is also part of, with its own number. */
  subseries_id: number | null
  subseries_number: number | null
  publisher: string | null
  year: number | null
  isbn: string | null
  format: BookFormat | null
  pages: number | null
  value: number | null
  cover_path: string | null
  plot: string | null
  genres: string[]
  owned: boolean
  read: boolean
  rating: number
}

/** A book as loaded for the library: with its series and sub-series names joined. */
export interface BookWithSeries extends Book {
  series: Pick<Series, 'name'> | null
  subseries: Pick<Series, 'name'> | null
}
