import { EMPTY_FORM, type BookFormValues, type CoverChange } from './bookForm'
import { resizeToJpeg } from './image'

/** Fields a lookup can fill. */
export type LookupFields = Partial<
  Pick<BookFormValues, 'title' | 'author' | 'seriesName' | 'publisher' | 'year' | 'pages' | 'plot' | 'genres'>
>

export interface LookupResult {
  fields: LookupFields
  /** Cover image URLs to try, best first. */
  coverUrls: string[]
  /** Which sources answered, e.g. ["Google Books", "Open Library"]. */
  sources: string[]
}

const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY as string | undefined
const TIMEOUT = 10_000

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) })
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`)
  return res.json() as Promise<T>
}

const yearOf = (s: string | undefined) => s?.match(/\d{4}/)?.[0] ?? ''
const stripHtml = (s: string) =>
  new DOMParser().parseFromString(s.replace(/<br\s*\/?>|<\/p>/gi, '\n'), 'text/html').body.textContent?.trim() ?? ''
const unique = (list: string[]) => [...new Map(list.map((s) => [s.toLowerCase(), s])).values()]

// ---------- Google Books ----------

interface GoogleVolume {
  volumeInfo: {
    title?: string
    authors?: string[]
    publisher?: string
    publishedDate?: string
    pageCount?: number
    description?: string
    categories?: string[]
    imageLinks?: { thumbnail?: string; smallThumbnail?: string }
  }
}

async function fromGoogle(isbn: string): Promise<LookupResult | null> {
  const key = GOOGLE_KEY ? `&key=${encodeURIComponent(GOOGLE_KEY)}` : ''
  const data = await getJson<{ items?: GoogleVolume[] }>(
    `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}${key}`,
  )
  const v = data.items?.[0]?.volumeInfo
  if (!v) return null
  const thumb = v.imageLinks?.thumbnail ?? v.imageLinks?.smallThumbnail
  return {
    sources: ['Google Books'],
    fields: {
      title: v.title ?? '',
      author: v.authors?.join(', ') ?? '',
      publisher: v.publisher ?? '',
      year: yearOf(v.publishedDate),
      pages: v.pageCount ? String(v.pageCount) : '',
      plot: v.description ? stripHtml(v.description) : '',
      // "Juvenile Fiction / Fantasy & Magic" -> ["Juvenile Fiction", "Fantasy & Magic"]
      genres: unique((v.categories ?? []).flatMap((c) => c.split(' / ').map((s) => s.trim()))),
    },
    coverUrls: thumb ? [thumb.replace(/^http:/, 'https:').replace('&edge=curl', '')] : [],
  }
}

// ---------- Open Library ----------

interface OpenLibraryBook {
  title?: string
  authors?: { name: string }[]
  publishers?: { name: string }[]
  publish_date?: string
  number_of_pages?: number
  subjects?: { name: string }[]
  cover?: { large?: string; medium?: string }
}

async function fromOpenLibrary(isbn: string): Promise<LookupResult | null> {
  const data = await getJson<Record<string, OpenLibraryBook>>(
    `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
  )
  const b = data[`ISBN:${isbn}`]
  if (!b) return null
  const subjects = (b.subjects ?? []).map((s) => s.name)
  // Open Library tags series as "Series:Serwa-Boateng".
  const series = subjects.find((s) => /^series:/i.test(s))?.replace(/^series:/i, '').replace(/[-_]+/g, ' ').trim()
  const genres = subjects.filter((s) => !s.includes(':') && !/^fiction$/i.test(s)).slice(0, 5)
  return {
    sources: ['Open Library'],
    fields: {
      title: b.title ?? '',
      author: b.authors?.map((a) => a.name).join(', ') ?? '',
      seriesName: series ?? '',
      publisher: b.publishers?.[0]?.name ?? '',
      year: yearOf(b.publish_date),
      pages: b.number_of_pages ? String(b.number_of_pages) : '',
      genres: unique(genres),
    },
    coverUrls: b.cover?.large ? [b.cover.large] : [],
  }
}

/** Open Library keeps descriptions on the "work", one hop from the edition. Used only when Google had no plot. */
async function openLibraryPlot(isbn: string): Promise<string> {
  const edition = await getJson<{ works?: { key: string }[]; description?: string | { value: string } }>(
    `https://openlibrary.org/isbn/${isbn}.json`,
  )
  const text = (d: unknown) => (typeof d === 'string' ? d : (d as { value?: string } | undefined)?.value ?? '')
  if (edition.description) return text(edition.description)
  const workKey = edition.works?.[0]?.key
  if (!workKey) return ''
  const work = await getJson<{ description?: string | { value: string } }>(`https://openlibrary.org${workKey}.json`)
  return text(work.description)
}

/**
 * Look up an ISBN-13 in Google Books and Open Library (in parallel). Google's values win;
 * Open Library fills whatever Google left empty. Returns null when neither knows the book.
 */
export async function lookupIsbn(isbn: string): Promise<LookupResult | null> {
  const [google, openLibrary] = await Promise.allSettled([fromGoogle(isbn), fromOpenLibrary(isbn)])
  if (google.status === 'rejected') console.warn('Google Books lookup failed:', google.reason)
  if (openLibrary.status === 'rejected') console.warn('Open Library lookup failed:', openLibrary.reason)
  const results = [google, openLibrary].flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []))
  if (!results.length) return null

  const fields: LookupFields = {}
  for (const r of results) {
    for (const [k, v] of Object.entries(r.fields) as [keyof LookupFields, string & string[]][]) {
      const empty = Array.isArray(fields[k]) ? !(fields[k] as string[]).length : !fields[k]
      if (empty && v?.length) fields[k] = v
    }
  }
  if (!fields.plot) fields.plot = await openLibraryPlot(isbn).catch(() => '')

  return {
    fields,
    sources: results.flatMap((r) => r.sources),
    coverUrls: unique([
      // Open Library's large cover by ISBN first; default=false makes it 404 when there's none.
      `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`,
      ...results.flatMap((r) => r.coverUrls),
    ]),
  }
}

// ---------- Covers ----------

/** Download an image and resize it for upload. Throws on network/CORS errors, 404s and placeholder-sized images. */
export async function downloadCover(url: string): Promise<Blob> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) })
  if (!res.ok) throw new Error(`${res.status}`)
  const blob = await res.blob()
  if (!blob.type.startsWith('image/')) throw new Error('Not an image')
  return resizeToJpeg(blob, { minHeight: 100 })
}

/** Whether the browser can display the image (true even when CORS blocks downloading it). */
function imageLoads(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img.naturalHeight >= 100)
    img.onerror = () => resolve(false)
    img.src = url
  })
}

/**
 * First cover that can be downloaded (saved to Storage on Save). If a site blocks downloads
 * (CORS) but the image exists, fall back to linking it by URL, as the spec allows.
 */
export async function findCover(urls: string[]): Promise<CoverChange | null> {
  let linkOnly: string | null = null
  for (const url of urls) {
    try {
      const jpeg = await downloadCover(url)
      return { kind: 'new', jpeg, preview: URL.createObjectURL(jpeg) }
    } catch {
      if (!linkOnly && (await imageLoads(url))) linkOnly = url
    }
  }
  return linkOnly ? { kind: 'url', url: linkOnly } : null
}

/** A looked-up book ready to save: full form values plus the best cover found. */
export interface PreparedBook {
  values: BookFormValues
  cover: CoverChange
  sources: string[]
}

/** Look up an ISBN-13 and build a new book from it (cover included). Null when nothing matches. */
export async function prepareBook(isbn: string): Promise<PreparedBook | null> {
  const result = await lookupIsbn(isbn)
  if (!result) return null
  const cover = (await findCover(result.coverUrls)) ?? { kind: 'keep' as const }
  return { values: { ...EMPTY_FORM, ...result.fields, isbn }, cover, sources: result.sources }
}
