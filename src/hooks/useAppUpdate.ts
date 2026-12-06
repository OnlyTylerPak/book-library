import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

// Also check every half hour while the app stays open.
const CHECK_EVERY = 30 * 60 * 1000

let ready = false
const listeners = new Set<() => void>()

/**
 * Registers the service worker. New versions download in the background; the home-screen
 * app rarely restarts, so it also checks whenever it comes back to the screen. When one is
 * ready, useAppUpdate() says so and the library header shows a Refresh button. Switching is
 * the user's tap, never automatic, so an open form isn't lost.
 */
const updateSW = registerSW({
  onNeedRefresh() {
    ready = true
    listeners.forEach((l) => l())
  },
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

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

/** Whether a new version is downloaded, and a function that switches to it (reloads). */
export function useAppUpdate() {
  const isReady = useSyncExternalStore(subscribe, () => ready)
  return { ready: isReady, apply: () => updateSW(true) }
}
