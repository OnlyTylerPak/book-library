import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { FolderRow } from '@/components/SeriesFolders'
import type { SeriesSection } from '@/lib/library'
import type { SeriesProgress } from '@/lib/seriesProgress'

/** Which folder the desktop series browser shows: every book, books in no series, or one series. */
export type Folder = 'all' | 'none' | number

interface SeriesSidebarProps {
  sections: SeriesSection[]
  allCount: number
  noneCount: number
  selected: Folder
  onSelect: (folder: Folder) => void
  progressFor: (id: number) => SeriesProgress | null
  /** Header height: the sidebar sticks just below it and fills the rest of the window. */
  top: number
}

/** CLZ-style folder sidebar for desktop "group by series": a series search, then the folders. */
export function SeriesSidebar({ sections, allCount, noneCount, selected, onSelect, progressFor, top }: SeriesSidebarProps) {
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const groups = sections.flatMap((s) => s.groups).filter((g) => !query || g.name.toLowerCase().includes(query))

  return (
    <nav
      aria-label="Series"
      style={{ top, height: `calc(100dvh - ${top}px)` }}
      className="sticky w-72 shrink-0 overflow-y-auto border-r bg-background"
    >
      <div className="sticky top-0 z-10 border-b bg-background p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search series"
            placeholder="Search series…"
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 w-full rounded-md border bg-background pl-8 pr-8 text-sm outline-none focus:ring-2 focus:ring-ring/50 [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              aria-label="Clear series search"
              onClick={() => setQ('')}
              className="absolute right-1 top-1/2 grid size-7 -translate-y-1/2 place-items-center text-muted-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>
      <ul className="divide-y">
        {!query && (
          <>
            <li>
              <FolderRow className="pr-3" as="button" label="[All Books]" count={allCount} active={selected === 'all'} onClick={() => onSelect('all')} />
            </li>
            {noneCount > 0 && (
              <li>
                <FolderRow className="pr-3" as="button" label="[None]" count={noneCount} active={selected === 'none'} onClick={() => onSelect('none')} />
              </li>
            )}
          </>
        )}
        {groups.map((g) => (
          <li key={g.id}>
            <FolderRow
              className="pr-3"
              as="button"
              label={g.name}
              count={g.count}
              progress={progressFor(g.id)}
              active={selected === g.id}
              onClick={() => onSelect(g.id)}
            />
          </li>
        ))}
        {query && groups.length === 0 && <li className="p-3 text-sm text-muted-foreground">No series match.</li>}
      </ul>
    </nav>
  )
}
