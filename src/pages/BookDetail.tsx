import { useState } from 'react'
import { Barcode, MoreHorizontal, Pencil, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BackButton } from '@/components/BackButton'
import { BookActions } from '@/components/BookActions'
import { CoverImage } from '@/components/CoverImage'
import { Menu } from '@/components/Menu'
import { useBook, useDeleteBook, useUpdateBook } from '@/hooks/useBooks'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { useCanWrite } from '@/hooks/useOnline'
import { formatMoney, formatSeriesNumber } from '@/lib/format'
import { coverUrl } from '@/lib/supabase'
import { cn } from '@/lib/utils'

interface BookDetailProps {
  /** Set when shown in the desktop pane beside the list; otherwise the id comes from the URL. */
  id?: number
  /** Desktop pane: clears the selection (close button, and after a delete). */
  onClose?: () => void
}

export default function BookDetail({ id: paneId, onClose }: BookDetailProps) {
  const params = useParams()
  const pane = paneId !== undefined
  const id = paneId ?? Number(params.id)
  const navigate = useNavigate()
  const { book, isPending, error } = useBook(id)
  const canWrite = useCanWrite()
  const update = useUpdateBook()
  const remove = useDeleteBook()
  const [deleted, setDeleted] = useState(false)
  useScrollMemory(`book-${id}`, !pane && !!book)

  const header = pane ? (
    <AppHeader
      title=""
      banner={false}
      right={
        <HeaderButton label="Close" onClick={() => onClose?.()}>
          <X className="size-5" />
        </HeaderButton>
      }
    />
  ) : (
    <AppHeader left={<BackButton />} title="" />
  )

  if (isPending || deleted) return header
  if (!book) {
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
  const subseriesNumber = formatSeriesNumber(book.subseries_number)
  const publisherLine = [book.publisher, book.year && `(${book.year})`].filter(Boolean).join(' ')
  const value = formatMoney(book.value)
  const bg = coverUrl(book.cover_path)
  const writeError = update.error ?? remove.error

  const confirmDelete = () => {
    if (!window.confirm(`Delete "${book.title}"? This can't be undone.`)) return
    remove.mutate(book, {
      onSuccess: () => {
        setDeleted(true)
        if (onClose) onClose()
        else navigate('/', { replace: true })
      },
    })
  }

  return (
    <>
      {header}
      <div className={cn('relative isolate overflow-hidden', pane && 'flex-1')}>
        {/* Faint blurred copy of the cover behind the page, like CLZ. An <img> with the same
            crossOrigin as CoverImage, not a CSS background: a CSS url() makes a no-CORS request
            whose "opaque" response could be cached and then break the cover everywhere. */}
        {bg && (
          <img
            src={bg}
            alt=""
            aria-hidden
            crossOrigin={bg.includes('.supabase.co/') ? 'anonymous' : undefined}
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] w-full scale-125 object-cover opacity-15 blur-2xl [mask-image:linear-gradient(to_bottom,black_30%,transparent_85%)] dark:opacity-25"
          />
        )}

        <article
          className={cn(
            'flex flex-col gap-4 px-4 pt-4',
            pane
              ? 'mx-auto max-w-2xl pb-8'
              : canWrite
                ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]'
                : 'pb-[calc(2rem+env(safe-area-inset-bottom))]',
          )}
        >
          <div>
            {book.series_id && book.series && (
              <Link to={pane ? `/series/${book.series_id}?book=${book.id}` : `/series/${book.series_id}`} className="text-sm font-bold hover:underline">
                {book.series.name}
                {seriesNumber && ` #${seriesNumber}`}
              </Link>
            )}
            {book.subseries_id && book.subseries && (
              <Link
                to={pane ? `/series/${book.subseries_id}?book=${book.id}` : `/series/${book.subseries_id}`}
                className="block text-sm text-muted-foreground hover:underline"
              >
                {book.subseries.name}
                {subseriesNumber && ` #${subseriesNumber}`}
              </Link>
            )}
            <h2 className="text-2xl font-bold leading-tight text-primary">{book.title}</h2>
            {book.author && <p className="mt-0.5 text-base">{book.author}</p>}
          </div>

          <div className="flex gap-4">
            <div className={cn('w-2/5 shrink-0', pane && 'max-w-56')}>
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

          <BookActions
            owned={book.owned}
            read={book.read}
            rating={book.rating}
            onChange={canWrite ? (patch) => update.mutate({ id: book.id, patch }) : undefined}
          />
          {writeError && (
            <p role="alert" className="-mt-2 text-sm text-destructive">
              {writeError.message}
            </p>
          )}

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

      {canWrite && (
        <div
          className={
            pane
              ? 'sticky bottom-0 z-20 border-t bg-background/95 backdrop-blur'
              : 'fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[600px] border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur'
          }
        >
          <div className={cn('flex items-center gap-2 px-4 py-2', pane && 'mx-auto max-w-2xl')}>
            <Link
              to={`/book/${book.id}/edit`}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md bg-primary text-base font-medium text-primary-foreground active:scale-[0.98]"
            >
              <Pencil className="size-4" />
              Edit
            </Link>
            <Menu
              label="More actions"
              above
              icon={<MoreHorizontal className="size-5" />}
              triggerClassName="grid size-10 place-items-center rounded-md border hover:bg-muted"
              items={[{ label: remove.isPending ? 'Deleting…' : 'Delete book', destructive: true, onSelect: confirmDelete }]}
            />
          </div>
        </div>
      )}
    </>
  )
}
