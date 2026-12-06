import { useSyncExternalStore } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'

// Same width as Tailwind's `lg` breakpoint, so CSS (lg:…) and this hook switch together.
const DESKTOP = '(min-width: 1024px)'

function subscribe(cb: () => void) {
  const mq = window.matchMedia(DESKTOP)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

/** True on a wide screen, where the library shows the list and the selected book side by side. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP).matches)
}

/**
 * Where tapping a book goes. On a phone: its own page (/book/12). On desktop: the same list
 * with ?book=12 added, so the book opens beside the list and search, sort and scroll stay put.
 */
export function useBookLink() {
  const desktop = useIsDesktop()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const selected = desktop ? Number(params.get('book')) || null : null

  const linkTo = (id: number) => {
    if (!desktop) return { to: `/book/${id}`, replace: false }
    const next = new URLSearchParams(params)
    next.set('book', String(id))
    return { to: `${pathname}?${next}`, replace: true }
  }

  return { desktop, selected, linkTo }
}
