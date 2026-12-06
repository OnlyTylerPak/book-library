import { useLayoutEffect } from 'react'
import { useNavigationType } from 'react-router-dom'

const positions = new Map<string, number>()

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

/**
 * Remembers the window scroll position for a screen. Coming back with the Back
 * button (a POP navigation) restores it; arriving any other way starts at the top.
 * `ready` should be true once the content is rendered, so there is something to scroll to.
 */
export function useScrollMemory(key: string, ready: boolean) {
  const navigationType = useNavigationType()

  useLayoutEffect(() => {
    if (!ready) return
    window.scrollTo(0, navigationType === 'POP' ? (positions.get(key) ?? 0) : 0)
    // Layout-effect cleanup runs synchronously on unmount, before the next screen scrolls,
    // so the listener never records the next screen's position under this key.
    const save = () => positions.set(key, window.scrollY)
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
    // navigationType is read once per arrival; re-running on it would undo the restore.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready])
}
