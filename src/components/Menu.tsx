import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface MenuItem {
  label: string
  onSelect?: () => void
  destructive?: boolean
  /** Plain text row (e.g. "Signed in as …"), not clickable. */
  note?: boolean
}

interface MenuProps {
  label: string
  icon: ReactNode
  items: MenuItem[]
  triggerClassName?: string
  /** Open the panel above the trigger (for bottom bars). */
  above?: boolean
}

/** Small overflow menu: a trigger button and a panel; tapping outside closes it. */
export function Menu({ label, icon, items, triggerClassName, above }: MenuProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={triggerClassName}
      >
        {icon}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-hidden />
          <div
            role="menu"
            className={cn(
              'absolute right-0 z-40 min-w-48 overflow-hidden rounded-lg border bg-popover py-1 text-popover-foreground shadow-lg',
              above ? 'bottom-full mb-2' : 'top-full mt-1',
            )}
          >
            {items.map((item) =>
              item.note ? (
                <p key={item.label} className="truncate px-4 py-2 text-xs text-muted-foreground">
                  {item.label}
                </p>
              ) : (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false)
                    item.onSelect?.()
                  }}
                  className={cn(
                    'block w-full px-4 py-2.5 text-left text-base hover:bg-muted active:bg-muted',
                    item.destructive && 'text-destructive',
                  )}
                >
                  {item.label}
                </button>
              ),
            )}
          </div>
        </>
      )}
    </div>
  )
}
