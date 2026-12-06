import { Barcode } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { AppHeader } from '@/components/AppHeader'
import { BackButton } from '@/components/BackButton'
import { BookActions } from '@/components/BookActions'
import { CoverImage } from '@/components/CoverImage'
import { useBook } from '@/hooks/useBooks'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { formatMoney, formatSeriesNumber } from '@/lib/format'
import { coverUrl } from '@/lib/supabase'

export default function BookDetail() {
  const id = Number(useParams().id)
  const { book, isPending, error } = useBook(id)
  useScrollMemory(`book-${id}`, !!book)

  const header = <AppHeader left={<BackButton />} title="" />

  if (isPending) return header
  if (error || !book) {
    return (
      <>
        {header}
        <p className="p-4 text-muted-foreground">
          {error ? `Could not load books: ${error.message}` : 'Book not found.'}{' '}
          <Link to="/" className="font-medium text-primary">
            Back to library
          </Link>
        </p>
      </>
    )
  }

  const seriesNumber = formatSeriesNumber(book.series_number)
  const publisherLine = [book.publisher, book.year && `(${book.year})`].filter(Boolean).join(' ')
  const value = formatMoney(book.value)
  const bg = coverUrl(book.cover_path)

  return (
    <>
      {header}
      <div className="relative isolate overflow-hidden">
        {/* Faint blurred copy of the cover behind the page, like CLZ. */}
        {bg && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] scale-125 bg-cover bg-center opacity-15 blur-2xl [mask-image:linear-gradient(to_bottom,black_30%,transparent_85%)] dark:opacity-25"
            style={{ backgroundImage: `url("${bg}")` }}
          />
        )}

        <article className="flex flex-col gap-4 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-4">
          <div>
            {book.series_id && book.series && (
              <Link to={`/series/${book.series_id}`} className="text-sm font-bold hover:underline">
                {book.series.name}
                {seriesNumber && ` #${seriesNumber}`}
              </Link>
            )}
            <h2 className="text-2xl font-bold leading-tight text-primary">{book.title}</h2>
            {book.author && <p className="mt-0.5 text-base">{book.author}</p>}
          </div>

          <div className="flex gap-4">
            <div className="w-2/5 shrink-0">
              <CoverImage
                title={book.title}
                coverPath={book.cover_path}
                className="w-full rounded-md shadow-md"
                letterClassName="text-5xl"
              />
            </div>
            <dl className="flex min-w-0 flex-col gap-1.5 text-sm">
              {publisherLine && <dd>{publisherLine}</dd>}
              {book.isbn && (
                <dd className="flex items-center gap-1.5">
                  <Barcode className="size-4 shrink-0 text-muted-foreground" aria-label="ISBN" />
                  <span className="break-all tabular-nums">{book.isbn}</span>
                </dd>
              )}
              {book.format && <dd>{book.format}</dd>}
              {book.pages && <dd>{book.pages} pages</dd>}
              {value && (
                <dd>
                  <span className="text-muted-foreground">Value:</span> {value}
                </dd>
              )}
            </dl>
          </div>

          <BookActions owned={book.owned} read={book.read} rating={book.rating} />

          {book.plot && (
            <section>
              <h3 className="mb-1 border-b pb-1 text-sm font-bold uppercase tracking-wide text-primary">Plot</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed">{book.plot}</p>
            </section>
          )}

          {book.genres.length > 0 && (
            <section>
              <h3 className="mb-2 border-b pb-1 text-sm font-bold uppercase tracking-wide text-primary">Genres</h3>
              <ul className="flex flex-wrap gap-1.5">
                {book.genres.map((g) => (
                  <li key={g} className="rounded-full bg-muted px-2.5 py-0.5 text-sm">
                    {g}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </div>
    </>
  )
}
