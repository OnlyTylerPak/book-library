import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MoreVertical, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BookRow } from '@/components/BookRow'
import { Bookshelf } from '@/components/Bookshelf'
import { LetterIndex } from '@/components/LetterIndex'
import { Menu } from '@/components/Menu'
import { SplitView } from '@/components/SplitView'
import { RefreshButton } from '@/components/RefreshButton'
import { SeriesContents } from '@/components/SeriesContents'
import { SeriesFolders } from '@/components/SeriesFolders'
import { SeriesSidebar, type Folder } from '@/components/SeriesSidebar'
import { ViewOptions } from '@/components/ViewOptions'
import { useBooks, useSeriesList } from '@/hooks/useBooks'
import { seriesProgress } from '@/lib/seriesProgress'
import { useIsDesktop } from '@/hooks/useDesktop'
import { useElementHeight } from '@/hooks/useElementHeight'
import { useLibraryView } from '@/hooks/useLibraryView'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { useCanWrite } from '@/hooks/useOnline'
import { useSession } from '@/hooks/useSession'
import { applyFilters, booksInSeries, buildSections, buildSeriesSections, isFiltered } from '@/lib/library'
import { supabase } from '@/lib/supabase'
import { normalizeIsbn } from '@/lib/bookForm'
import { versionLabel } from '@/lib/version'

export default function Library() {
  const { data: books, error, isPending } = useBooks()
  const { data: allSeries } = useSeriesList()
  const { session } = useSession()
  const canWrite = useCanWrite()
  const [view, setView] = useLibraryView()
  const [searchOpen, setSearchOpen] = useState(view.q !== '')
  const [optionsOpen, setOptionsOpen] = useState(false)

  const headerRef = useRef<HTMLElement>(null)
  const headerHeight = useElementHeight(headerRef)
  useScrollMemory('library', !!books)

  const filtered = useMemo(() => applyFilters(books ?? [], view), [books, view])
  const bySeries = view.group === 'series'
  const shelf = view.layout === 'shelf'
  // Desktop + group by series: CLZ-style browser, a folder sidebar beside the open folder's books.
  const browse = useIsDesktop() && bySeries
  const [params, setParams] = useSearchParams()
  const folderParam = params.get('folder')
  const folder: Folder = folderParam === 'none' ? 'none' : Number(folderParam) || 'all'
  const setFolder = (f: Folder) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (f === 'all') next.delete('folder')
        else next.set('folder', String(f))
        return next
      },
      { replace: true },
    )
    window.scrollTo(0, 0)
  }

  // Books by A–Z section: ungrouped, or the [All Books] folder of the desktop browser.
  const showSections = !bySeries || (browse && folder === 'all')
  const sections = useMemo(() => (showSections ? buildSections(filtered, view.sort) : []), [showSections, filtered, view.sort])
  const seriesSections = useMemo(() => (bySeries ? buildSeriesSections(filtered) : []), [bySeries, filtered])
  const seriesCount = seriesSections.reduce((n, s) => n + s.groups.length, 0)
  const folderList = bySeries && !browse
  const showIndex = folderList || (showSections && (view.sort === 'title' || view.sort === 'author'))
  const indexLetters = folderList ? seriesSections.map((s) => s.key) : sections.map((s) => s.key)
  const progressFor = (id: number) => {
    const total = allSeries?.find((s) => s.id === id)?.total_books
    return total && books ? seriesProgress(books, id, total) : null
  }

  const jumpTo = (key: string) => {
    const el = document.getElementById(`section-${key}`)
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - headerHeight })
  }

  const toggleSearch = () => {
    if (searchOpen) setView({ q: '' })
    setSearchOpen(!searchOpen)
  }

  const booksView = (
    <>
      {shelf && sections.length > 0 && (
        <Bookshelf
          books={sections.flatMap((s) => s.books)}
          anchors={new Map(sections.map((s) => [s.books[0].id, `section-${s.key}`]))}
          className={showIndex ? 'pr-7' : undefined}
        />
      )}

      {!shelf &&
        sections.map((section) => (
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
    </>
  )

  return (
    <SplitView wide={shelf || browse}>
      <AppHeader
        ref={headerRef}
        title="Book Library"
        right={
          <>
            <RefreshButton />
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
                { label: `Version ${versionLabel}`, note: true },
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

      <main className={shelf ? undefined : 'pb-[calc(6rem+env(safe-area-inset-bottom))]'}>
        {isPending && <p className="p-4 text-muted-foreground">Loading…</p>}
        {error && !books && <p className="p-4 text-destructive">Could not load books: {error.message}</p>}
        {books && books.length === 0 && <p className="p-4 text-muted-foreground">No books yet.</p>}
        {books && books.length > 0 && filtered.length === 0 && <NoMatch q={view.q} canWrite={canWrite} />}

        {folderList && filtered.length > 0 && (
          <SeriesFolders
            sections={seriesSections}
            allCount={filtered.length}
            noneCount={filtered.filter((b) => b.series_id === null).length}
            top={headerHeight}
            onShowAll={() => setView({ group: 'none' })}
            progressFor={progressFor}
          />
        )}

        {browse && filtered.length > 0 && (
          <div className="flex items-start">
            <SeriesSidebar
              sections={seriesSections}
              allCount={filtered.length}
              noneCount={filtered.filter((b) => b.series_id === null).length}
              selected={folder}
              onSelect={setFolder}
              progressFor={progressFor}
              top={headerHeight}
            />
            <div className="min-w-0 flex-1">
              {folder === 'all' ? (
                booksView
              ) : (
                <SeriesContents
                  seriesId={folder === 'none' ? null : folder}
                  {...booksInSeries(filtered, folder === 'none' ? null : folder)}
                  shelf={shelf}
                />
              )}
            </div>
          </div>
        )}

        {!bySeries && booksView}

      </main>

      {showIndex && (
        <LetterIndex letters={indexLetters} top={headerHeight} onSelect={jumpTo} />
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
