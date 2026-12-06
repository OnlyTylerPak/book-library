import { Link, useParams } from 'react-router-dom'
import { AppHeader } from '@/components/AppHeader'
import { BackButton } from '@/components/BackButton'
import { SplitView } from '@/components/SplitView'
import { BookRow } from '@/components/BookRow'
import { useSeriesBooks } from '@/hooks/useBooks'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { formatSeriesNumber } from '@/lib/format'

/** /series/:id, or /series/none for books that aren't in a series (the "[None]" folder). */
export default function SeriesPage() {
  const param = useParams().id
  const none = param === 'none'
  const id = none ? null : Number(param)
  const { books, name, isPending, error, numberIn } = useSeriesBooks(id)
  useScrollMemory(`series-${param}`, books.length > 0)

  const owned = books.filter((b) => b.owned).length

  return (
    <SplitView>
      <AppHeader left={<BackButton />} title={none ? 'No series' : 'Series'} />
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
            <h2 className="text-xl font-bold leading-tight text-primary">{name}</h2>
            <p className="text-sm text-muted-foreground">
              {owned} of {books.length} owned
            </p>
          </div>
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
        </>
      )}
    </SplitView>
  )
}
