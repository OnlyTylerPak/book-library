import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { booksKey, useBooks } from '@/hooks/useBooks'
import { useCanWrite, useOnline } from '@/hooks/useOnline'
import { COVER_CACHE, OLD_COVER_CACHES } from '@/lib/coverCache'
import { deleteCoverFile, uploadCover } from '@/lib/covers'
import { downloadCover } from '@/lib/lookup'
import { coverUrl, supabase } from '@/lib/supabase'

/** Books already tried this session, so a cover that can't be copied isn't retried on every render. */
const attempted = new Set<number>()

/**
 * Background upkeep so every cover works offline (renders nothing):
 *
 * 1. Signed in and online: copy covers stored as outside links (e.g. Open Library, which
 *    serves covers through redirects that iPhone's offline cache won't keep) into the
 *    `covers` bucket and point the book at the copy.
 * 2. Online: download any bucket cover the service worker hasn't cached yet, so the whole
 *    library works in airplane mode, not just covers that happened to be scrolled past.
 */
export function CoverMaintenance() {
  const { data: books } = useBooks()
  const canWrite = useCanWrite()
  const online = useOnline()
  const qc = useQueryClient()

  useEffect(() => {
    if (!books || !canWrite) return
    const linked = books.filter((b) => b.cover_path?.startsWith('http') && !attempted.has(b.id))
    if (!linked.length) return
    linked.forEach((b) => attempted.add(b.id))

    let changed = 0
    ;(async () => {
      for (const book of linked) {
        const link = book.cover_path!
        try {
          const jpeg = await downloadCover(link)
          const path = await uploadCover(jpeg, book.isbn ?? `book-${book.id}`)
          // Only replace the link if the book still has it (it wasn't edited meanwhile).
          const { data, error } = await supabase
            .from('books')
            .update({ cover_path: path })
            .eq('id', book.id)
            .eq('cover_path', link)
            .select('id')
          if (error || !data?.length) await deleteCoverFile(path)
          else changed++
        } catch (err) {
          console.warn(`Could not copy the cover for "${book.title}" into Storage; keeping the link.`, err)
        }
      }
      if (changed) await qc.invalidateQueries({ queryKey: booksKey })
    })()
  }, [books, canWrite, qc])

  useEffect(() => {
    // Without an active service worker these downloads wouldn't be cached anywhere.
    if (!books || !online || !('caches' in window) || !navigator.serviceWorker?.controller) return
    const urls = books
      .map((b) => coverUrl(b.cover_path))
      .filter((u): u is string => !!u && u.includes('.supabase.co/'))
    let cancelled = false

    // Wait a moment so the visible covers load first.
    const timer = setTimeout(async () => {
      await Promise.all(OLD_COVER_CACHES.map((name) => caches.delete(name)))
      const cache = await caches.open(COVER_CACHE)
      for (const url of urls) {
        if (cancelled) return
        if (await cache.match(url)) continue
        // Same CORS request an <img crossOrigin> makes; the service worker stores the response.
        await fetch(url, { mode: 'cors' }).catch(() => {})
      }
    }, 2000)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [books, online])

  return null
}
