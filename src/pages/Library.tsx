import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MoreVertical, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { AppHeader, HeaderButton } from '@/components/AppHeader'
import { BookRow } from '@/components/BookRow'
import { LetterIndex } from '@/components/LetterIndex'
import { Menu } from '@/components/Menu'
import { ViewOptions } from '@/components/ViewOptions'
import { useBooks } from '@/hooks/useBooks'
import { useElementHeight } from '@/hooks/useElementHeight'
import { useLibraryView } from '@/hooks/useLibraryView'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { useCanWrite } from '@/hooks/useOnline'
import { useSession } from '@/hooks/useSession'
import { applyFilters, buildSections, isFiltered } from '@/lib/library'
import { supabase } from '@/lib/supabase'

export default function Library() {
  const { data: books, error, isPending } = useBooks()
  const { session } = useSession()
  const canWrite = useCanWrite()
  const navigate = useNavigate()
  const [view, setView] = useLibraryView()
  const [searchOpen, setSearchOpen] = useState(view.q !== '')
  const [optionsOpen, setOptionsOpen] = useState(false)

  const headerRef = useRef<HTMLElement>(null)
  const headerHeight = useElementHeight(headerRef)
  useScrollMemory('library', !!books)

  const filtered = useMemo(() => applyFilters(books ?? [], view), [books, view])
  const sections = useMemo(() => buildSections(filtered, view.sort), [filtered, view.sort])
  const showIndex = view.sort === 'title' || view.sort === 'author'

  const jumpTo = (key: string) => {
    const el = document.getElementById(`section-${key}`)
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - headerHeight })
  }

  const toggleSearch = () => {
    if (searchOpen) setView({ q: '' })
    setSearchOpen(!searchOpen)
  }

  return (
    <>
      <AppHeader
        ref={headerRef}
        title="Book Library"
        right={
          <>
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
              items={
                session
                  ? [
                      { label: `Signed in as ${session.user.email}`, note: true },
                      { label: 'Sign out', onSelect: () => supabase.auth.signOut() },
                    ]
                  : [{ label: 'Sign in to edit', onSelect: () => navigate('/login') }]
              }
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
            {filtered.length} {filtered.length === 1 ? 'book' : 'books'}
            {filtered.length !== books.length && ` of ${books.length}`}
          </div>
        )}
      </AppHeader>

      <main className="pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {isPending && <p className="p-4 text-muted-foreground">Loading…</p>}
        {error && !books && <p className="p-4 text-destructive">Could not load books: {error.message}</p>}
        {books && books.length === 0 && <p className="p-4 text-muted-foreground">No books yet.</p>}
        {books && books.length > 0 && filtered.length === 0 && (
          <p className="p-4 text-muted-foreground">No books match.</p>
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
        <LetterIndex letters={sections.map((s) => s.key)} top={headerHeight} onSelect={jumpTo} />
      )}

      {canWrite && (
        <Link
          to="/book/new"
          aria-label="Add book"
          className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-[max(2.5rem,calc((100vw_-_600px)/2_+_2.5rem))] z-20 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg active:scale-95"
        >
          <Plus className="size-7" />
        </Link>
      )}
    </>
  )
}
