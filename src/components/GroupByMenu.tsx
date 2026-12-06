import { useState } from 'react'
import { Check, ChevronDown, Folder } from 'lucide-react'
import type { GroupBy } from '@/lib/library'
import { cn } from '@/lib/utils'

const OPTIONS: { value: GroupBy; label: string }[] = [
  { value: 'none', label: 'No Folders' },
  { value: 'series', label: 'Series' },
  { value: 'author', label: 'Author' },
]

/** CLZ-style folder picker under the app name: "📁 Series ▾". */
export function GroupByMenu({ value, onChange }: { value: GroupBy; onChange: (group: GroupBy) => void }) {
  const [open, setOpen] = useState(false)
  const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0]

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Folders: ${current.label}`}
        onClick={() => setOpen(!open)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-muted px-2.5 text-sm font-semibold hover:bg-muted/70"
      >
        <Folder className="size-4 fill-current" />
        {current.label}
        <ChevronDown className="size-4" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-hidden />
          <div
            role="menu"
            className="absolute left-0 top-full z-40 mt-1 min-w-44 overflow-hidden rounded-lg border bg-popover py-1 text-popover-foreground shadow-lg"
          >
            {OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="menuitemradio"
                aria-checked={o.value === value}
                onClick={() => {
                  setOpen(false)
                  onChange(o.value)
                }}
                className={cn(
                  'flex w-full items-center gap-2 px-4 py-2.5 text-left text-base hover:bg-muted active:bg-muted',
                  o.value === value && 'font-semibold',
                )}
              >
                <span className="flex-1">{o.label}</span>
                {o.value === value && <Check className="size-4 text-primary" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
