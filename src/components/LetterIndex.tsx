import { useRef, type PointerEvent } from 'react'

interface LetterIndexProps {
  letters: string[]
  /** Distance from the top of the viewport, i.e. the sticky header height. */
  top: number
  onSelect: (letter: string) => void
}

/**
 * A–Z strip down the right edge. Tap a letter, or press and drag along the strip,
 * to jump between sections. Pointer capture keeps the drag going even if the finger
 * slides off; elementFromPoint finds the letter under it.
 */
export function LetterIndex({ letters, top, onSelect }: LetterIndexProps) {
  const current = useRef<string | null>(null)

  const pick = (e: PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    const letter = el?.dataset.letter
    if (letter && letter !== current.current) {
      current.current = letter
      onSelect(letter)
    }
  }

  if (letters.length < 2) return null

  return (
    <nav
      aria-label="Jump to letter"
      style={{ top }}
      className="fixed bottom-[env(safe-area-inset-bottom)] right-[max(0px,calc((100vw_-_600px)/2))] lg:right-auto lg:left-[calc(var(--list-right)-1.75rem)] z-10 flex w-7 touch-none select-none flex-col items-center justify-center"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        current.current = null
        pick(e)
      }}
      onPointerMove={(e) => {
        if (e.buttons) pick(e)
      }}
    >
      {letters.map((letter) => (
        <button
          key={letter}
          type="button"
          data-letter={letter}
          onClick={() => onSelect(letter)}
          className="w-full py-px text-center text-[11px] font-bold leading-[1.15] text-primary"
        >
          {letter}
        </button>
      ))}
    </nav>
  )
}
