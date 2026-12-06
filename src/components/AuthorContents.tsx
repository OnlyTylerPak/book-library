import { BookRow } from '@/components/BookRow'
import { Bookshelf } from '@/components/Bookshelf'
import type { BookWithSeries } from '@/lib/types'

/** An author's header and books (shelf or rows). Used by the author page and the desktop browser. */
export function AuthorContents({ name, books, shelf }: { name: string; books: BookWithSeries[]; shelf: boolean }) {
  const owned = books.filter((b) => b.owned).length
  return (
    <>
      <div className="border-b px-4 py-3">
        <h2 className="text-xl font-bold leading-tight text-primary">{name}</h2>
        <p className="text-sm text-muted-foreground">
          {books.length} {books.length === 1 ? 'book' : 'books'}
          {owned !== books.length && ` · ${owned} owned`}
        </p>
      </div>
      {books.length === 0 && <p className="p-4 text-muted-foreground">No books match.</p>}
      {shelf && books.length > 0 && <Bookshelf books={books} />}
      {!shelf && books.length > 0 && (
        <ul className="divide-y pb-[calc(2rem+env(safe-area-inset-bottom))]">
          {books.map((book) => (
            <li key={book.id}>
              <BookRow book={book} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
