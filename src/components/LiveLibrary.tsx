import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { booksKey, seriesKey } from '@/hooks/useBooks'
import { useSession } from '@/hooks/useSession'
import { supabase } from '@/lib/supabase'

/**
 * Keeps the library live (renders nothing): Supabase Realtime sends a message whenever a
 * book or series changes on any device, and the library reloads. Needs the two tables in
 * the `supabase_realtime` publication (supabase/enable-realtime.sql). When the connection
 * drops (phone asleep, no signal) changes in between are missed, so it also reloads each
 * time the connection comes back.
 */
export function LiveLibrary() {
  const { session } = useSession()
  const userId = session?.user.id
  const qc = useQueryClient()

  useEffect(() => {
    if (!userId) return
    let timer: ReturnType<typeof setTimeout> | undefined
    // One save can touch both tables (a new series, then the book): reload once.
    const reload = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        qc.invalidateQueries({ queryKey: booksKey })
        qc.invalidateQueries({ queryKey: seriesKey })
      }, 300)
    }
    let connectedBefore = false
    const channel = supabase
      .channel('library-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'books' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'series' }, reload)
      .subscribe((status) => {
        if (status !== 'SUBSCRIBED') return
        if (connectedBefore) reload() // reconnected: catch up on anything missed
        connectedBefore = true
      })
    return () => {
      clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [userId, qc])

  return null
}
