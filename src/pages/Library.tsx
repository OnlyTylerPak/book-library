import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Heart, MoreVertical, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BookRow } from '@/components/BookRow'
import { Bookshelf } from '@/components/Bookshelf'
import { LetterIndex } from '@/components/LetterIndex'
import { Menu } from '@/components/Menu'
import { SplitView } from '@/components/SplitView'
import { RefreshButton } from '@/components/RefreshButton'
import { SeriesContents } from '@/components/SeriesContents'
import { AuthorContents } from '@/components/AuthorContents'
import { FolderList } from '@/components/FolderList'
import { FolderSidebar, type Folder } from '@/components/FolderSidebar'
import { GroupByMenu } from '@/components/GroupByMenu'
import { ViewOptions } from '@/components/ViewOptions'
import { useBooks, useSeriesList } from '@/hooks/useBooks'
import { seriesProgress } from '@/lib/seriesProgress'
import { useIsDesktop } from '@/hooks/useDesktop'
import { useElementHeight } from '@/hooks/useElementHeight'
import { useLibraryView } from '@/hooks/useLibraryView'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { useCanWrite } from '@/hooks/useOnline'
import { useSession } from '@/hooks/useSession'
import {
  applyFilters,
  booksByAuthor,
  booksInSeries,
  buildAuthorSections,
  buildSections,
  buildSeriesSections,
  isFiltered,
  type FolderGroup,
} from '@/lib/library'
import { authorPath } from '@/lib/routes'
import { supabase } from '@/lib/supabase'
import { normalizeIsbn } from '@/lib/bookForm'
import { versionLabel } from '@/lib/version'
import { cn } from '@/lib/utils'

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

  // The shelf shows what you own; wishlist books appear there only when viewing the wishlist.
  const shelfHidesWishlist = view.layout === 'shelf' && view.owned !== 'wishlist'
  const filtered = useMemo(
    () => applyFilters(books ?? [], view).filter((b) => b.owned || !shelfHidesWishlist),
    [books, view, shelfHidesWishlist],
  )
  const wishlist = view.owned === 'wishlist'
  const grouped = view.group !== 'none'
  const byAuthor = view.group === 'author'
  const shelf = view.layout === 'shelf'
  // Desktop with folders: CLZ-style browser, a folder sidebar beside the open folder's books.
  // On a phone the folders are a list, and each opens its series or author page.
  const browse = useIsDesktop() && grouped
  const folderList = grouped && !browse
  const [params, setParams] = useSearchParams()
  const folder: Folder = params.get('folder') || 'all'
  const setFolder = (f: Folder) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (f === 'all') next.delete('folder')
        else next.set('folder', f)
        return next
      },
      { replace: true },
    )
    window.scrollTo(0, 0)
  }
  const changeGroup = (group: typeof view.group) => {
    if (group !== view.group) setFolder('all')
    setView({ group })
  }

  // Books by A–Z section: without folders, or the [All Books] folder of the desktop browser.
  const showSections = !grouped || (browse && folder === 'all')
  const sections = useMemo(() => (showSections ? buildSections(filtered, view.sort) : []), [showSections, filtered, view.sort])
  const folderSections = useMemo(
    () => (byAuthor ? buildAuthorSections(filtered) : grouped ? buildSeriesSections(filtered) : []),
    [byAuthor, grouped, filtered],
  )
  const folderCount = folderSections.reduce((n, s) => n + s.groups.length, 0)
  const noneCount = filtered.filter((b) => (byAuthor ? !b.author?.trim() : b.series_id === null)).length
  const showIndex = folderList || (showSections && (view.sort === 'title' || view.sort === 'author'))
  const indexLetters = folderList ? folderSections.map((s) => s.key) : sections.map((s) => s.key)
  const progressFor = (g: FolderGroup) => {
    const total = g.seriesId ? allSeries?.find((s) => s.id === g.seriesId)?.total_books : null
    return total && books && g.seriesId ? seriesProgress(books, g.seriesId, total) : null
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

  // The desktop browser's open folder: a series (or books in none), or an author (or no author).
  const openFolder = () => {
    if (byAuthor) {
      const author = folder === 'none' ? null : folder.replace(/^a:/, '')
      const { books: list, name } = booksByAuthor(filtered, author)
      return <AuthorContents name={name} books={list} shelf={shelf} />
    }
    const seriesId = folder === 'none' ? null : Number(folder.replace(/^s:/, '')) || null
    return <SeriesContents seriesId={seriesId} {...booksInSeries(filtered, seriesId)} shelf={shelf} />
  }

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
          <div className="flex items-center gap-3 border-b bg-background/95 px-3 py-1.5 backdrop-blur">
            <GroupByMenu value={view.group} onChange={changeGroup} />
            <button
              type="button"
              aria-pressed={wishlist}
              onClick={() => setView({ owned: wishlist ? 'all' : 'wishlist' })}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold',
                wishlist ? 'bg-rose-500 text-white' : 'bg-muted hover:bg-muted/70',
              )}
            >
              <Heart className={cn('size-4', wishlist && 'fill-current')} />
              Wishlist
            </button>
            <span className="text-xs text-muted-foreground">
              {grouped ? (
                `${folderCount} ${byAuthor ? (folderCount === 1 ? 'author' : 'authors') : 'series'}`
              ) : (
                <>
                  {filtered.length} {filtered.length === 1 ? 'book' : 'books'}
                  {filtered.length !== books.length && ` of ${books.length}`}
                </>
              )}
            </span>
          </div>
        )}
      </AppHeader>

      <main className={shelf ? undefined : 'pb-[calc(6rem+env(safe-area-inset-bottom))]'}>
        {isPending && <p className="p-4 text-muted-foreground">Loading…</p>}
        {error && !books && <p className="p-4 text-destructive">Could not load books: {error.message}</p>}
        {books && books.length === 0 && <p className="p-4 text-muted-foreground">No books yet.</p>}
        {books && books.length > 0 && filtered.length === 0 && <NoMatch q={view.q} canWrite={canWrite} />}

        {folderList && filtered.length > 0 && (
          <FolderList
            sections={folderSections}
            allCount={filtered.length}
            noneCount={noneCount}
            noneHref={byAuthor ? authorPath(null) : '/series/none'}
            hrefFor={(g) => (g.seriesId ? `/series/${g.seriesId}` : authorPath(g.name))}
            top={headerHeight}
            onShowAll={() => changeGroup('none')}
            progressFor={progressFor}
          />
        )}

        {browse && filtered.length > 0 && (
          <div className="flex items-start">
            <FolderSidebar
              noun={byAuthor ? 'authors' : 'series'}
              sections={folderSections}
              allCount={filtered.length}
              noneCount={noneCount}
              selected={folder}
              onSelect={setFolder}
              progressFor={progressFor}
              top={headerHeight}
            />
            <div className="min-w-0 flex-1">{folder === 'all' ? booksView : openFolder()}</div>
          </div>
        )}

        {!grouped && booksView}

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
