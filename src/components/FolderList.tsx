import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, Folder } from 'lucide-react'
import type { FolderGroup, FolderSection } from '@/lib/library'
import type { SeriesProgress } from '@/lib/seriesProgress'
import { cn } from '@/lib/utils'

interface FolderListProps {
  sections: FolderSection[]
  /** Books passing the current search/filters, and how many of those are in no folder. */
  allCount: number
  noneCount: number
  /** Where [None] and each folder open (the series or author page). */
  noneHref: string
  hrefFor: (group: FolderGroup) => string
  /** Sticky divider offset (the header height). */
  top: number
  onShowAll: () => void
  /** Progress for a series with a total set (shown as 6/7, or a check when complete). */
  progressFor?: (group: FolderGroup) => SeriesProgress | null
}

/** CLZ-style folder list (phone): [All Books], [None], then series or author folders in A–Z sections. */
export function FolderList({ sections, allCount, noneCount, noneHref, hrefFor, top, onShowAll, progressFor }: FolderListProps) {
  return (
    <>
      <ul className="divide-y border-b">
        <li>
          <FolderRow as="button" onClick={onShowAll} label="[All Books]" count={allCount} />
        </li>
        {noneCount > 0 && (
          <li>
            <FolderRow to={noneHref} label="[None]" count={noneCount} />
          </li>
        )}
      </ul>
      {sections.map((section) => (
        <section key={section.key} id={`section-${section.key}`} aria-label={section.key}>
          <h2 style={{ top }} className="sticky z-10 border-b bg-muted px-3 py-0.5 text-sm font-bold text-primary">
            {section.key}
          </h2>
          <ul className="divide-y">
            {section.groups.map((g) => (
              <li key={g.key}>
                <FolderRow to={hrefFor(g)} label={g.name} count={g.count} progress={progressFor?.(g)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

export function FolderRow({
  label,
  count,
  to,
  as,
  onClick,
  progress,
  active,
  className,
}: {
  className?: string
  label: string
  count: number
  progress?: SeriesProgress | null
  /** The open folder in the desktop sidebar. */
  active?: boolean
  to?: string
  as?: 'button'
  onClick?: () => void
}) {
  const body: ReactNode = (
    <>
      <Folder className="size-5 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate text-base">{label}</span>
      {progress && (
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-0.5 text-sm tabular-nums',
            progress.complete ? 'font-semibold text-primary' : 'text-muted-foreground',
          )}
          aria-label={progress.complete ? 'Complete' : `${progress.owned} of ${progress.total} owned`}
        >
          {progress.complete && <Check className="size-4" />}
          {progress.owned}/{progress.total}
        </span>
      )}
      <span className="min-w-8 shrink-0 rounded-full bg-muted-foreground/80 px-2 py-0.5 text-center text-sm font-semibold text-background tabular-nums">
        {count}
      </span>
    </>
  )
  const cls = cn(
    'flex w-full items-center gap-3 py-3 pl-3 pr-9 text-left hover:bg-muted/50 active:bg-muted',
    active && 'bg-primary/15 hover:bg-primary/20',
    className,
  )
  if (as === 'button') {
    return (
      <button type="button" onClick={onClick} aria-current={active ? 'true' : undefined} className={cls}>
        {body}
      </button>
    )
  }
  return (
    <Link to={to!} className={cls}>
      {body}
    </Link>
  )
}
