import { Link, useParams } from 'react-router-dom'
import { AppHeader } from '@/components/AppHeader'
import { BackButton } from '@/components/BackButton'
import { SeriesContents } from '@/components/SeriesContents'
import { SplitView } from '@/components/SplitView'
import { useSeriesBooks } from '@/hooks/useBooks'
import { useLibraryView } from '@/hooks/useLibraryView'
import { useScrollMemory } from '@/hooks/useScrollMemory'

/** /series/:id, or /series/none for books that aren't in a series (the "[None]" folder). */
export default function SeriesPage() {
  const param = useParams().id
  const none = param === 'none'
  const id = none ? null : Number(param)
  const { books, name, isPending, error, numberIn } = useSeriesBooks(id)
  useScrollMemory(`series-${param}`, books.length > 0)

  const shelf = useLibraryView()[0].layout === 'shelf'

  return (
    <SplitView wide={shelf}>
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

      {books.length > 0 && <SeriesContents seriesId={id} books={books} numberIn={numberIn} name={name} shelf={shelf} />}
    </SplitView>
  )
}
