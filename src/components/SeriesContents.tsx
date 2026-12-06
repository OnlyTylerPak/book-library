import { useState } from 'react'
import { CircleCheck, Pencil } from 'lucide-react'
import { BookRow } from '@/components/BookRow'
import { Bookshelf } from '@/components/Bookshelf'
import { SeriesEditDialog } from '@/components/SeriesEditDialog'
import { useBooks, useSeriesList } from '@/hooks/useBooks'
import { useCanWrite } from '@/hooks/useOnline'
import { formatSeriesNumber } from '@/lib/format'
import { formatMissing, seriesProgress } from '@/lib/seriesProgress'
import type { BookWithSeries } from '@/lib/types'

interface SeriesContentsProps {
  /** null: the "[None]" folder (books in no series). */
  seriesId: number | null
  /** The books to show, in series order (see booksInSeries). */
  books: BookWithSeries[]
  numberIn: (book: BookWithSeries) => number | null
  name: string | undefined
  shelf: boolean
}

/**
 * A series' header (name, progress toward its total, missing numbers, edit) and its books as
 * a shelf or numbered rows. Used by the series page and the desktop series browser.
 * Progress counts the whole library, whatever filters narrowed `books`.
 */
export function SeriesContents({ seriesId, books, numberIn, name, shelf }: SeriesContentsProps) {
  const { data: library = [] } = useBooks()
  const { data: allSeries } = useSeriesList()
  const series = seriesId === null ? undefined : allSeries?.find((s) => s.id === seriesId)
  const canWrite = useCanWrite()
  const [editing, setEditing] = useState(false)
  const none = seriesId === null

  const owned = books.filter((b) => b.owned).length
  const progress = seriesId !== null && series?.total_books ? seriesProgress(library, seriesId, series.total_books) : null

  return (
    <>
      {editing && series && <SeriesEditDialog series={series} onClose={() => setEditing(false)} />}
      <div className="border-b px-4 py-3">
        <div className="flex items-start gap-2">
          <h2 className="flex-1 text-xl font-bold leading-tight text-primary">{series?.name ?? name}</h2>
          {series && canWrite && (
            <button
              type="button"
              aria-label="Edit series"
              onClick={() => setEditing(true)}
              className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <Pencil className="size-4" />
            </button>
          )}
        </div>
        {progress ? (
          <div className="mt-1.5 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-sm">
              {progress.complete && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 font-semibold text-primary">
                  <CircleCheck className="size-4" />
                  Complete
                </span>
              )}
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
              className="h-1.5 max-w-md overflow-hidden rounded-full bg-muted"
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

      {books.length === 0 && <p className="p-4 text-muted-foreground">No books match.</p>}
      {shelf && books.length > 0 && <Bookshelf books={books} />}
      {!shelf && books.length > 0 && (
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
  )
}
