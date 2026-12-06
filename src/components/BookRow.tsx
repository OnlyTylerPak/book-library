import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CoverImage } from '@/components/CoverImage'
import { StatusIcons } from '@/components/StatusIcons'
import { formatMoney } from '@/lib/format'
import type { Book } from '@/lib/types'
import { cn } from '@/lib/utils'

interface BookRowProps {
  book: Book
  /** Shown before the cover, e.g. the series number on the series page. */
  prefix?: ReactNode
  className?: string
}

/** CLZ-style row: cover, title + year, author, "Format | $value" with owned/read icons. Opens the detail screen. */
export function BookRow({ book, prefix, className }: BookRowProps) {
  const meta = [book.format, formatMoney(book.value)].filter(Boolean).join(' | ')

  return (
    <Link
      to={`/book/${book.id}`}
      className={cn('flex items-center gap-3 px-3 py-1.5 hover:bg-muted/50 active:bg-muted', className)}
    >
      {prefix}
      <CoverImage title={book.title} coverPath={book.cover_path} className="h-[72px] w-12 shrink-0" />
      <div className="flex h-[72px] min-w-0 flex-1 flex-col justify-center gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="truncate font-semibold">{book.title}</span>
          {book.year && <span className="ml-auto shrink-0 text-sm text-muted-foreground">{book.year}</span>}
        </div>
        <div className="truncate text-sm text-muted-foreground">{book.author}</div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="flex-1 truncate">{meta}</span>
          <StatusIcons owned={book.owned} read={book.read} />
        </div>
      </div>
    </Link>
  )
}
