import { supabase } from './supabase'

const bucket = () => supabase.storage.from('covers')

/**
 * Upload a cover JPEG and return its file name for `cover_path`.
 * Names are `<isbn or book-id>-<stamp>.jpg`: a fresh name per upload means a replaced
 * cover never shows a stale copy from a browser or service-worker cache.
 */
export async function uploadCover(jpeg: Blob, base: string): Promise<string> {
  const path = `${base}-${Date.now().toString(36)}.jpg`
  const { error } = await bucket().upload(path, jpeg, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
    upsert: true,
  })
  if (error) throw error
  return path
}

/** Delete a cover file from the bucket. Full URLs (external covers) are left alone; failures are logged, not thrown. */
export async function deleteCoverFile(coverPath: string | null | undefined) {
  if (!coverPath || coverPath.startsWith('http')) return
  const { error } = await bucket().remove([coverPath])
  if (error) console.warn('Could not delete old cover', coverPath, error)
}
