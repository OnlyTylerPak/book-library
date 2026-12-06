import { useEffect, useEffectEvent, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ClipboardPaste, ImageUp, ScanSearch, Search, Trash2, X } from 'lucide-react'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BookActions } from '@/components/BookActions'
import { CoverImage } from '@/components/CoverImage'
import { Button, Field, Input, TagInput, inputClass } from '@/components/form'
import { booksKey, seriesKey, useBook, useBooks, useSeriesList } from '@/hooks/useBooks'
import { useOnline } from '@/hooks/useOnline'
import {
  DuplicateIsbnError,
  EMPTY_FORM,
  formFromBook,
  normalizeIsbn,
  saveBook,
  toRow,
  type BookFormValues,
  type CoverChange,
  type FieldErrors,
} from '@/lib/bookForm'
import { resizeToJpeg } from '@/lib/image'
import { findCover, lookupIsbn } from '@/lib/lookup'
import { BOOK_FORMATS, type BookWithSeries } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Google Images search for this book's cover, opened in a new tab. */
function googleImagesUrl(v: BookFormValues): string {
  const words = v.title.trim() ? [v.title, v.author, 'book cover'] : [v.isbn, 'book cover']
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(words.filter((w) => w.trim()).join(' '))}`
}

/** /book/:id/edit. Waits for the book, then mounts the form with its values. (/book/new is AddBook.) */
export default function BookForm() {
  const { id } = useParams()
  const { book, isPending } = useBook(Number(id))
  if (isPending) return <AppHeader title="Edit book" />
  if (!book) {
    return (
      <>
        <AppHeader title="Edit book" />
        <p className="p-4 text-muted-foreground">
          Book not found.{' '}
          <Link to="/" className="font-medium text-primary">
            Back to library
          </Link>
        </p>
      </>
    )
  }
  return <BookFormInner key={book.id} existing={book} />
}

/**
 * The full add/edit form. `existing` edits a book; otherwise it adds one, optionally
 * starting from values and a cover found by an ISBN lookup on the Add screen.
 */
export function BookFormInner({
  existing,
  initialValues,
  initialCover,
}: {
  existing?: BookWithSeries
  initialValues?: BookFormValues
  initialCover?: CoverChange
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const qc = useQueryClient()
  const { data: books = [] } = useBooks()
  const { data: series = [] } = useSeriesList()

  const [values, setValues] = useState<BookFormValues>(() =>
    existing ? formFromBook(existing) : (initialValues ?? EMPTY_FORM),
  )
  const [cover, setCover] = useState<CoverChange>(initialCover ?? { kind: 'keep' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [duplicate, setDuplicate] = useState<BookWithSeries | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'saving' | 'cover' | 'lookup' | null>(null)
  const [lookupNote, setLookupNote] = useState<{ text: string; error?: boolean } | null>(null)
  const [coverNote, setCoverNote] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const online = useOnline()

  const set = <K extends keyof BookFormValues>(key: K, v: BookFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: v }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const genreSuggestions = useMemo(
    () => [...new Set(books.flatMap((b) => b.genres))].sort((a, b) => a.localeCompare(b)),
    [books],
  )

  // Free the object URL of a picked photo when it's replaced or the form closes.
  const preview = cover.kind === 'new' ? cover.preview : null
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const leave = (id: number) => {
    if (existing && location.key !== 'default') navigate(-1)
    else navigate(`/book/${id}`, { replace: true })
  }
  const cancel = () => (location.key !== 'default' ? navigate(-1) : navigate(existing ? `/book/${existing.id}` : '/'))

  /** Photo from the file picker, the clipboard or a paste: resize now, upload on Save. */
  const applyImage = async (file: Blob | undefined) => {
    if (!file) return
    setBusy('cover')
    setCoverNote(null)
    try {
      const jpeg = await resizeToJpeg(file)
      setCover({ kind: 'new', jpeg, preview: URL.createObjectURL(jpeg) })
    } catch {
      setCoverNote("Couldn't read that image. Try a JPEG or PNG.")
    } finally {
      setBusy(null)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  /** Reads an image copied in Google Images (long-press → Copy on iPhone, Copy Image on a Mac). */
  const pasteCover = async () => {
    try {
      const items = await navigator.clipboard.read()
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith('image/'))
        if (type) return applyImage(await item.getType(type))
      }
      setCoverNote('No image on the clipboard. In Google Images, long-press the cover and tap Copy, then try again.')
    } catch {
      setCoverNote("Couldn't read the clipboard. Long-press the cover in Google Images, tap Copy, then tap Paste.")
    }
  }

  // Cmd+V / Ctrl+V anywhere on the form also pastes a copied image as the cover.
  const onPasteImage = useEffectEvent((file: Blob) => applyImage(file))
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
      if (file) {
        e.preventDefault()
        onPasteImage(file)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  const findDuplicate = (isbn: string) => {
    const normalized = normalizeIsbn(isbn)
    return normalized ? (books.find((b) => b.isbn === normalized && b.id !== existing?.id) ?? null) : null
  }

  const lookup = async () => {
    setLookupNote(null)
    setSaveError(null)
    const isbn = normalizeIsbn(values.isbn)
    if (!isbn || !/^\d{13}$/.test(isbn)) {
      setLookupNote({ text: 'Enter a 10- or 13-digit ISBN.', error: true })
      return
    }
    setValues((prev) => ({ ...prev, isbn }))
    const dup = findDuplicate(isbn)
    setDuplicate(dup)
    if (dup) return

    setBusy('lookup')
    try {
      const result = await lookupIsbn(isbn)
      if (!result) {
        setLookupNote({ text: 'No match. Enter the details manually.' })
        return
      }
      // A new book takes everything found; an existing one only fills its empty fields.
      setValues((prev) => {
        const next = { ...prev }
        for (const [k, v] of Object.entries(result.fields) as [keyof typeof result.fields, string & string[]][]) {
          const empty = Array.isArray(prev[k]) ? !prev[k].length : !prev[k]
          if (v?.length && (!existing || empty)) next[k] = v
        }
        return next
      })
      setErrors({})
      const wantCover = !existing || (cover.kind === 'keep' ? !existing.cover_path : cover.kind === 'remove')
      const found = wantCover ? await findCover(result.coverUrls) : null
      if (found) setCover(found)
      setLookupNote({
        text: `Filled from ${result.sources.join(' and ')}.${wantCover && !found ? ' No cover found; try Google Images.' : ''}`,
      })
    } catch (err) {
      setLookupNote({ text: `Lookup failed: ${err instanceof Error ? err.message : err}`, error: true })
    } finally {
      setBusy(null)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setSaveError(null)
    const result = toRow(values)
    if ('errors' in result) {
      setErrors(result.errors)
      return
    }
    const dup = findDuplicate(values.isbn)
    setDuplicate(dup)
    if (dup) return

    setBusy('saving')
    try {
      const id = await saveBook({
        row: result.row,
        seriesName: values.seriesName,
        subseriesName: values.subseriesName,
        subseriesNumber: result.subseriesNumber,
        knownSeries: series,
        cover,
        existing,
      })
      // Wait for fresh data so the detail screen shows the saved book straight away.
      await Promise.all([
        qc.invalidateQueries({ queryKey: booksKey }),
        qc.invalidateQueries({ queryKey: seriesKey }),
      ])
      leave(id)
    } catch (err) {
      if (err instanceof DuplicateIsbnError) {
        await qc.invalidateQueries({ queryKey: booksKey })
        setDuplicate(findDuplicate(values.isbn))
        setSaveError(err.message)
      } else {
        setSaveError(err instanceof Error ? err.message : String(err))
      }
      setBusy(null)
    }
  }

  const currentCoverPath = cover.kind === 'keep' ? (existing?.cover_path ?? null) : null
  const hasCover = cover.kind === 'new' || cover.kind === 'url' || !!currentCoverPath

  return (
    <>
      <AppHeader
        left={
          <HeaderButton label="Cancel" onClick={cancel}>
            <X className="size-6" />
          </HeaderButton>
        }
        title={existing ? 'Edit book' : 'Add book'}
        right={
          <button
            type="submit"
            form="book-form"
            disabled={!!busy || !online}
            className="rounded-md px-3 py-1.5 text-base font-semibold hover:bg-white/10 disabled:opacity-50"
          >
            {busy === 'saving' ? 'Saving…' : 'Save'}
          </button>
        }
      />

      <form
        id="book-form"
        onSubmit={submit}
        noValidate
        className="flex flex-col gap-4 p-4 pb-[calc(2rem+env(safe-area-inset-bottom))]"
      >
        {!online && (
          <p role="alert" className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            You're offline. Changes can be saved once you're back online.
          </p>
        )}
        {duplicate && (
          <div role="alert" className="rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
            <strong>You already own this.</strong>{' '}
            <Link to={`/book/${duplicate.id}`} className="font-medium text-primary underline">
              Open {duplicate.title}
            </Link>
          </div>
        )}
        {saveError && !duplicate && (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {saveError}
          </p>
        )}

        <Field label="ISBN">
          {(p) => (
            <div className="flex gap-2">
              <Input
                {...p}
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="search"
                placeholder="978…"
                value={values.isbn}
                onChange={(e) => {
                  set('isbn', e.target.value)
                  setDuplicate(null)
                  setLookupNote(null)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    lookup()
                  }
                }}
                onBlur={() => setDuplicate(findDuplicate(values.isbn))}
              />
              <Button variant="outline" disabled={!!busy || !online || !values.isbn.trim()} onClick={lookup} className="shrink-0">
                <ScanSearch className="size-4" />
                {busy === 'lookup' ? 'Looking…' : 'Look up'}
              </Button>
            </div>
          )}
        </Field>
        {lookupNote && (
          <p role="status" className={cn('-mt-2 text-sm', lookupNote.error ? 'text-destructive' : 'text-muted-foreground')}>
            {lookupNote.text}
          </p>
        )}

        <div className="flex gap-4">
          <div className="w-28 shrink-0">
            {cover.kind === 'new' || cover.kind === 'url' ? (
              <img
                src={cover.kind === 'new' ? cover.preview : cover.url}
                alt="New cover"
                className="aspect-[2/3] w-full rounded-md object-cover shadow-sm"
              />
            ) : (
              <CoverImage
                title={values.title || '?'}
                coverPath={currentCoverPath}
                className="w-full rounded-md"
                letterClassName="text-4xl"
              />
            )}
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => applyImage(e.target.files?.[0])}
            />
            <Button variant="outline" disabled={!!busy} onClick={() => fileRef.current?.click()}>
              <ImageUp className="size-4" />
              {busy === 'cover' ? 'Processing…' : hasCover ? 'Replace cover' : 'Add cover'}
            </Button>
            <div className="flex gap-2">
              <a
                href={googleImagesUrl(values)}
                target="_blank"
                rel="noreferrer"
                aria-label="Search Google Images"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md border bg-background px-3 text-base font-medium hover:bg-muted active:scale-[0.98]"
              >
                <Search className="size-4" />
                Google
              </a>
              <Button variant="outline" disabled={!!busy} onClick={pasteCover} className="flex-1 px-3">
                <ClipboardPaste className="size-4" />
                Paste
              </Button>
            </div>
            {hasCover && (
              <Button variant="ghost" disabled={!!busy} onClick={() => setCover({ kind: existing?.cover_path ? 'remove' : 'keep' })}>
                <Trash2 className="size-4" />
                Remove
              </Button>
            )}
          </div>
        </div>
        {coverNote && <p className="-mt-2 text-sm text-muted-foreground">{coverNote}</p>}
        {cover.kind === 'url' && (
          <p className="-mt-2 text-sm text-muted-foreground">
            This cover links to another site, so it won't be saved offline.
          </p>
        )}

        <Field label="Title" error={errors.title}>
          {(p) => <Input {...p} required value={values.title} onChange={(e) => set('title', e.target.value)} />}
        </Field>
        <Field label="Author">
          {(p) => <Input {...p} value={values.author} onChange={(e) => set('author', e.target.value)} />}
        </Field>

        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Field label="Series">
            {(p) => (
              <>
                <Input
                  {...p}
                  list="series-options"
                  autoComplete="off"
                  placeholder="None"
                  value={values.seriesName}
                  onChange={(e) => set('seriesName', e.target.value)}
                />
                <datalist id="series-options">
                  {series.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </>
            )}
          </Field>
          <Field label="Number" error={errors.seriesNumber}>
            {(p) => (
              <Input
                {...p}
                inputMode="decimal"
                disabled={!values.seriesName.trim()}
                value={values.seriesNumber}
                onChange={(e) => set('seriesNumber', e.target.value)}
              />
            )}
          </Field>
        </div>
        {values.seriesName.trim() &&
          !series.some((s) => s.name.toLowerCase() === values.seriesName.trim().toLowerCase()) && (
            <p className="-mt-2 text-sm text-muted-foreground">New series "{values.seriesName.trim()}" will be created.</p>
          )}

        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Field label="Sub-series">
            {(p) => (
              <Input
                {...p}
                list="series-options"
                autoComplete="off"
                placeholder="None"
                value={values.subseriesName}
                onChange={(e) => set('subseriesName', e.target.value)}
              />
            )}
          </Field>
          <Field label="Number" error={errors.subseriesNumber}>
            {(p) => (
              <Input
                {...p}
                inputMode="decimal"
                disabled={!values.subseriesName.trim()}
                value={values.subseriesNumber}
                onChange={(e) => set('subseriesNumber', e.target.value)}
              />
            )}
          </Field>
        </div>
        {values.subseriesName.trim() &&
          !series.some((s) => s.name.toLowerCase() === values.subseriesName.trim().toLowerCase()) && (
            <p className="-mt-2 text-sm text-muted-foreground">New series "{values.subseriesName.trim()}" will be created.</p>
          )}

        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Field label="Publisher">
            {(p) => <Input {...p} value={values.publisher} onChange={(e) => set('publisher', e.target.value)} />}
          </Field>
          <Field label="Year" error={errors.year}>
            {(p) => <Input {...p} inputMode="numeric" value={values.year} onChange={(e) => set('year', e.target.value)} />}
          </Field>
        </div>

        <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-3">
          <Field label="Format">
            {(p) => (
              <select
                {...p}
                value={values.format}
                onChange={(e) => set('format', e.target.value as BookFormValues['format'])}
                className={cn(inputClass, 'px-2')}
              >
                <option value="">—</option>
                {BOOK_FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Pages" error={errors.pages}>
            {(p) => <Input {...p} inputMode="numeric" value={values.pages} onChange={(e) => set('pages', e.target.value)} />}
          </Field>
          <Field label="Value ($)" error={errors.value}>
            {(p) => <Input {...p} inputMode="decimal" value={values.value} onChange={(e) => set('value', e.target.value)} />}
          </Field>
        </div>

        <Field label="Genres">
          {(p) => (
            <TagInput
              id={p.id}
              value={values.genres}
              onChange={(g) => set('genres', g)}
              suggestions={genreSuggestions}
              placeholder="Fantasy, Mystery…"
            />
          )}
        </Field>

        <Field label="Plot">
          {(p) => (
            <textarea
              {...p}
              rows={5}
              value={values.plot}
              onChange={(e) => set('plot', e.target.value)}
              className={cn(inputClass, 'h-auto py-2 leading-relaxed')}
            />
          )}
        </Field>

        <BookActions
          owned={values.owned}
          read={values.read}
          rating={values.rating}
          onChange={(patch) => setValues((prev) => ({ ...prev, ...patch }))}
        />
      </form>
    </>
  )
}
