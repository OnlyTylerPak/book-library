import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@/components/RequireAuth'
import BookDetail from '@/pages/BookDetail'
import BookForm from '@/pages/BookForm'
import Library from '@/pages/Library'
import Login from '@/pages/Login'
import SeriesPage from '@/pages/SeriesPage'

// HashRouter: GitHub Pages has no server-side routing, so /#/book/12 avoids 404s on refresh.
export default function App() {
  return (
    <HashRouter>
      <div className="mx-auto min-h-dvh max-w-[600px] bg-background sm:border-x">
        <Routes>
          <Route path="/" element={<Library />} />
          <Route path="/book/new" element={<RequireAuth><BookForm /></RequireAuth>} />
          <Route path="/book/:id" element={<BookDetail />} />
          <Route path="/book/:id/edit" element={<RequireAuth><BookForm /></RequireAuth>} />
          <Route path="/series/:id" element={<SeriesPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </HashRouter>
  )
}
