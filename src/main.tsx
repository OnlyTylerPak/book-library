import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { onlineManager, QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { del, get, set } from 'idb-keyval'
import './index.css'
import App from './App.tsx'
// Registers the service worker and starts watching for new versions.
import './hooks/useAppUpdate'
import { SessionProvider } from './hooks/useSession'

// TanStack Query assumes it starts online; tell it the truth so a launch with no
// signal doesn't sit retrying the library fetch. It tracks changes from here on.
onlineManager.setOnline(navigator.onLine)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Keep the library in memory and on disk indefinitely: the saved copy is what
      // opens in a bookstore with no signal, however long since the last refresh.
      gcTime: Infinity,
      retry: 1,
    },
  },
})

// The query cache (the whole library) is saved to IndexedDB after each change and
// restored on launch, so the list appears instantly and works offline.
const persister = createAsyncStoragePersister({
  storage: { getItem: get, setItem: set, removeItem: del },
  key: 'book-library-cache',
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: Infinity,
        // Bump when the shape of cached data changes, so an old saved copy is discarded.
        buster: 'v1',
      }}
    >
      <SessionProvider>
        <App />
      </SessionProvider>
    </PersistQueryClientProvider>
  </StrictMode>,
)
