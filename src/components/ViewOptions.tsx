import type { ReactNode } from 'react'
import { DEFAULT_VIEW, isFiltered, type LibraryView } from '@/lib/library'
import { BOOK_FORMATS } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Option<T> {
  value: T
  label: string
}

function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <Chip key={o.value} active={value === o.value} onClick={() => onChange(o.value)}>
            {o.label}
          </Chip>
        ))}
      </div>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1 text-sm transition-colors',
        active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

/** Sort and filter panel that drops down under the header. */
export function ViewOptions({ view, onChange }: { view: LibraryView; onChange: (patch: Partial<LibraryView>) => void }) {
  return (
    <div className="flex flex-col gap-3 border-b bg-background px-3 py-3 shadow-sm">
      <ChipGroup
        label="View"
        value={view.layout}
        onChange={(layout) => onChange({ layout })}
        options={[
          { value: 'list', label: 'List' },
          { value: 'shelf', label: 'Shelf' },
        ]}
      />
      <ChipGroup
        label="Group by"
        value={view.group}
        onChange={(group) => onChange({ group })}
        options={[
          { value: 'none', label: 'None' },
          { value: 'series', label: 'Series' },
        ]}
      />
      {/* Series folders are always A–Z by series name, so book sorting only applies ungrouped. */}
      {view.group === 'none' && (
        <ChipGroup
          label="Sort by"
          value={view.sort}
          onChange={(sort) => onChange({ sort })}
          options={[
            { value: 'title', label: 'Title' },
            { value: 'author', label: 'Author' },
            { value: 'year', label: 'Year' },
            { value: 'added', label: 'Recently added' },
          ]}
        />
      )}
      <ChipGroup
        label="Show"
        value={view.owned}
        onChange={(owned) => onChange({ owned })}
        options={[
          { value: 'all', label: 'All' },
          { value: 'owned', label: 'Owned' },
          { value: 'wishlist', label: 'Wishlist' },
        ]}
      />
      <ChipGroup
        label="Read"
        value={view.read}
        onChange={(read) => onChange({ read })}
        options={[
          { value: 'all', label: 'All' },
          { value: 'read', label: 'Read' },
          { value: 'unread', label: 'Unread' },
        ]}
      />
      <ChipGroup
        label="Format"
        value={view.format}
        onChange={(format) => onChange({ format })}
        options={[{ value: '', label: 'All' }, ...BOOK_FORMATS.map((f) => ({ value: f, label: f }))]}
      />
      {isFiltered(view) && (
        <button
          type="button"
          onClick={() => onChange({ owned: DEFAULT_VIEW.owned, read: DEFAULT_VIEW.read, format: DEFAULT_VIEW.format })}
          className="self-start text-sm font-medium text-primary"
        >
          Clear filters
        </button>
      )}
    </div>
  )
}
