import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ImageUp, Trash2, X } from 'lucide-react'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BookActions } from '@/components/BookActions'
import { CoverImage } from '@/components/CoverImage'
import { Button, Field, Input, TagInput, inputClass } from '@/components/form'
import { booksKey, seriesKey, useBook, useBooks, useSeriesList } from '@/hooks/useBooks'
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
import { BOOK_FORMATS, type BookWithSeries } from '@/lib/types'
import { cn } from '@/lib/utils'

/** /book/new and /book/:id/edit. The edit route waits for the book, then mounts the form with its values. */
export default function BookForm() {
  const { id } = useParams()
  const { book, isPending } = useBook(Number(id))
  if (!id) return <BookFormInner key="new" />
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

function BookFormInner({ existing }: { existing?: BookWithSeries }) {
  const navigate = useNavigate()
  const location = useLocation()
  const qc = useQueryClient()
  const { data: books = [] } = useBooks()
  const { data: series = [] } = useSeriesList()

  const [values, setValues] = useState<BookFormValues>(() => (existing ? formFromBook(existing) : EMPTY_FORM))
  const [cover, setCover] = useState<CoverChange>({ kind: 'keep' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [duplicate, setDuplicate] = useState<BookWithSeries | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'saving' | 'cover' | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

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

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    setBusy('cover')
    setSaveError(null)
    try {
      const jpeg = await resizeToJpeg(file)
      setCover({ kind: 'new', jpeg, preview: URL.createObjectURL(jpeg) })
    } catch {
      setSaveError("Couldn't read that image. Try a JPEG or PNG.")
    } finally {
      setBusy(null)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const findDuplicate = (isbn: string) => {
    const normalized = normalizeIsbn(isbn)
    return normalized ? (books.find((b) => b.isbn === normalized && b.id !== existing?.id) ?? null) : null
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
  const hasCover = cover.kind === 'new' || !!currentCoverPath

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
            disabled={!!busy}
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
            <Input
              {...p}
              inputMode="numeric"
              autoComplete="off"
              placeholder="978…"
              value={values.isbn}
              onChange={(e) => {
                set('isbn', e.target.value)
                setDuplicate(null)
              }}
              onBlur={() => setDuplicate(findDuplicate(values.isbn))}
            />
          )}
        </Field>

        <div className="flex gap-4">
          <div className="w-28 shrink-0">
            {cover.kind === 'new' ? (
              <img src={cover.preview} alt="New cover" className="aspect-[2/3] w-full rounded-md object-cover shadow-sm" />
            ) : (
              <CoverImage
                title={values.title || '?'}
                coverPath={currentCoverPath}
                className="w-full rounded-md"
                letterClassName="text-4xl"
              />
            )}
          </div>
          <div className="flex flex-col justify-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => pickPhoto(e.target.files?.[0])}
            />
            <Button variant="outline" disabled={!!busy} onClick={() => fileRef.current?.click()}>
              <ImageUp className="size-4" />
              {busy === 'cover' ? 'Processing…' : hasCover ? 'Replace cover' : 'Add cover'}
            </Button>
            {hasCover && (
              <Button variant="ghost" disabled={!!busy} onClick={() => setCover({ kind: existing?.cover_path ? 'remove' : 'keep' })}>
                <Trash2 className="size-4" />
                Remove
              </Button>
            )}
          </div>
        </div>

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
