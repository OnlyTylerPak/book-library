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
