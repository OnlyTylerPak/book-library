import type { ReactNode } from 'react'

interface AppHeaderProps {
  left?: ReactNode
  title: ReactNode
  right?: ReactNode
}

/** Teal header bar, sticky at the top; respects the iPhone notch via safe-area padding. */
export function AppHeader({ left, title, right }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-header text-header-foreground pt-[env(safe-area-inset-top)]">
      <div className="flex h-12 items-center gap-2 px-3">
        {left}
        <h1 className="flex-1 truncate text-lg font-semibold">{title}</h1>
        {right}
      </div>
    </header>
  )
}
