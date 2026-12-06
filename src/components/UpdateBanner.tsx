import { RefreshCw } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'

// Also check every half hour while the app stays open.
const CHECK_EVERY = 30 * 60 * 1000

/**
 * Registers the service worker and offers a new version when one is downloaded.
 * The home-screen app rarely restarts, so it checks for updates whenever it comes back
 * to the screen. Switching is the user's tap, never automatic, so an open form isn't lost.
 */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        if (navigator.onLine && !registration.installing) registration.update().catch(() => {})
      }
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
      setInterval(check, CHECK_EVERY)
    },
  })

  if (!needRefresh) return null
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
    >
      <div className="flex items-center gap-3 rounded-full bg-foreground py-1.5 pl-4 pr-1.5 text-sm text-background shadow-lg">
        New version available
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 font-medium text-primary-foreground active:scale-95"
        >
          <RefreshCw className="size-4" />
          Refresh
        </button>
      </div>
    </div>
  )
}
