import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CoverMaintenance } from '@/components/CoverMaintenance'
import { RequireAuth } from '@/components/RequireAuth'
import BookDetail from '@/pages/BookDetail'
import Library from '@/pages/Library'
import SeriesPage from '@/pages/SeriesPage'

// Only needed for editing; loaded on first use (and precached by the service worker for offline).
const AddBook = lazy(() => import('@/pages/AddBook'))
const BookForm = lazy(() => import('@/pages/BookForm'))
const Login = lazy(() => import('@/pages/Login'))

// HashRouter: GitHub Pages has no server-side routing, so /#/book/12 avoids 404s on refresh.
export default function App() {
  return (
    <HashRouter>
      <CoverMaintenance />
      <div className="mx-auto min-h-dvh max-w-[600px] bg-background sm:border-x">
        <Suspense>
          <Routes>
            <Route path="/" element={<Library />} />
            <Route path="/book/new" element={<RequireAuth><AddBook /></RequireAuth>} />
            <Route path="/book/:id" element={<BookDetail />} />
            <Route path="/book/:id/edit" element={<RequireAuth><BookForm /></RequireAuth>} />
            <Route path="/series/:id" element={<SeriesPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
    </HashRouter>
  )
}
