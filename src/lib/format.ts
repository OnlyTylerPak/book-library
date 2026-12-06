const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** "$3.41", or null when there is no value. */
export function formatMoney(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null
  return money.format(Number(value))
}
