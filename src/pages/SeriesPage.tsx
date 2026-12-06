import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CircleCheck, Pencil } from 'lucide-react'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BackButton } from '@/components/BackButton'
import { SplitView } from '@/components/SplitView'
import { BookRow } from '@/components/BookRow'
import { Bookshelf } from '@/components/Bookshelf'
import { useLibraryView } from '@/hooks/useLibraryView'
import { SeriesEditDialog } from '@/components/SeriesEditDialog'
import { useSeriesBooks, useSeriesList } from '@/hooks/useBooks'
import { useCanWrite } from '@/hooks/useOnline'
import { formatMissing, seriesProgress } from '@/lib/seriesProgress'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { formatSeriesNumber } from '@/lib/format'

/** /series/:id, or /series/none for books that aren't in a series (the "[None]" folder). */
export default function SeriesPage() {
  const param = useParams().id
  const none = param === 'none'
  const id = none ? null : Number(param)
  const { books, name, isPending, error, numberIn } = useSeriesBooks(id)
  useScrollMemory(`series-${param}`, books.length > 0)

  const { data: allSeries } = useSeriesList()
  const series = id === null ? undefined : allSeries?.find((s) => s.id === id)
  const canWrite = useCanWrite()
  const [editing, setEditing] = useState(false)
  const shelf = useLibraryView()[0].layout === 'shelf'

  const owned = books.filter((b) => b.owned).length
  const progress = id !== null && series?.total_books ? seriesProgress(books, id, series.total_books) : null

  return (
    <SplitView wide={shelf}>
      <AppHeader
        left={<BackButton />}
        title={none ? 'No series' : 'Series'}
        right={
          series && canWrite && (
            <HeaderButton label="Edit series" onClick={() => setEditing(true)}>
              <Pencil className="size-5" />
            </HeaderButton>
          )
        }
      />
      {editing && series && <SeriesEditDialog series={series} onClose={() => setEditing(false)} />}
      {isPending && <p className="p-4 text-muted-foreground">Loading…</p>}
      {error && !books.length && <p className="p-4 text-destructive">Could not load books: {error.message}</p>}
      {!isPending && !(error && !books.length) && books.length === 0 && (
        <p className="p-4 text-muted-foreground">
          No books in this series.{' '}
          <Link to="/" className="font-medium text-primary">
            Back to library
          </Link>
        </p>
      )}

      {books.length > 0 && (
        <>
          <div className="border-b px-4 py-3">
            <h2 className="text-xl font-bold leading-tight text-primary">{series?.name ?? name}</h2>
            {progress ? (
              <div className="mt-1.5 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-sm">
                  {progress.complete ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 font-semibold text-primary">
                      <CircleCheck className="size-4" />
                      Complete
                    </span>
                  ) : null}
                  <span className="text-muted-foreground">
                    {progress.owned} of {progress.total} owned
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Series progress"
                  aria-valuemin={0}
                  aria-valuemax={progress.total ?? 0}
                  aria-valuenow={progress.owned}
                  className="h-1.5 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width]"
                    style={{ width: `${Math.min(100, (progress.owned / (progress.total ?? 1)) * 100)}%` }}
                  />
                </div>
                {progress.missing.length > 0 && (
                  <p className="text-sm text-muted-foreground">Missing: {formatMissing(progress.missing)}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {owned} of {books.length} owned
                {series && canWrite && (
                  <>
                    {' · '}
                    <button type="button" onClick={() => setEditing(true)} className="font-medium text-primary">
                      Set total books
                    </button>
                  </>
                )}
              </p>
            )}
          </div>
          {shelf && <Bookshelf books={books} />}
          {!shelf && (
            <ul className="divide-y pb-[calc(2rem+env(safe-area-inset-bottom))]">
              {books.map((book) => (
                <li key={book.id}>
                  <BookRow
                    book={book}
                    className={none ? undefined : 'pl-1'}
                    prefix={
                      none ? undefined : (
                        <span className="w-7 shrink-0 text-right text-base font-bold text-primary tabular-nums">
                          {formatSeriesNumber(numberIn(book))}
                        </span>
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </SplitView>
  )
}
