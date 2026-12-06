import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill them in.',
  )
}

// The anon key is safe in the browser: row-level security decides what it can do.
export const supabase = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true },
})

/** Public URL for a cover: a file name in the `covers` bucket, or a full URL as-is. */
export function coverUrl(coverPath: string | null | undefined): string | null {
  if (!coverPath) return null
  if (coverPath.startsWith('http')) return coverPath
  return supabase.storage.from('covers').getPublicUrl(coverPath).data.publicUrl
}
