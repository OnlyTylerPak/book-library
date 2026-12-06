import { lazy, Suspense, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { HeaderButton } from '@/components/AppHeader'
import { useAppUpdate } from '@/hooks/useAppUpdate'

const SyncDialog = lazy(() => import('@/components/SyncDialog').then((m) => ({ default: m.SyncDialog })))

/** Opens the Sync screen. A dot means a new app version is already downloaded. */
export function RefreshButton() {
  const update = useAppUpdate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <HeaderButton label={update.ready ? 'Sync (new version ready)' : 'Sync'} onClick={() => setOpen(true)}>
        <RefreshCw className="size-5" />
        {update.ready && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-amber-400" aria-hidden />}
      </HeaderButton>
      {open && (
        <Suspense>
          <SyncDialog onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
