import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

interface SessionState {
  session: Session | null
  /** True until the first session check finishes. */
  loading: boolean
}

const SessionContext = createContext<SessionState>({ session: null, loading: true })

/**
 * One subscription to Supabase auth for the whole app. supabase-js keeps the session
 * in local storage and refreshes it, so a device stays signed in after one sign-in.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ session: null, loading: true })
  const qc = useQueryClient()

  useEffect(() => {
    // supabase-js also reports SIGNED_IN each time the app returns to the screen; only a
    // different user (a real sign-in) needs the library reloaded.
    let userId: string | undefined
    supabase.auth.getSession().then(({ data }) => {
      userId ??= data.session?.user.id
      setState({ session: data.session, loading: false })
    })
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setState({ session, loading: false })
      // The library is private: signing out removes the saved copy from this device
      // (memory and IndexedDB), and signing in fetches it fresh.
      if (event === 'SIGNED_OUT') qc.clear()
      if (event === 'SIGNED_IN' && session?.user.id !== userId) qc.invalidateQueries()
      userId = session?.user.id
    })
    return () => data.subscription.unsubscribe()
  }, [qc])

  return <SessionContext value={state}>{children}</SessionContext>
}

export function useSession() {
  return useContext(SessionContext)
}
