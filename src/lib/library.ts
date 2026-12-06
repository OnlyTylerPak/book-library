import { cleanIsbn, isbn10to13 } from './isbn'
import { sortLetter, sortTitle } from './sortTitle'
import type { BookFormat, BookWithSeries } from './types'

export type SortKey = 'title' | 'author' | 'year' | 'added'
export type OwnedFilter = 'all' | 'owned' | 'wishlist'
export type ReadFilter = 'all' | 'read' | 'unread'
export type GroupBy = 'none' | 'series' | 'author'
export type Layout = 'list' | 'shelf'

export interface LibraryView {
  q: string
  sort: SortKey
  owned: OwnedFilter
  read: ReadFilter
  format: BookFormat | ''
  group: GroupBy
  /** Rows, or covers on a bookshelf. */
  layout: Layout
}

export const DEFAULT_VIEW: LibraryView = {
  q: '',
  sort: 'title',
  owned: 'all',
  read: 'all',
  format: '',
  group: 'none',
  layout: 'list',
}

export interface Section {
  /** Stable key, also the A–Z index letter for title/author sorts. */
  key: string
  /** Divider text; empty for the single unlabeled "recently added" section. */
  label: string
  books: BookWithSeries[]
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/** Case-insensitive match on title, author, series and sub-series names and ISBN (dashes/spaces ignored, ISBN-10 accepted). */
export function matchesSearch(book: BookWithSeries, q: string): boolean {
  const query = q.trim().toLowerCase()
  if (!query) return true

  const text = [book.title, book.author, book.series?.name, book.subseries?.name].filter(Boolean).join('\n').toLowerCase()
  if (text.includes(query)) return true

  if (!book.isbn) return false
  const isbnQuery = cleanIsbn(query)
  if (!/^[\dX]+$/.test(isbnQuery)) return false
  const isbn = book.isbn.toUpperCase()
  return isbn.includes(isbnQuery) || isbn === isbn10to13(isbnQuery)
}

export function applyFilters(books: BookWithSeries[], view: LibraryView): BookWithSeries[] {
  return books.filter(
    (b) =>
      (view.owned === 'all' || b.owned === (view.owned === 'owned')) &&
      (view.read === 'all' || b.read === (view.read === 'read')) &&
      (!view.format || b.format === view.format) &&
      matchesSearch(b, view.q),
  )
}

export function isFiltered(view: LibraryView): boolean {
  return view.owned !== 'all' || view.read !== 'all' || view.format !== ''
}

/** Surname particles that belong with the last name: "Ursula K. Le Guin" files under L. */
const PARTICLES = new Set(['le', 'la', 'de', 'du', 'di', 'da', 'del', 'van', 'von', 'der', 'den', 'st.', 'mac'])

/** "Rick Riordan" -> "riordan rick"; "Riordan, Rick" is kept as written. */
function authorKey(author: string | null): string {
  const a = (author ?? '').trim()
  if (!a || a.includes(',')) return a.toLowerCase()
  const parts = a.split(/\s+/)
  let start = parts.length - 1
  while (start > 1 && PARTICLES.has(parts[start - 1].toLowerCase())) start--
  return [...parts.slice(start), ...parts.slice(0, start)].join(' ').toLowerCase()
}

function letterOf(key: string): string {
  const c = key.charAt(0).toUpperCase()
  return c >= 'A' && c <= 'Z' ? c : '#'
}

const byTitle = (a: BookWithSeries, b: BookWithSeries) =>
  collator.compare(sortTitle(a.title), sortTitle(b.title)) || (a.year ?? 0) - (b.year ?? 0)

/** Sort and group books into sections for the chosen sort. "#" and "No year" go last. */
export function buildSections(books: BookWithSeries[], sort: SortKey): Section[] {
  if (sort === 'added') {
    const sorted = [...books].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
    return sorted.length ? [{ key: 'all', label: '', books: sorted }] : []
  }

  let sorted: BookWithSeries[]
  let keyOf: (b: BookWithSeries) => string

  if (sort === 'author') {
    sorted = [...books].sort((a, b) => {
      const ka = authorKey(a.author)
      const kb = authorKey(b.author)
      if (!ka !== !kb) return ka ? -1 : 1 // books with no author last
      return collator.compare(ka, kb) || byTitle(a, b)
    })
    keyOf = (b) => (b.author ? letterOf(authorKey(b.author)) : '#')
  } else if (sort === 'year') {
    sorted = [...books].sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity) || byTitle(a, b))
    keyOf = (b) => (b.year ? String(b.year) : 'No year')
  } else {
    sorted = [...books].sort(byTitle)
    keyOf = (b) => sortLetter(b.title)
  }

  const sections: Section[] = []
  for (const book of sorted) {
    const key = keyOf(book)
    const last = sections.at(-1)
    if (last?.key === key) last.books.push(book)
    else sections.push({ key, label: key, books: [book] })
  }

  // "#" sorts first by character code; move it to the end like CLZ.
  const hash = sections.findIndex((s) => s.key === '#')
  if (hash >= 0) sections.push(...sections.splice(hash, 1))
  return sections
}

/**
 * One folder row when grouping by series or author. `key` identifies it in the URL:
 * "s:12" for a series, "a:Rick Riordan" for an author.
 */
export interface FolderGroup {
  key: string
  name: string
  /** Books in this folder that pass the current search and filters. */
  count: number
  /** Set for series folders. */
  seriesId?: number
}

export interface FolderSection {
  /** A–Z letter. */
  key: string
  groups: FolderGroup[]
}

function toSections(groups: FolderGroup[], letter: (g: FolderGroup) => string): FolderSection[] {
  const sections: FolderSection[] = []
  for (const g of groups) {
    const key = letter(g)
    const last = sections.at(-1)
    if (last?.key === key) last.groups.push(g)
    else sections.push({ key, groups: [g] })
  }
  const hash = sections.findIndex((s) => s.key === '#')
  if (hash >= 0) sections.push(...sections.splice(hash, 1))
  return sections
}

/**
 * Series folders for the already-filtered books, in A–Z sections by series name (ignoring a
 * leading The/A/An). A series appears only if at least one of its books passed the filters,
 * so searching "riordan" lists the Riordan series, and Wishlist counts only wishlist books.
 */
export function buildSeriesSections(filtered: BookWithSeries[]): FolderSection[] {
  const byId = new Map<number, FolderGroup>()
  const add = (id: number | null, series: { name: string } | null | undefined) => {
    if (id === null || id === undefined || !series) return
    const g = byId.get(id)
    if (g) g.count++
    else byId.set(id, { key: `s:${id}`, seriesId: id, name: series.name, count: 1 })
  }
  // A book with a sub-series is in both folders, like it is on both series pages.
  for (const b of filtered) {
    add(b.series_id, b.series)
    add(b.subseries_id, b.subseries)
  }
  const groups = [...byId.values()].sort((a, b) => collator.compare(sortTitle(a.name), sortTitle(b.name)))
  return toSections(groups, (g) => sortLetter(g.name))
}

/** Author folders for the already-filtered books, A–Z by last name (like the Author sort). */
export function buildAuthorSections(filtered: BookWithSeries[]): FolderSection[] {
  const byName = new Map<string, FolderGroup>()
  for (const b of filtered) {
    const name = b.author?.trim()
    if (!name) continue
    const g = byName.get(name)
    if (g) g.count++
    else byName.set(name, { key: `a:${name}`, name, count: 1 })
  }
  const groups = [...byName.values()].sort((a, b) => collator.compare(authorKey(a.name), authorKey(b.name)))
  return toSections(groups, (g) => letterOf(authorKey(g.name)))
}

/**
 * An author's books from `books`: series books first (by series name, then number), then the
 * rest by title. `author` null means books with no author.
 */
export function booksByAuthor(books: BookWithSeries[], author: string | null) {
  const list = books
    .filter((b) => (author === null ? !b.author?.trim() : b.author?.trim() === author))
    .sort((a, b) => {
      const sa = a.series?.name
      const sb = b.series?.name
      if (!sa !== !sb) return sa ? -1 : 1
      if (sa && sb && sa !== sb) return collator.compare(sortTitle(sa), sortTitle(sb))
      return (a.series_number ?? Infinity) - (b.series_number ?? Infinity) || byTitle(a, b)
    })
  return { books: list, name: author ?? 'Books with no author' }
}

const titleOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/**
 * A series' books from `books`, ordered by their number in it; unnumbered ones last. A book is
 * in a series as its main series or as its sub-series; `numberIn` gives its number in this one.
 * `seriesId` null means books in no series (the "[None]" folder), ordered by title.
 */
export function booksInSeries(books: BookWithSeries[], seriesId: number | null) {
  const numberIn = (b: BookWithSeries) => (b.series_id === seriesId ? b.series_number : b.subseries_number)
  const list = books
    .filter((b) => b.series_id === seriesId || (seriesId !== null && b.subseries_id === seriesId))
    .sort((a, b) =>
      seriesId === null
        ? titleOrder.compare(sortTitle(a.title), sortTitle(b.title))
        : (numberIn(a) ?? Infinity) - (numberIn(b) ?? Infinity) || a.title.localeCompare(b.title),
    )
  const first = list[0]
  const name =
    seriesId === null ? 'Books not in a series' : first?.series_id === seriesId ? first.series?.name : first?.subseries?.name
  return { books: list, name, numberIn }
}
