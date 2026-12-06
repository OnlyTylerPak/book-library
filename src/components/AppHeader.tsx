import type { ReactNode, Ref } from 'react'
import { OfflineBanner } from '@/components/OfflineBanner'

interface AppHeaderProps {
  ref?: Ref<HTMLElement>
  left?: ReactNode
  title: ReactNode
  right?: ReactNode
  /** Extra rows that stick with the header (search field, count line, filters). */
  children?: ReactNode
  /** The offline banner; off for the desktop detail pane, since the list column already shows it. */
  banner?: boolean
}

/** Teal header bar, sticky at the top; respects the iPhone notch via safe-area padding. */
export function AppHeader({ ref, left, title, right, children, banner = true }: AppHeaderProps) {
  return (
    <header ref={ref} className="sticky top-0 z-20">
      <div className="bg-header text-header-foreground pt-[env(safe-area-inset-top)]">
        <div className="flex h-12 items-center gap-1 px-3">
          {left}
          <h1 className="flex-1 truncate text-lg font-semibold">{title}</h1>
          {right}
        </div>
      </div>
      {banner && <OfflineBanner />}
      {children}
    </header>
  )
}

export function HeaderButton({
  label,
  onClick,
  active,
  children,
}: {
  label: string
  onClick: () => void
  active?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className="relative grid size-10 place-items-center rounded-full hover:bg-white/10 active:bg-white/20"
    >
      {children}
    </button>
  )
}
