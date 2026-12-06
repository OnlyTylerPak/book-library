import { useSyncExternalStore } from 'react'
import { useBooks } from './useBooks'
import { useSession } from './useSession'

function subscribe(cb: () => void) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

/**
 * The browser's online flag. Read directly (not from TanStack Query's onlineManager,
 * which assumes "online" at startup and so misses an app launched with no signal).
 */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine)
}

/**
 * True when the library on screen is the saved copy: the device is offline, or it claims
 * to be online but the last refresh failed (a bookstore's weak signal often looks like this).
 */
export function useShowingSavedLibrary(): boolean {
  const online = useOnline()
  const { data, isError } = useBooks()
  return !online || (!!data && isError)
}

/** Write controls show only when signed in and online; offline edits are not queued. */
export function useCanWrite(): boolean {
  const { session } = useSession()
  const savedCopy = useShowingSavedLibrary()
  return !!session && !savedCopy
}
