import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { CoverMaintenance } from '@/components/CoverMaintenance'
import { LiveLibrary } from '@/components/LiveLibrary'
import { RequireAuth } from '@/components/RequireAuth'
import { useIsDesktop } from '@/hooks/useDesktop'
import { cn } from '@/lib/utils'
import BookDetail from '@/pages/BookDetail'
import Library from '@/pages/Library'
import AuthorPage from '@/pages/AuthorPage'
import SeriesPage from '@/pages/SeriesPage'

// Loaded on first use (and precached by the service worker for offline).
const AddBook = lazy(() => import('@/pages/AddBook'))
const BookForm = lazy(() => import('@/pages/BookForm'))
const Login = lazy(() => import('@/pages/Login'))

// HashRouter: GitHub Pages has no server-side routing, so /#/book/12 avoids 404s on refresh.
// The library is private: every screen except sign-in requires a session (the database's
// row-level security enforces the same; this just shows the sign-in screen instead of nothing).
export default function App() {
  return (
    <HashRouter>
      <Shell>
        <Suspense>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <RequireAuth>
                  <CoverMaintenance />
                  <LiveLibrary />
                  <Outlet />
                </RequireAuth>
              }
            >
              <Route path="/" element={<Library />} />
              <Route path="/book/new" element={<AddBook />} />
              <Route path="/book/:id" element={<BookRoute />} />
              <Route path="/book/:id/edit" element={<BookForm />} />
              <Route path="/series/:id" element={<SeriesPage />} />
              <Route path="/author/:name" element={<AuthorPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Shell>
    </HashRouter>
  )
}

/** Phone-width column; on desktop the library and series screens widen to the split view. */
function Shell({ children }: { children: ReactNode }) {
  const desktop = useIsDesktop()
  const { pathname } = useLocation()
  const wide = desktop && (pathname === '/' || pathname.startsWith('/series/') || pathname.startsWith('/author/'))
  return (
    <div className={cn('mx-auto min-h-dvh bg-background sm:border-x', wide ? 'max-w-none' : 'max-w-[600px]')}>
      {children}
    </div>
  )
}

/** /book/:id is its own screen on a phone; on desktop it opens beside the library instead. */
function BookRoute() {
  const desktop = useIsDesktop()
  const { id } = useParams()
  return desktop ? <Navigate to={`/?book=${id}`} replace /> : <BookDetail />
}
