import { AppHeader } from '@/components/AppHeader'
import { useBooks } from '@/hooks/useBooks'

// Phase 1 placeholder: proves the deploy reaches Supabase by showing the row count.
// Phase 2 replaces this with the grouped CLZ-style list.
export default function Library() {
  const { data, error, isPending } = useBooks()

  return (
    <>
      <AppHeader title="Book Library" />
      <main className="p-4">
        {isPending && <p className="text-muted-foreground">Loading…</p>}
        {error && <p className="text-destructive">Could not load books: {error.message}</p>}
        {data && (
          <p className="text-2xl font-semibold text-primary">
            {data.length} {data.length === 1 ? 'book' : 'books'}
          </p>
        )}
      </main>
    </>
  )
}
