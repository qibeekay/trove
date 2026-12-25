import { lazy, Suspense, useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ToastHost } from './components/ToastHost'
import ClaimPage from './pages/ClaimPage'
import HomePage from './pages/HomePage'
import InboxPage from './pages/InboxPage'
import NotFoundPage from './pages/NotFoundPage'
import RecoverPage from './pages/RecoverPage'
import SentPage from './pages/SentPage'
import SharePage from './pages/SharePage'
import VisitorLinkPage from './pages/VisitorLinkPage'

const AdminPage = lazy(() => import('./pages/AdminPage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 15_000,
    },
  },
})

function ScrollReset() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ScrollReset />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/claim" element={<ClaimPage />} />
          <Route path="/recover" element={<RecoverPage />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/share" element={<SharePage />} />
          <Route
            path="/admin"
            element={
              <Suspense fallback={<div className="min-h-dvh bg-[#091316]" />}>
                <AdminPage />
              </Suspense>
            }
          />
          <Route path="/story" element={<Navigate to="/share" replace />} />
          <Route path="/:handle" element={<VisitorLinkPage mode="message" />} />
          <Route path="/:handle/send" element={<VisitorLinkPage mode="message" />} />
          <Route path="/:handle/mixtape" element={<VisitorLinkPage mode="mixtape" />} />
          <Route path="/:handle/sent" element={<SentPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <ToastHost />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
