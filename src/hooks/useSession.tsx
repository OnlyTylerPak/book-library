import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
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

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ session, loading: false }))
    return () => data.subscription.unsubscribe()
  }, [])

  return <SessionContext value={state}>{children}</SessionContext>
}

export function useSession() {
  return useContext(SessionContext)
}
