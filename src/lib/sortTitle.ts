/** Sort key for a title: lowercased, with a leading "The", "A" or "An" dropped. */
export function sortTitle(title: string): string {
  return title
    .trim()
    .replace(/^(the|a|an)\s+/i, '')
    .toLowerCase()
}

/** Section letter for the library list: A–Z, or "#" for anything else. */
export function sortLetter(title: string): string {
  const first = sortTitle(title).charAt(0).toUpperCase()
  return first >= 'A' && first <= 'Z' ? first : '#'
}
