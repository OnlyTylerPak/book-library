import { Link, useParams } from 'react-router-dom'
import { AppHeader } from '@/components/AppHeader'
import { AuthorContents } from '@/components/AuthorContents'
import { BackButton } from '@/components/BackButton'
import { SplitView } from '@/components/SplitView'
import { useBooks } from '@/hooks/useBooks'
import { useLibraryView } from '@/hooks/useLibraryView'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { booksByAuthor } from '@/lib/library'
import { NO_AUTHOR } from '@/lib/routes'

/** /author/:name: one author's books, series first. The phone's "group by author" folder page. */
export default function AuthorPage() {
  const param = useParams().name ?? ''
  const author = param === NO_AUTHOR ? null : param
  const { data, isPending, error } = useBooks()
  const { books, name } = booksByAuthor(data ?? [], author)
  useScrollMemory(`author-${param}`, books.length > 0)
  const shelf = useLibraryView()[0].layout === 'shelf'

  return (
    <SplitView wide={shelf}>
      <AppHeader left={<BackButton />} title="Author" />
      {isPending && <p className="p-4 text-muted-foreground">Loading…</p>}
      {error && !data && <p className="p-4 text-destructive">Could not load books: {error.message}</p>}
      {data && books.length === 0 && (
        <p className="p-4 text-muted-foreground">
          No books by this author.{' '}
          <Link to="/" className="font-medium text-primary">
            Back to library
          </Link>
        </p>
      )}
      {books.length > 0 && <AuthorContents name={name} books={books} shelf={shelf} />}
    </SplitView>
  )
}
