import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Folder } from 'lucide-react'
import type { SeriesSection } from '@/lib/library'
import { cn } from '@/lib/utils'

interface SeriesFoldersProps {
  sections: SeriesSection[]
  /** Books passing the current search/filters, and how many of those have no series. */
  allCount: number
  noneCount: number
  /** Sticky divider offset (the header height). */
  top: number
  onShowAll: () => void
}

/** CLZ-style "group by series" list: [All Books], [None], then series folders in A–Z sections. */
export function SeriesFolders({ sections, allCount, noneCount, top, onShowAll }: SeriesFoldersProps) {
  return (
    <>
      <ul className="divide-y border-b">
        <li>
          <FolderRow as="button" onClick={onShowAll} label="[All Books]" count={allCount} />
        </li>
        {noneCount > 0 && (
          <li>
            <FolderRow to="/series/none" label="[None]" count={noneCount} />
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
              <li key={g.id}>
                <FolderRow to={`/series/${g.id}`} label={g.name} count={g.count} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function FolderRow({
  label,
  count,
  to,
  as,
  onClick,
}: {
  label: string
  count: number
  to?: string
  as?: 'button'
  onClick?: () => void
}) {
  const body: ReactNode = (
    <>
      <Folder className="size-5 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate text-base">{label}</span>
      <span className="min-w-8 shrink-0 rounded-full bg-muted-foreground/80 px-2 py-0.5 text-center text-sm font-semibold text-background tabular-nums">
        {count}
      </span>
    </>
  )
  const cls = cn('flex w-full items-center gap-3 py-3 pl-3 pr-9 text-left hover:bg-muted/50 active:bg-muted')
  if (as === 'button') {
    return (
      <button type="button" onClick={onClick} className={cls}>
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
