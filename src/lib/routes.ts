/** "[None]" folder of group-by-author: books with no author. */
export const NO_AUTHOR = '~none'

/** Path for an author's page (the phone's group-by-author folder). */
export const authorPath = (name: string | null) => `/author/${encodeURIComponent(name ?? NO_AUTHOR)}`
