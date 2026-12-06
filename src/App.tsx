import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { CoverMaintenance } from '@/components/CoverMaintenance'
import { RequireAuth } from '@/components/RequireAuth'
import BookDetail from '@/pages/BookDetail'
import Library from '@/pages/Library'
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
      <div className="mx-auto min-h-dvh max-w-[600px] bg-background sm:border-x">
        <Suspense>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <RequireAuth>
                  <CoverMaintenance />
                  <Outlet />
                </RequireAuth>
              }
            >
              <Route path="/" element={<Library />} />
              <Route path="/book/new" element={<AddBook />} />
              <Route path="/book/:id" element={<BookDetail />} />
              <Route path="/book/:id/edit" element={<BookForm />} />
              <Route path="/series/:id" element={<SeriesPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
    </HashRouter>
  )
}
