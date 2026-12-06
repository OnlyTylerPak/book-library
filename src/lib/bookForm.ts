import { assertWritten } from '@/hooks/useBooks'
import { deleteCoverFile, uploadCover } from './covers'
import { cleanIsbn, isbn10to13 } from './isbn'
import { supabase } from './supabase'
import { BOOK_FORMATS, type Book, type BookFormat, type BookWithSeries, type Series } from './types'

/** Form state: text inputs stay strings until save. */
export interface BookFormValues {
  title: string
  author: string
  seriesName: string
  seriesNumber: string
  subseriesName: string
  subseriesNumber: string
  publisher: string
  year: string
  isbn: string
  format: BookFormat | ''
  pages: string
  value: string
  plot: string
  genres: string[]
  owned: boolean
  read: boolean
  rating: number
}

/** What happens to the cover on save. */
export type CoverChange =
  | { kind: 'keep' }
  | { kind: 'remove' }
  | { kind: 'new'; jpeg: Blob; preview: string }
  /** A cover the browser may not download (CORS): stored as a full URL in cover_path. */
  | { kind: 'url'; url: string }

export const EMPTY_FORM: BookFormValues = {
  title: '',
  author: '',
  seriesName: '',
  seriesNumber: '',
  subseriesName: '',
  subseriesNumber: '',
  publisher: '',
  year: '',
  isbn: '',
  format: '',
  pages: '',
  value: '',
  plot: '',
  genres: [],
  owned: true,
  read: false,
  rating: 0,
}

const str = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v))

export function formFromBook(book: BookWithSeries): BookFormValues {
  return {
    title: book.title,
    author: str(book.author),
    seriesName: book.series?.name ?? '',
    seriesNumber: str(book.series_number === null ? null : Number(book.series_number)),
    subseriesName: book.subseries?.name ?? '',
    subseriesNumber: str(book.subseries_number == null ? null : Number(book.subseries_number)),
    publisher: str(book.publisher),
    year: str(book.year),
    isbn: str(book.isbn),
    format: book.format && BOOK_FORMATS.includes(book.format) ? book.format : '',
    pages: str(book.pages),
    value: book.value === null ? '' : Number(book.value).toFixed(2),
    plot: str(book.plot),
    genres: book.genres ?? [],
    owned: book.owned,
    read: book.read,
    rating: book.rating,
  }
}

/** ISBN as stored: digits only, ISBN-10 converted to ISBN-13; null when blank. */
export function normalizeIsbn(input: string): string | null {
  const clean = cleanIsbn(input)
  if (!clean) return null
  return isbn10to13(clean) ?? clean
}

export type FieldErrors = Partial<Record<keyof BookFormValues, string>>

function parseNumber(s: string, { int = false, min = -Infinity } = {}): number | null | 'bad' {
  const t = s.trim().replace(/^\$/, '').replace(/,/g, '')
  if (!t) return null
  const n = Number(t)
  if (!Number.isFinite(n) || n < min || (int && !Number.isInteger(n))) return 'bad'
  return n
}

/** A database row as the form fills it: series links and cover are set by saveBook. */
export type BookFields = Omit<Book, 'id' | 'created_at' | 'series_id' | 'cover_path' | 'subseries_id' | 'subseries_number'>

/**
 * Validate and convert to a database row. The sub-series number comes back separately: it
 * is only written when the book has (or had) a sub-series, so saving still works on a
 * database without the sub-series columns.
 */
export function toRow(v: BookFormValues): { row: BookFields; subseriesNumber: number | null } | { errors: FieldErrors } {
  const errors: FieldErrors = {}
  const year = parseNumber(v.year, { int: true, min: 0 })
  const pages = parseNumber(v.pages, { int: true, min: 1 })
  const value = parseNumber(v.value, { min: 0 })
  const seriesNumber = parseNumber(v.seriesNumber, { min: 0 })
  const subseriesNumber = parseNumber(v.subseriesNumber, { min: 0 })

  if (!v.title.trim()) errors.title = 'Title is required'
  if (year === 'bad') errors.year = 'Enter a year like 2021'
  if (pages === 'bad') errors.pages = 'Enter a whole number'
  if (value === 'bad') errors.value = 'Enter an amount like 3.41'
  if (seriesNumber === 'bad') errors.seriesNumber = 'Enter a number like 1 or 1.5'
  if (subseriesNumber === 'bad') errors.subseriesNumber = 'Enter a number like 1 or 1.5'
  if (Object.keys(errors).length) return { errors }

  const text = (s: string) => s.trim() || null
  return {
    row: {
      title: v.title.trim(),
      author: text(v.author),
      series_number: v.seriesName.trim() ? (seriesNumber as number | null) : null,
      publisher: text(v.publisher),
      year: year as number | null,
      isbn: normalizeIsbn(v.isbn),
      format: v.format || null,
      pages: pages as number | null,
      value: value as number | null,
      plot: text(v.plot),
      genres: v.genres,
      owned: v.owned,
      read: v.read,
      rating: v.rating,
    },
    subseriesNumber: v.subseriesName.trim() ? (subseriesNumber as number | null) : null,
  }
}

/** Existing series id for a name (case-insensitive), creating the series if it's new. */
async function resolveSeries(name: string, known: Series[]): Promise<number | null> {
  const trimmed = name.trim()
  if (!trimmed) return null
  const match = known.find((s) => s.name.toLowerCase() === trimmed.toLowerCase())
  if (match) return match.id

  const { data, error } = await supabase.from('series').insert({ name: trimmed }).select('id').single()
  if (!error) return data.id
  if (error.code === '23505') {
    // Created elsewhere since the list loaded.
    const { data: existing } = await supabase.from('series').select('id').eq('name', trimmed).single()
    if (existing) return existing.id
  }
  throw error
}

export class DuplicateIsbnError extends Error {
  constructor() {
    super('You already own this')
  }
}

/** Insert or update a book, create its series if needed, and apply the cover change. Returns the book id. */
export async function saveBook(opts: {
  row: BookFields
  seriesName: string
  subseriesName?: string
  subseriesNumber?: number | null
  knownSeries: Series[]
  cover: CoverChange
  existing?: Book
}): Promise<number> {
  const { row, seriesName, subseriesName = '', subseriesNumber = null, knownSeries, cover, existing } = opts
  const series_id = await resolveSeries(seriesName, knownSeries)
  const fullRow: Partial<Book> = { ...row, series_id }
  if (subseriesName.trim() || existing?.subseries_id) {
    fullRow.subseries_id = await resolveSeries(subseriesName, knownSeries)
    fullRow.subseries_number = fullRow.subseries_id ? subseriesNumber : null
  }

  let id: number
  if (existing) {
    const { data, error } = await supabase.from('books').update(fullRow).eq('id', existing.id).select('id')
    if (error?.code === '23505') throw new DuplicateIsbnError()
    if (error) throw error
    assertWritten(data)
    id = existing.id
  } else {
    const { data, error } = await supabase.from('books').insert(fullRow).select('id').single()
    if (error?.code === '23505') throw new DuplicateIsbnError()
    if (error) throw error
    id = data.id
  }

  const oldPath = existing?.cover_path ?? null
  if (cover.kind === 'new') {
    const path = await uploadCover(cover.jpeg, row.isbn ?? `book-${id}`)
    await setCoverPath(id, path)
    if (oldPath && oldPath !== path) await deleteCoverFile(oldPath)
  } else if (cover.kind === 'url') {
    await setCoverPath(id, cover.url)
    if (oldPath && oldPath !== cover.url) await deleteCoverFile(oldPath)
  } else if (cover.kind === 'remove' && oldPath) {
    await setCoverPath(id, null)
    await deleteCoverFile(oldPath)
  }
  return id
}

async function setCoverPath(id: number, cover_path: string | null) {
  const { error } = await supabase.from('books').update({ cover_path }).eq('id', id)
  if (error) throw error
}
