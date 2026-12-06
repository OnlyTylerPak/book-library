import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { FolderRow } from '@/components/FolderList'
import type { FolderGroup, FolderSection } from '@/lib/library'
import type { SeriesProgress } from '@/lib/seriesProgress'

/** The open folder: "all", "none" (no series / no author), or a FolderGroup key like "s:12". */
export type Folder = string

interface FolderSidebarProps {
  /** "series" or "authors", for the search box. */
  noun: string
  sections: FolderSection[]
  allCount: number
  noneCount: number
  selected: Folder
  onSelect: (folder: Folder) => void
  progressFor: (group: FolderGroup) => SeriesProgress | null
  /** Header height: the sidebar sticks just below it and fills the rest of the window. */
  top: number
}

/** CLZ-style folder sidebar for desktop grouping: a folder search, then the folders. */
export function FolderSidebar({ noun, sections, allCount, noneCount, selected, onSelect, progressFor, top }: FolderSidebarProps) {
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()
  const groups = sections.flatMap((s) => s.groups).filter((g) => !query || g.name.toLowerCase().includes(query))

  return (
    <nav
      aria-label="Folders"
      style={{ top, height: `calc(100dvh - ${top}px)` }}
      className="sticky w-72 shrink-0 overflow-y-auto border-r bg-background"
    >
      <div className="sticky top-0 z-10 border-b bg-background p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label={`Search ${noun}`}
            placeholder={`Search ${noun}…`}
            autoComplete="off"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-9 w-full rounded-md border bg-background pl-8 pr-8 text-sm outline-none focus:ring-2 focus:ring-ring/50 [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              aria-label="Clear folder search"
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
          <li key={g.key}>
            <FolderRow
              className="pr-3"
              as="button"
              label={g.name}
              count={g.count}
              progress={progressFor(g)}
              active={selected === g.key}
              onClick={() => onSelect(g.key)}
            />
          </li>
        ))}
        {query && groups.length === 0 && <li className="p-3 text-sm text-muted-foreground">No {noun} match.</li>}
      </ul>
    </nav>
  )
}
