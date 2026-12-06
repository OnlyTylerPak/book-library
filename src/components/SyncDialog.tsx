import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, CloudOff, RefreshCw, X } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useAppUpdate } from '@/hooks/useAppUpdate'
import { booksKey, fetchBooks, fetchSeries, seriesKey } from '@/hooks/useBooks'
import { diffLibrary } from '@/lib/syncDiff'
import type { BookWithSeries, Series } from '@/lib/types'
import { versionLabel } from '@/lib/version'
import { cn } from '@/lib/utils'

type LibraryCheck =
  | { state: 'checking' }
  | { state: 'offline' }
  | { state: 'error'; message: string }
  | { state: 'ready'; books: BookWithSeries[]; series: Series[]; changes: number; removals: number }
  | { state: 'synced' }

type AppCheck = 'checking' | 'current' | 'ready' | 'offline'

const time = (ms: number) => new Date(ms).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/**
 * CLZ-style sync screen, opened from the header's refresh button. On open it fetches the
 * cloud library (without applying it) to count what would change, and checks for a new app
 * version. Sync Changes applies the fetched copy; Update app reloads into the new version.
 * (The library also updates automatically; this is the manual, see-what-changed way.)
 */
export function SyncDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const qc = useQueryClient()
  const update = useAppUpdate()
  const [online] = useState(() => navigator.onLine)
  const [library, setLibrary] = useState<LibraryCheck>(online ? { state: 'checking' } : { state: 'offline' })
  const [app, setApp] = useState<AppCheck>(update.ready ? 'ready' : online ? 'checking' : 'offline')
  const [lastSynced, setLastSynced] = useState(() => qc.getQueryState(booksKey)?.dataUpdatedAt ?? 0)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  useEffect(() => {
    let live = true
    if (!online) return
    Promise.all([fetchBooks(), fetchSeries()])
      .then(([books, series]) => {
        const local = qc.getQueryData<BookWithSeries[]>(booksKey) ?? []
        if (live) setLibrary({ state: 'ready', books, series, ...diffLibrary(local, books) })
      })
      .catch((err: unknown) => live && setLibrary({ state: 'error', message: err instanceof Error ? err.message : String(err) }))
    update.check().then((found) => live && setApp(found ? 'ready' : 'current'))
    return () => {
      live = false
    }
    // Checks once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const syncChanges = () => {
    if (library.state !== 'ready') return
    qc.setQueryData(booksKey, library.books)
    qc.setQueryData(seriesKey, library.series)
    setLastSynced(Date.now())
    setLibrary({ state: 'synced' })
  }

  const pending = library.state === 'ready' ? library.changes + library.removals : 0

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()} // tap outside closes
      aria-labelledby="sync-title"
      className="m-auto w-[min(100%-2rem,26rem)] rounded-xl bg-background p-0 text-foreground shadow-xl backdrop:bg-black/50"
    >
      <div className="flex items-center gap-2 bg-header px-2 py-1.5 text-header-foreground">
        <button
          type="button"
          aria-label="Close"
          onClick={() => ref.current?.close()}
          className="grid size-10 place-items-center rounded-full hover:bg-white/10"
        >
          <X className="size-5" />
        </button>
        <h2 id="sync-title" className="flex-1 pr-12 text-center text-lg font-semibold">
          Sync
        </h2>
      </div>

      <div className="flex flex-col gap-5 p-4">
        <section className="flex flex-col gap-3">
          <h3 className="border-b pb-1 text-sm font-bold uppercase tracking-wide text-primary">Library</h3>
          <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-2 gap-y-1">
            <span />
            <span className="w-20 text-center text-xs text-muted-foreground">Adds/Edits</span>
            <span className="w-20 text-center text-xs text-muted-foreground">Removals</span>
            <span className="text-sm leading-tight">
              Cloud changes
              <br />
              <span className="text-xs text-muted-foreground">(to be downloaded)</span>
            </span>
            <Count value={library.state === 'ready' ? library.changes : library.state === 'synced' ? 0 : null} />
            <Count value={library.state === 'ready' ? library.removals : library.state === 'synced' ? 0 : null} />
          </div>
          <Status>
            {library.state === 'checking' && 'Checking the cloud…'}
            {library.state === 'offline' && (
              <>
                <CloudOff className="size-4" /> Offline. Showing the library saved on this device.
              </>
            )}
            {library.state === 'error' && <span className="text-destructive">Couldn't check: {library.message}</span>}
            {library.state === 'ready' && pending === 0 && (
              <>
                <Check className="size-4 text-primary" /> Up to date
              </>
            )}
            {library.state === 'ready' && pending > 0 && 'Ready to download.'}
            {library.state === 'synced' && (
              <>
                <Check className="size-4 text-primary" /> Synced
              </>
            )}
          </Status>
          {lastSynced > 0 && <p className="-mt-2 text-xs text-muted-foreground">Last synced {time(lastSynced)}</p>}
          <button
            type="button"
            disabled={pending === 0}
            onClick={syncChanges}
            className="h-10 rounded-md bg-primary font-medium text-primary-foreground active:scale-[0.98] disabled:bg-muted disabled:text-muted-foreground"
          >
            Sync Changes
          </button>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="border-b pb-1 text-sm font-bold uppercase tracking-wide text-primary">App</h3>
          <p className="text-sm">
            Version <span className="tabular-nums">{versionLabel}</span>
          </p>
          <Status>
            {app === 'checking' && 'Checking for a new version…'}
            {app === 'offline' && 'Offline. Check again with a connection.'}
            {app === 'current' && (
              <>
                <Check className="size-4 text-primary" /> Up to date
              </>
            )}
            {app === 'ready' && 'A new version is ready.'}
          </Status>
          {app === 'ready' && (
            <button
              type="button"
              onClick={update.apply}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-primary font-medium text-primary-foreground active:scale-[0.98]"
            >
              <RefreshCw className="size-4" />
              Update app
            </button>
          )}
        </section>
      </div>
    </dialog>
  )
}

function Count({ value }: { value: number | null }) {
  return (
    <span
      className={cn(
        'grid h-10 w-20 place-items-center rounded-md bg-muted text-xl tabular-nums',
        value === null && 'text-muted-foreground',
        value !== null && value > 0 && 'font-bold text-primary',
      )}
    >
      {value ?? '–'}
    </span>
  )
}

function Status({ children }: { children: ReactNode }) {
  return <p className="flex min-h-5 items-center gap-1.5 text-sm text-muted-foreground">{children}</p>
}
