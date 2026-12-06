import { Check, Eye } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Owned (check) and read (eye) markers, dimmed when false. Read-only; the detail page has the toggles. */
export function StatusIcons({ owned, read, className }: { owned: boolean; read: boolean; className?: string }) {
  return (
    <span className={cn('flex shrink-0 items-center gap-1.5', className)}>
      <Check
        aria-label={owned ? 'Owned' : 'Not owned'}
        className={cn('size-4', owned ? 'text-primary' : 'opacity-25')}
        strokeWidth={3}
      />
      <Eye
        aria-label={read ? 'Read' : 'Unread'}
        className={cn('size-4', read ? 'text-primary' : 'opacity-25')}
        strokeWidth={2.5}
      />
    </span>
  )
}
