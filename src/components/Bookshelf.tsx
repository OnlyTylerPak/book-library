import { Link } from 'react-router-dom'
import { CoverImage } from '@/components/CoverImage'
import { useBookLink } from '@/hooks/useDesktop'
import { useLibraryView } from '@/hooks/useLibraryView'
import type { BookWithSeries } from '@/lib/types'
import { cn } from '@/lib/utils'

interface BookshelfProps {
  books: BookWithSeries[]
  /** Element ids for books that start an A–Z section, so the letter strip can jump to them. */
  anchors?: Map<number, string>
  className?: string
}

/**
 * Covers standing on wooden shelves, in the order given (wood: `.bookshelf` in index.css).
 * Wishlist books are left off unless the wishlist is being viewed.
 * Fills at least the screen, so empty shelves continue below.
 */
export function Bookshelf({ books, anchors, className }: BookshelfProps) {
  const { linkTo, selected } = useBookLink()
  const showWishlist = useLibraryView()[0].owned === 'wishlist'
  const shown = showWishlist ? books : books.filter((b) => b.owned)
  return (
    <ul
      className={cn(
        'bookshelf grid min-h-[calc(100dvh-6rem)] grid-cols-[repeat(auto-fill,minmax(calc(var(--cover-w)+1.25rem),1fr))] pb-[var(--row-h)]',
        className,
      )}
    >
      {shown.map((book) => {
        const link = linkTo(book.id)
        return (
          <li key={book.id} id={anchors?.get(book.id)} className="flex items-end justify-center pb-[var(--plank)]">
            <Link
              to={link.to}
              replace={link.replace}
              aria-label={book.title}
              title={book.title}
              aria-current={selected === book.id ? 'true' : undefined}
              className="group block w-[var(--cover-w)] outline-none"
            >
              <CoverImage
                title={book.title}
                coverPath={book.cover_path}
                titlePlaceholder
                className={cn(
                  'w-full rounded-[2px] shadow-[3px_-2px_8px_rgb(0_0_0/0.6)] transition-transform group-hover:-translate-y-1 group-active:-translate-y-1',
                  'group-aria-[current]:ring-3 group-aria-[current]:ring-primary group-focus-visible:ring-3 group-focus-visible:ring-primary',
                )}
              />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
