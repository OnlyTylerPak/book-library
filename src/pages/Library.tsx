import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MoreVertical, Plus, ScanBarcode, Search, SlidersHorizontal, X } from 'lucide-react'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BookRow } from '@/components/BookRow'
import { LetterIndex } from '@/components/LetterIndex'
import { Menu } from '@/components/Menu'
import { SplitView } from '@/components/SplitView'
import { SeriesFolders } from '@/components/SeriesFolders'
import { ViewOptions } from '@/components/ViewOptions'
import { useBooks } from '@/hooks/useBooks'
import { useBookLink } from '@/hooks/useDesktop'
import { useElementHeight } from '@/hooks/useElementHeight'
import { useLibraryView } from '@/hooks/useLibraryView'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { useCanWrite } from '@/hooks/useOnline'
import { useSession } from '@/hooks/useSession'
import { applyFilters, buildSections, buildSeriesSections, isFiltered } from '@/lib/library'
import { supabase } from '@/lib/supabase'
import { normalizeIsbn } from '@/lib/bookForm'

const BarcodeScanner = lazy(() => import('@/components/BarcodeScanner'))

export default function Library() {
  const { data: books, error, isPending } = useBooks()
  const { session } = useSession()
  const canWrite = useCanWrite()
  const navigate = useNavigate()
  const { linkTo } = useBookLink()
  const [view, setView] = useLibraryView()
  const [searchOpen, setSearchOpen] = useState(view.q !== '')
  const [optionsOpen, setOptionsOpen] = useState(false)

  const headerRef = useRef<HTMLElement>(null)
  const headerHeight = useElementHeight(headerRef)
  useScrollMemory('library', !!books)

  const filtered = useMemo(() => applyFilters(books ?? [], view), [books, view])
  const bySeries = view.group === 'series'
  const sections = useMemo(() => (bySeries ? [] : buildSections(filtered, view.sort)), [bySeries, filtered, view.sort])
  const seriesSections = useMemo(() => (bySeries ? buildSeriesSections(filtered) : []), [bySeries, filtered])
  const seriesCount = seriesSections.reduce((n, s) => n + s.groups.length, 0)
  const showIndex = bySeries || view.sort === 'title' || view.sort === 'author'
  const indexLetters = bySeries ? seriesSections.map((s) => s.key) : sections.map((s) => s.key)

  const jumpTo = (key: string) => {
    const el = document.getElementById(`section-${key}`)
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - headerHeight })
  }

  // Scanning a book in a store: open it if it's in the library, otherwise search for its ISBN,
  // which shows "not in your library" (with Add when signed in). Works offline from the saved copy.
  const [scanning, setScanning] = useState(false)
  const onScanned = (isbn: string) => {
    setScanning(false)
    const owned = books?.find((b) => b.isbn === isbn)
    if (owned) {
      const link = linkTo(owned.id)
      return navigate(link.to, { replace: link.replace })
    }
    setSearchOpen(true)
    setView({ q: isbn })
  }

  const toggleSearch = () => {
    if (searchOpen) setView({ q: '' })
    setSearchOpen(!searchOpen)
  }

  return (
    <SplitView>
      <AppHeader
        ref={headerRef}
        title="Book Library"
        right={
          <>
            <HeaderButton label="Scan barcode" onClick={() => setScanning(true)}>
              <ScanBarcode className="size-5" />
            </HeaderButton>
            <HeaderButton label="Search" active={searchOpen} onClick={toggleSearch}>
              <Search className="size-5" />
            </HeaderButton>
            <HeaderButton label="Sort and filter" active={optionsOpen} onClick={() => setOptionsOpen(!optionsOpen)}>
              <SlidersHorizontal className="size-5" />
              {isFiltered(view) && (
                <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-amber-400" aria-hidden />
              )}
            </HeaderButton>
            <Menu
              label="Menu"
              icon={<MoreVertical className="size-5" />}
              triggerClassName="grid size-10 place-items-center rounded-full hover:bg-white/10 active:bg-white/20"
              items={[
                { label: `Signed in as ${session?.user.email ?? ''}`, note: true },
                { label: 'Sign out', onSelect: () => supabase.auth.signOut() },
              ]}
            />
          </>
        }
      >
        {searchOpen && (
          <div className="bg-header px-3 pb-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                autoFocus
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                placeholder="Title, author, series or ISBN"
                value={view.q}
                onChange={(e) => setView({ q: e.target.value })}
                className="h-9 w-full rounded-md bg-background pl-8 pr-8 text-base text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
              />
              {view.q && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setView({ q: '' })}
                  className="absolute right-1 top-1/2 grid size-7 -translate-y-1/2 place-items-center text-muted-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>
        )}
        {optionsOpen && <ViewOptions view={view} onChange={setView} />}
        {books && (
          <div className="border-b bg-background/95 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            {bySeries ? (
              `${seriesCount} series`
            ) : (
              <>
                {filtered.length} {filtered.length === 1 ? 'book' : 'books'}
                {filtered.length !== books.length && ` of ${books.length}`}
              </>
            )}
          </div>
        )}
      </AppHeader>

      <main className="pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {isPending && <p className="p-4 text-muted-foreground">Loading…</p>}
        {error && !books && <p className="p-4 text-destructive">Could not load books: {error.message}</p>}
        {books && books.length === 0 && <p className="p-4 text-muted-foreground">No books yet.</p>}
        {books && books.length > 0 && filtered.length === 0 && <NoMatch q={view.q} canWrite={canWrite} />}

        {bySeries && filtered.length > 0 && (
          <SeriesFolders
            sections={seriesSections}
            allCount={filtered.length}
            noneCount={filtered.filter((b) => b.series_id === null).length}
            top={headerHeight}
            onShowAll={() => setView({ group: 'none' })}
          />
        )}

        {sections.map((section) => (
          <section key={section.key} id={`section-${section.key}`} aria-label={section.label || undefined}>
            {section.label && (
              <h2
                style={{ top: headerHeight }}
                className="sticky z-10 border-b bg-muted px-3 py-0.5 text-sm font-bold text-primary"
              >
                {section.label}
              </h2>
            )}
            <ul className="divide-y">
              {section.books.map((book) => (
                <li key={book.id}>
                  <BookRow book={book} className={showIndex ? 'pr-8' : undefined} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      {showIndex && (
        <LetterIndex letters={indexLetters} top={headerHeight} onSelect={jumpTo} />
      )}

      {scanning && (
        <Suspense fallback={<div className="fixed inset-0 z-50 bg-black" />}>
          <BarcodeScanner onDetected={onScanned} onClose={() => setScanning(false)} />
        </Suspense>
      )}

      {canWrite && (
        <Link
          to="/book/new"
          aria-label="Add book"
          className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-[max(2.5rem,calc((100vw_-_600px)/2_+_2.5rem))] z-20 lg:right-auto lg:left-[calc(var(--list-right)-6rem)] grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg active:scale-95"
        >
          <Plus className="size-7" />
        </Link>
      )}
    </SplitView>
  )
}

/** Empty result. For a full ISBN (typed or scanned) say plainly it isn't owned, and offer to add it. */
function NoMatch({ q, canWrite }: { q: string; canWrite: boolean }) {
  const isbn = normalizeIsbn(q)
  if (!isbn || !/^\d{13}$/.test(isbn)) return <p className="p-4 text-muted-foreground">No books match.</p>
  return (
    <div className="flex flex-col items-start gap-3 p-4">
      <p>
        <strong>Not in your library.</strong>{' '}
        <span className="text-muted-foreground tabular-nums">ISBN {isbn}</span>
      </p>
      {canWrite && (
        <Link
          to={`/book/new?isbn=${isbn}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-md bg-primary px-4 font-medium text-primary-foreground"
        >
          <Plus className="size-4" />
          Look it up and add
        </Link>
      )}
    </div>
  )
}
