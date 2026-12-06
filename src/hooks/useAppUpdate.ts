import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

// Also check every half hour while the app stays open.
const CHECK_EVERY = 30 * 60 * 1000

let ready = false
let registration: ServiceWorkerRegistration | undefined
const listeners = new Set<() => void>()

/**
 * Registers the service worker. New versions download in the background; the home-screen
 * app rarely restarts, so it also checks whenever it comes back to the screen. When one is
 * ready, useAppUpdate() says so (the header's Refresh button gets a dot). Switching is
 * always the user's tap, never automatic, so an open form isn't lost.
 */
const updateSW = registerSW({
  onNeedRefresh() {
    ready = true
    listeners.forEach((l) => l())
  },
  onRegisteredSW(_url, r) {
    if (!r) return
    registration = r
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void lookForUpdate()
    })
    setInterval(() => void lookForUpdate(), CHECK_EVERY)
  },
})

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

/**
 * Asks the server for a newer version. Resolves true once one is downloaded and ready
 * (waiting up to 20 s for the download), false when there is none or the check fails.
 */
async function lookForUpdate(): Promise<boolean> {
  if (ready) return true
  if (!registration || !navigator.onLine) return false
  try {
    if (!registration.installing) await registration.update()
  } catch {
    return false
  }
  if (!registration.installing && !registration.waiting) return false
  return new Promise((resolve) => {
    const done = (value: boolean) => {
      clearTimeout(timer)
      listeners.delete(onReady)
      resolve(value)
    }
    const onReady = () => done(true)
    const timer = setTimeout(() => done(ready), 20_000)
    listeners.add(onReady)
  })
}

/** Whether a new version is downloaded; `check` looks for one; `apply` switches to it (reloads). */
export function useAppUpdate() {
  const isReady = useSyncExternalStore(subscribe, () => ready)
  return { ready: isReady, check: lookForUpdate, apply: () => updateSW(true) }
}
