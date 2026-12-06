import type { Book } from '@/lib/types'

export interface SeriesProgress {
  /** Books owned toward the total (each number counts once; a #2.5 novella doesn't count). */
  owned: number
  total: number | null
  /** Numbers 1…total with no owned book. Empty when books aren't numbered. */
  missing: number[]
  complete: boolean
}

/**
 * Progress through a series with a known total. A book counts if it's owned and in the series
 * as its main series or sub-series. With numbered books, complete means owning #1 to #total;
 * with unnumbered ones, owning at least `total` books.
 */
export function seriesProgress(books: Book[], seriesId: number, total: number | null | undefined): SeriesProgress {
  const numberOf = (b: Book) => (b.series_id === seriesId ? b.series_number : b.subseries_number)
  const owned = books.filter((b) => b.owned && (b.series_id === seriesId || b.subseries_id === seriesId))
  const numbers = new Set(owned.map(numberOf).filter((n) => n !== null && n !== undefined).map(Number))
  if (!total) return { owned: owned.length, total: null, missing: [], complete: false }

  if (numbers.size === 0) return { owned: owned.length, total, missing: [], complete: owned.length >= total }
  const missing = Array.from({ length: total }, (_, i) => i + 1).filter((n) => !numbers.has(n))
  return { owned: total - missing.length, total, missing, complete: missing.length === 0 }
}

/** "#4, #6, #7", or "#3–#10" style runs for long gaps. */
export function formatMissing(missing: number[]): string {
  const runs: string[] = []
  for (let i = 0; i < missing.length; ) {
    let j = i
    while (j + 1 < missing.length && missing[j + 1] === missing[j] + 1) j++
    runs.push(j - i >= 2 ? `#${missing[i]}–#${missing[j]}` : missing.slice(i, j + 1).map((n) => `#${n}`).join(', '))
    i = j + 1
  }
  return runs.join(', ')
}
