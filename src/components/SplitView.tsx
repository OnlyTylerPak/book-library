import type { CSSProperties, ReactNode } from 'react'
import { BookOpen } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { AppHeader } from '@/components/AppHeader'
import { useBookLink } from '@/hooks/useDesktop'
import BookDetail from '@/pages/BookDetail'

/**
 * Desktop layout for a list screen: the list on the left (scrolling with the window, as on a
 * phone) and the book chosen with ?book= on the right, in its own scrolling pane.
 * On a phone it renders just the list.
 */
interface SplitViewProps {
  children: ReactNode
  /** Shelf view: the list column takes most of the window. */
  wide?: boolean
}

export function SplitView({ children, wide }: SplitViewProps) {
  const { desktop, selected } = useBookLink()
  const [, setParams] = useSearchParams()
  if (!desktop) return children

  const close = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('book')
        return next
      },
      { replace: true },
    )

  return (
    <div
      className="flex"
      // The letter strip and + button are positioned from these, so they follow the wider column.
      style={wide ? ({ '--list-w': 'min(66vw, 1200px)', '--list-right': 'var(--list-w)' } as CSSProperties) : undefined}
    >
      <div className="w-[var(--list-w)] shrink-0 border-r">{children}</div>
      {/* Keyed by book, so each book opens scrolled to the top. */}
      <aside key={selected ?? 'none'} className="sticky top-0 flex h-dvh min-w-0 flex-1 flex-col overflow-y-auto">
        {selected ? (
          <BookDetail id={selected} onClose={close} />
        ) : (
          <>
            <AppHeader title="" banner={false} />
            <div className="grid flex-1 place-items-center pb-24 text-muted-foreground">
              <div className="flex flex-col items-center gap-2">
                <BookOpen className="size-10 opacity-50" />
                <p>Select a book to see its details.</p>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
