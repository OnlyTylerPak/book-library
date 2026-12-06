import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import BookDetail from '@/pages/BookDetail'
import Library from '@/pages/Library'
import SeriesPage from '@/pages/SeriesPage'

// HashRouter: GitHub Pages has no server-side routing, so /#/book/12 avoids 404s on refresh.
export default function App() {
  return (
    <HashRouter>
      <div className="mx-auto min-h-dvh max-w-[600px] bg-background sm:border-x">
        <Routes>
          <Route path="/" element={<Library />} />
          <Route path="/book/:id" element={<BookDetail />} />
          <Route path="/series/:id" element={<SeriesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </HashRouter>
  )
}
