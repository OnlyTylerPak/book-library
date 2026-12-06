import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Heart, PencilLine, ScanBarcode, ScanSearch, X } from 'lucide-react'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BookActions } from '@/components/BookActions'
import { CoverImage } from '@/components/CoverImage'
import { Button, Input } from '@/components/form'
import { booksKey, seriesKey, useBooks, useSeriesList } from '@/hooks/useBooks'
import { useOnline } from '@/hooks/useOnline'
import { DuplicateIsbnError, EMPTY_FORM, normalizeIsbn, saveBook, toRow, type BookFormValues, type CoverChange } from '@/lib/bookForm'
import { prepareBook, type PreparedBook } from '@/lib/lookup'
import type { BookWithSeries } from '@/lib/types'
import { BookFormInner } from './BookForm'

const BarcodeScanner = lazy(() => import('@/components/BarcodeScanner'))

type Status =
  | { kind: 'idle' }
  | { kind: 'looking' }
  | { kind: 'message'; text: string; error?: boolean }
  | { kind: 'duplicate'; book: BookWithSeries }
  | { kind: 'none'; isbn: string }
  | { kind: 'found'; book: PreparedBook }
  | { kind: 'saving'; book: PreparedBook }

/**
 * /book/new: type an ISBN, look it up, and add the match in one tap. "Edit before adding"
 * and "Enter details manually" switch to the full form, carrying over what was found.
 */
export default function AddBook() {
  const [full, setFull] = useState<{ values: BookFormValues; cover?: CoverChange } | null>(null)
  if (full) return <BookFormInner initialValues={full.values} initialCover={full.cover} />
  return <QuickAdd onFullForm={(values, cover) => setFull({ values, cover })} />
}

function QuickAdd({ onFullForm }: { onFullForm: (values: BookFormValues, cover?: CoverChange) => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const qc = useQueryClient()
  const online = useOnline()
  const { data: books = [] } = useBooks()
  const { data: series = [] } = useSeriesList()
  const [isbn, setIsbn] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [added, setAdded] = useState<{ id: number; title: string } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [scanning, setScanning] = useState(false)
  const [params] = useSearchParams()

  const onScanned = (value: string) => {
    setScanning(false)
    setIsbn(value)
    lookup(undefined, value)
  }

  // A looked-up cover's preview URL is freed when the result is replaced, unless the
  // full form took it over (handedOff), which then owns it.
  const handedOff = useRef(false)
  const preview =
    (status.kind === 'found' || status.kind === 'saving') && status.book.cover.kind === 'new'
      ? status.book.cover.preview
      : null
  useEffect(() => () => void (preview && !handedOff.current && URL.revokeObjectURL(preview)), [preview])

  const close = () => (location.key !== 'default' ? navigate(-1) : navigate('/'))

  // `value` is passed when the ISBN comes from the scanner or the URL, before state updates.
  const lookup = async (e?: FormEvent, value = isbn) => {
    e?.preventDefault()
    setAdded(null)
    const clean = normalizeIsbn(value)
    if (!clean || !/^\d{13}$/.test(clean)) {
      setStatus({ kind: 'message', text: 'Enter a 10- or 13-digit ISBN.', error: true })
      return
    }
    setIsbn(clean)
    const dup = books.find((b) => b.isbn === clean)
    if (dup) return setStatus({ kind: 'duplicate', book: dup })

    setStatus({ kind: 'looking' })
    try {
      const book = await prepareBook(clean)
      setStatus(book ? { kind: 'found', book } : { kind: 'none', isbn: clean })
    } catch (err) {
      setStatus({ kind: 'message', text: `Lookup failed: ${err instanceof Error ? err.message : err}`, error: true })
    }
  }

  const add = async (book: PreparedBook) => {
    const result = toRow(book.values)
    if ('errors' in result) return editFirst(book) // e.g. no title found: let the form show what's missing
    setStatus({ kind: 'saving', book })
    try {
      const id = await saveBook({ row: result.row, seriesName: book.values.seriesName, knownSeries: series, cover: book.cover })
      await Promise.all([qc.invalidateQueries({ queryKey: booksKey }), qc.invalidateQueries({ queryKey: seriesKey })])
      setAdded({ id, title: book.values.title })
      setIsbn('')
      setStatus({ kind: 'idle' })
      inputRef.current?.focus()
    } catch (err) {
      if (err instanceof DuplicateIsbnError) {
        await qc.invalidateQueries({ queryKey: booksKey })
        setStatus({ kind: 'message', text: 'You already own this.', error: true })
      } else {
        setStatus({ kind: 'found', book })
        setAdded(null)
        alert(`Couldn't add the book: ${err instanceof Error ? err.message : err}`)
      }
    }
  }

  const editFirst = (book: PreparedBook) => {
    handedOff.current = true
    onFullForm(book.values, book.cover)
  }

  // Arriving from the library's scanner with /book/new?isbn=…: look it up straight away.
  const fromUrl = useRef(params.get('isbn'))
  useEffect(() => {
    const value = fromUrl.current
    fromUrl.current = null
    if (value) {
      setIsbn(value)
      lookup(undefined, value)
    }
    // Runs once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setFound = (patch: Partial<BookFormValues>) =>
    setStatus((s) => (s.kind === 'found' ? { ...s, book: { ...s.book, values: { ...s.book.values, ...patch } } } : s))

  const busy = status.kind === 'looking' || status.kind === 'saving'

  return (
    <>
      <AppHeader
        left={
          <HeaderButton label="Close" onClick={close}>
            <X className="size-6" />
          </HeaderButton>
        }
        title="Add book"
      />

      <div className="flex flex-col gap-4 p-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        {added && (
          <p role="status" className="flex items-center gap-2 rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
            <Check className="size-4 shrink-0 text-primary" strokeWidth={3} />
            <span className="min-w-0 flex-1 truncate">
              Added <strong>{added.title}</strong>
            </span>
            <Link to={`/book/${added.id}`} className="shrink-0 font-medium text-primary underline">
              View
            </Link>
          </p>
        )}

        <Button onClick={() => setScanning(true)} disabled={busy || !online} className="h-14 text-lg">
          <ScanBarcode className="size-6" />
          Scan barcode
        </Button>
        {scanning && (
          <Suspense fallback={<div className="fixed inset-0 z-50 bg-black" />}>
            <BarcodeScanner onDetected={onScanned} onClose={() => setScanning(false)} />
          </Suspense>
        )}

        <form onSubmit={lookup} className="flex flex-col gap-2">
          <label htmlFor="isbn" className="text-sm font-medium text-muted-foreground">
            Or type the ISBN
          </label>
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              id="isbn"
              autoFocus
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="search"
              placeholder="978…"
              value={isbn}
              onChange={(e) => {
                setIsbn(e.target.value)
                if (status.kind !== 'looking' && status.kind !== 'saving') setStatus({ kind: 'idle' })
              }}
              className="h-12 text-lg tabular-nums"
            />
            <Button type="submit" disabled={busy || !online || !isbn.trim()} className="h-12 shrink-0">
              <ScanSearch className="size-5" />
              {status.kind === 'looking' ? 'Looking…' : 'Look up'}
            </Button>
          </div>
          {!online && <p className="text-sm text-muted-foreground">You're offline. Lookups need a connection.</p>}
        </form>

        {status.kind === 'message' && (
          <p role="alert" className={status.error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
            {status.text}
          </p>
        )}

        {status.kind === 'duplicate' && (
          <div role="alert" className="flex flex-col gap-2">
            <p className="text-sm font-semibold">Already in your library</p>
            <Link to={`/book/${status.book.id}`} className="flex items-center gap-3 rounded-md border p-2 hover:bg-muted">
              <CoverImage title={status.book.title} coverPath={status.book.cover_path} className="h-[72px] w-12 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{status.book.title}</span>
                <span className="block truncate text-sm text-muted-foreground">{status.book.author}</span>
              </span>
            </Link>
          </div>
        )}

        {status.kind === 'none' && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">No match for {status.isbn}.</p>
            <Button variant="outline" onClick={() => onFullForm({ ...EMPTY_FORM, isbn: status.isbn })}>
              <PencilLine className="size-4" />
              Enter details manually
            </Button>
          </div>
        )}

        {(status.kind === 'found' || status.kind === 'saving') && (
          <FoundCard
            book={status.book}
            saving={status.kind === 'saving'}
            onChange={setFound}
            onAdd={() => add(status.book)}
            onEdit={() => editFirst(status.book)}
          />
        )}

        {(status.kind === 'idle' || status.kind === 'message') && (
          <button
            type="button"
            onClick={() => onFullForm({ ...EMPTY_FORM, isbn: normalizeIsbn(isbn) ?? '' })}
            className="self-start text-sm font-medium text-primary"
          >
            No ISBN? Enter details manually
          </button>
        )}
      </div>
    </>
  )
}

function FoundCard({
  book,
  saving,
  onChange,
  onAdd,
  onEdit,
}: {
  book: PreparedBook
  saving: boolean
  onChange: (patch: Partial<BookFormValues>) => void
  onAdd: () => void
  onEdit: () => void
}) {
  const v = book.values
  const cover = book.cover
  const publisherLine = [v.publisher, v.year && `(${v.year})`].filter(Boolean).join(' ')

  return (
    <section aria-label="Lookup result" className="flex flex-col gap-4 rounded-lg border p-3">
      <div className="flex gap-3">
        {cover.kind === 'new' || cover.kind === 'url' ? (
          <img
            src={cover.kind === 'new' ? cover.preview : cover.url}
            alt=""
            className="aspect-[2/3] w-24 shrink-0 rounded-md object-cover shadow-sm"
          />
        ) : (
          <CoverImage title={v.title || '?'} coverPath={null} className="w-24 shrink-0 rounded-md" letterClassName="text-3xl" />
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          {v.seriesName && <p className="text-sm font-bold">{v.seriesName}</p>}
          <h2 className="text-lg font-bold leading-tight text-primary">{v.title || 'Untitled'}</h2>
          {v.author && <p>{v.author}</p>}
          {publisherLine && <p className="text-sm text-muted-foreground">{publisherLine}</p>}
          {v.pages && <p className="text-sm text-muted-foreground">{v.pages} pages</p>}
          <p className="mt-1 text-xs text-muted-foreground">
            From {book.sources.join(' and ')}
            {cover.kind === 'keep' && ' · no cover found'}
          </p>
        </div>
      </div>

      <BookActions owned={v.owned} read={v.read} rating={v.rating} onChange={onChange} />

      <div className="flex gap-2">
        <Button onClick={onAdd} disabled={saving} className="h-12 flex-1">
          {v.owned ? <Check className="size-5" strokeWidth={3} /> : <Heart className="size-5" />}
          {saving ? 'Adding…' : v.owned ? 'Add to library' : 'Add to wishlist'}
        </Button>
        <Button variant="outline" onClick={onEdit} disabled={saving} className="h-12">
          <PencilLine className="size-4" />
          Edit first
        </Button>
      </div>
    </section>
  )
}
