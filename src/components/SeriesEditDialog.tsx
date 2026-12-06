import { useEffect, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { Field, Input } from '@/components/form'
import { assertWritten, booksKey, seriesKey } from '@/hooks/useBooks'
import { supabase } from '@/lib/supabase'
import type { Series } from '@/lib/types'

/** Edit a series: its name and how many books it has in total (for progress and "complete"). */
export function SeriesEditDialog({ series, onClose }: { series: Series; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const qc = useQueryClient()
  const [name, setName] = useState(series.name)
  const [total, setTotal] = useState(series.total_books ? String(series.total_books) : '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    const t = total.trim()
    const totalBooks = t ? Number(t) : null
    if (!trimmed) return setError('Enter a name.')
    if (totalBooks !== null && (!Number.isInteger(totalBooks) || totalBooks < 1)) {
      return setError('Total books must be a whole number like 7, or blank.')
    }

    // Only send what changed, so a rename works even before add-series-total.sql is run.
    const patch: Partial<Series> = {}
    if (trimmed !== series.name) patch.name = trimmed
    if (totalBooks !== (series.total_books ?? null)) patch.total_books = totalBooks
    if (!Object.keys(patch).length) return ref.current?.close()

    setSaving(true)
    setError(null)
    const { data, error: err } = await supabase.from('series').update(patch).eq('id', series.id).select('id')
    setSaving(false)
    if (err) {
      if (err.code === '23505') return setError(`There's already a series called "${trimmed}".`)
      if (err.code === 'PGRST204') return setError('Total books needs a one-time database update: run supabase/add-series-total.sql.')
      return setError(err.message)
    }
    try {
      assertWritten(data)
    } catch (e2) {
      return setError(e2 instanceof Error ? e2.message : String(e2))
    }
    // Book rows show the series name, so a rename reloads both.
    await Promise.all([qc.invalidateQueries({ queryKey: seriesKey }), qc.invalidateQueries({ queryKey: booksKey })])
    ref.current?.close()
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="series-edit-title"
      className="m-auto w-[min(100%-2rem,26rem)] rounded-xl bg-background p-0 text-foreground shadow-xl backdrop:bg-black/50"
    >
      <form onSubmit={save}>
        <div className="flex items-center gap-2 bg-header px-2 py-1.5 text-header-foreground">
          <button
            type="button"
            aria-label="Close"
            onClick={() => ref.current?.close()}
            className="grid size-10 place-items-center rounded-full hover:bg-white/10"
          >
            <X className="size-5" />
          </button>
          <h2 id="series-edit-title" className="flex-1 text-lg font-semibold">
            Edit series
          </h2>
          <button
            type="submit"
            disabled={saving}
            className="h-10 rounded-md px-3 font-semibold hover:bg-white/10 disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
        <div className="flex flex-col gap-4 p-4">
          <Field label="Name">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
          <Field label="Total books in the series">
            {(p) => (
              <Input
                {...p}
                inputMode="numeric"
                placeholder="Not set"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
              />
            )}
          </Field>
          <p className="-mt-2 text-sm text-muted-foreground">
            With a total, the series shows how many you own, which numbers are missing, and Complete once you have
            them all.
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </form>
    </dialog>
  )
}
