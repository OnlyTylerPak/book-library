import { CloudOff } from 'lucide-react'
import { useShowingSavedLibrary } from '@/hooks/useOnline'

/** Slim notice under the header when the library shown is the saved offline copy. */
export function OfflineBanner() {
  if (!useShowingSavedLibrary()) return null
  return (
    <div role="status" className="flex items-center gap-1.5 bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">
      <CloudOff className="size-3.5" />
      Offline — showing saved library
    </div>
  )
}
