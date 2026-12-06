const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** "$3.41", or null when there is no value. */
export function formatMoney(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null
  return money.format(Number(value))
}

/** Series number without trailing zeros: 1 -> "1", 1.5 -> "1.5". */
export function formatSeriesNumber(n: number | string | null | undefined): string | null {
  if (n === null || n === undefined || n === '') return null
  return String(Number(n))
}

/**
 * "Book 2 in the Percy Jackson and the Olympians Series", or "Part of the … Series" without a number.
 * Null when the book isn't in a series. Doesn't double "Series" when the name already ends with it.
 */
export function formatSeriesLine(
  name: string | null | undefined,
  number: number | string | null | undefined,
): string | null {
  if (!name) return null
  const series = /\bseries$/i.test(name.trim()) ? name.trim() : `${name.trim()} Series`
  const n = formatSeriesNumber(number)
  return n ? `Book ${n} in the ${series}` : `Part of the ${series}`
}

/** "Book 1 of The Senior Year Adventures", or "Part of …" without a number; null without a sub-series. */
export function formatSubseriesLine(
  name: string | null | undefined,
  number: number | string | null | undefined,
): string | null {
  if (!name) return null
  const n = formatSeriesNumber(number)
  return n ? `Book ${n} of ${name.trim()}` : `Part of ${name.trim()}`
}
