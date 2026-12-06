/** Strip spaces and dashes and uppercase a trailing x. */
export function cleanIsbn(input: string): string {
  return input.replace(/[\s-]/g, '').toUpperCase()
}

/** Convert a 10-digit ISBN to ISBN-13 (978 prefix). Returns null if the input isn't ISBN-10 shaped. */
export function isbn10to13(isbn10: string): string | null {
  if (!/^\d{9}[\dX]$/.test(isbn10)) return null
  const core = '978' + isbn10.slice(0, 9)
  const sum = [...core].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0)
  return core + ((10 - (sum % 10)) % 10)
}
