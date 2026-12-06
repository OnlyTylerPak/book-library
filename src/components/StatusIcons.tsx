import { Check, Eye, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Owned (check) or wishlist (heart), and read (eye, dimmed when unread). Read-only; the detail page has the toggles. */
export function StatusIcons({ owned, read, className }: { owned: boolean; read: boolean; className?: string }) {
  return (
    <span className={cn('flex shrink-0 items-center gap-1.5', className)}>
      {owned ? (
        <Check aria-label="Owned" className="size-4 text-primary" strokeWidth={3} />
      ) : (
        <Heart aria-label="Wishlist" className="size-4 fill-rose-500/25 text-rose-500" strokeWidth={2.5} />
      )}
      <Eye
        aria-label={read ? 'Read' : 'Unread'}
        className={cn('size-4', read ? 'text-primary' : 'opacity-25')}
        strokeWidth={2.5}
      />
    </span>
  )
}
