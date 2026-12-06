import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { HeaderButton } from '@/components/AppHeader'
import { useAppUpdate } from '@/hooks/useAppUpdate'
import { booksKey, seriesKey } from '@/hooks/useBooks'
import { cn } from '@/lib/utils'

/**
 * One button for "get me the latest": reloads the library from the database and checks for
 * a new app version, switching to it if one is found. A dot means a new version is already
 * downloaded. Offline it just spins briefly; the saved library stays on screen.
 */
export function RefreshButton() {
  const qc = useQueryClient()
  const update = useAppUpdate()
  const [busy, setBusy] = useState(false)

  const refresh = async () => {
    if (busy) return
    if (update.ready) return update.apply()
    setBusy(true)
    const online = navigator.onLine
    const [found] = await Promise.all([
      update.check(),
      // Offline, a refetch would wait for signal; skip it.
      online && qc.refetchQueries({ queryKey: booksKey }),
      online && qc.refetchQueries({ queryKey: seriesKey }),
      new Promise((r) => setTimeout(r, 600)), // long enough to see it spin
    ])
    if (found) return update.apply()
    setBusy(false)
  }

  return (
    <HeaderButton label={update.ready ? 'Refresh to the new version' : 'Refresh'} onClick={refresh}>
      <RefreshCw className={cn('size-5', busy && 'animate-spin')} />
      {update.ready && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-amber-400" aria-hidden />}
    </HeaderButton>
  )
}
