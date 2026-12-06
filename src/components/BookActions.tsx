import { Check, Eye, Heart, Star } from 'lucide-react'
import type { ComponentType, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface BookActionsProps {
  owned: boolean
  read: boolean
  rating: number
  /** Omit to show read-only (signed out). Phase 4 passes a handler that saves immediately. */
  onChange?: (patch: { owned?: boolean; read?: boolean; rating?: number }) => void
}

/** Owned / Wishlist toggle, read toggle and 0–5 star rating under the book info. */
export function BookActions({ owned, read, rating, onChange }: BookActionsProps) {
  const readOnly = !onChange
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* A book is either owned or on the wishlist; tapping switches. */}
      <Toggle
        icon={owned ? Check : Heart}
        on
        wish={!owned}
        label={owned ? 'Owned' : 'Wishlist'}
        onClick={onChange && (() => onChange({ owned: !owned }))}
      />
      <Toggle
        icon={Eye}
        on={read}
        label={read ? 'Read' : 'Unread'}
        onClick={onChange && (() => onChange({ read: !read }))}
      />
      <div role={readOnly ? 'img' : 'group'} aria-label={`Rating: ${rating} of 5`} className="ml-auto flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <StarButton
            key={n}
            filled={n <= rating}
            label={`${n} star${n > 1 ? 's' : ''}`}
            // Tapping the current rating clears it back to 0.
            onClick={onChange && (() => onChange({ rating: n === rating ? 0 : n }))}
          />
        ))}
      </div>
    </div>
  )
}

function Toggle({
  icon: Icon,
  on,
  wish,
  label,
  onClick,
}: {
  /** Wishlist styling (rose) instead of teal. */
  wish?: boolean
  icon: ComponentType<{ className?: string; strokeWidth?: number }>
  on: boolean
  label: string
  onClick?: () => void
}) {
  const content: ReactNode = (
    <>
      <Icon className="size-4" strokeWidth={on ? 3 : 2} />
      {label}
    </>
  )
  const cls = cn(
    'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium',
    wish
      ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400'
      : on
        ? 'border-primary bg-primary/10 text-primary'
        : 'text-muted-foreground',
  )
  if (!onClick) return <span className={cls}>{content}</span>
  return (
    <button type="button" aria-pressed={wish ? undefined : on} onClick={onClick} className={cn(cls, 'active:scale-95')}>
      {content}
    </button>
  )
}

function StarButton({ filled, label, onClick }: { filled: boolean; label: string; onClick?: () => void }) {
  const star = (
    <Star
      className={cn('size-6', filled ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40')}
      strokeWidth={1.5}
    />
  )
  if (!onClick) return <span className="p-0.5">{star}</span>
  return (
    <button type="button" aria-label={label} aria-pressed={filled} onClick={onClick} className="p-0.5 active:scale-90">
      {star}
    </button>
  )
}
