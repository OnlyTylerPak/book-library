/**
 * Service-worker cache for covers in Supabase Storage. Shared by vite.config.ts (the caching
 * rule) and the app (prefetching). Bump the version to discard every phone's cached covers:
 * v1 could hold unusable "opaque" copies that blocked a cover from ever showing again.
 */
export const COVER_CACHE = 'covers-v2'
export const OLD_COVER_CACHES = ['covers']
