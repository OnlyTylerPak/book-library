import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CoverImage } from '@/components/CoverImage'
import { useBookLink } from '@/hooks/useDesktop'
import { StatusIcons } from '@/components/StatusIcons'
import { formatMoney, formatSeriesLine, formatSubseriesLine } from '@/lib/format'
import type { BookWithSeries } from '@/lib/types'
import { cn } from '@/lib/utils'

interface BookRowProps {
  book: BookWithSeries
  /** Shown before the cover, e.g. the series number on the series page. */
  prefix?: ReactNode
  className?: string
}

/** CLZ-style row: cover, title + year, author, "Book N in the … Series", "Format | $value" with owned/read icons. Opens the detail screen (on desktop, beside the list). */
export function BookRow({ book, prefix, className }: BookRowProps) {
  const meta = [book.format, formatMoney(book.value)].filter(Boolean).join(' | ')
  const seriesLine = formatSeriesLine(book.series?.name, book.series_number)
  const subseriesLine = formatSubseriesLine(book.subseries?.name, book.subseries_number)
  const { linkTo, selected } = useBookLink()
  const link = linkTo(book.id)

  return (
    <Link
      to={link.to}
      replace={link.replace}
      aria-current={selected === book.id ? 'true' : undefined}
      className={cn(
        'flex items-center gap-3 px-3 py-1.5 hover:bg-muted/50 active:bg-muted aria-[current]:bg-primary/15',
        className,
      )}
    >
      {prefix}
      <CoverImage title={book.title} coverPath={book.cover_path} className="h-[72px] w-12 shrink-0" />
      <div className="flex min-h-[72px] min-w-0 flex-1 flex-col justify-center gap-0.5">
        <div className="flex items-baseline gap-2">
          <span className="truncate font-semibold">{book.title}</span>
          {book.year && <span className="ml-auto shrink-0 text-sm text-muted-foreground">{book.year}</span>}
        </div>
        <div className="truncate text-sm text-muted-foreground">{book.author}</div>
        {seriesLine && <div className="line-clamp-2 text-xs text-primary">{seriesLine}</div>}
        {subseriesLine && <div className="line-clamp-2 text-xs text-primary/75">{subseriesLine}</div>}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="flex-1 truncate">{meta}</span>
          <StatusIcons owned={book.owned} read={book.read} />
        </div>
      </div>
    </Link>
  )
}
