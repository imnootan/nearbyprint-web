import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import CustomerUploadPortal from './CustomerUploadPortal'
import AdminPanel from './AdminPanel'
import AdminRoute from './components/AdminRoute'
import { LogoLoader } from './components/LogoLoader'
import './index.css'

// Lazy-load marketing, tools, and content pages so /upload stays ultra-fast
const HomePage = lazy(() => import('./pages/HomePage'))
const ToolsPage = lazy(() => import('./pages/ToolsPage'))
const DownloadPage = lazy(() => import('./pages/DownloadPage'))
const GuidesPage = lazy(() => import('./pages/GuidesPage'))
const HelpPage = lazy(() => import('./pages/HelpPage'))
const LegalPage = lazy(() => import('./pages/LegalPage'))

function PageFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <LogoLoader
        size={140}
        label="Loading NearbyPrint…"
        labelClassName="text-xs font-semibold tracking-wider uppercase text-slate-500"
      />
    </div>
  )
}

function RootRouter() {
  const [currentPath, setCurrentPath] = React.useState(() => {
    return window.location.pathname + window.location.search + window.location.hash
  })

  React.useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname + window.location.search + window.location.hash)
    }
    window.addEventListener('popstate', handleLocationChange)
    window.addEventListener('hashchange', handleLocationChange)
    return () => {
      window.removeEventListener('popstate', handleLocationChange)
      window.removeEventListener('hashchange', handleLocationChange)
    }
  }, [])

  const pathname = window.location.pathname.toLowerCase()
  const lower = currentPath.toLowerCase()
  const isTauri =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)

  // Super Admin route (/admin)
  if (pathname.startsWith('/admin') || lower.includes('#/admin')) {
    return (
      <AdminRoute>
        <AdminPanel />
      </AdminRoute>
    )
  }

  // Shop Owner Web Panel (/shop-panel), explicit dashboard mode, or OAuth callback (#access_token / ?code)
  const searchParams = new URLSearchParams(window.location.search)
  const hasAuthCallback =
    lower.includes('access_token=') ||
    lower.includes('refresh_token=') ||
    searchParams.has('code')

  if (
    pathname.startsWith('/shop-panel') ||
    lower.includes('#dashboard') ||
    lower.includes('mode=dashboard') ||
    hasAuthCallback
  ) {
    return <App />
  }

  // Customer QR Upload Portal routes (/upload, /portal, /shop, ?shop=..., preview)
  const hasShopQuery = new URLSearchParams(window.location.search).has('shop')
  const isCustomerRoute =
    pathname.startsWith('/upload') ||
    pathname.startsWith('/portal') ||
    pathname.startsWith('/shop') ||
    lower.includes('preview-portal') ||
    lower.includes('preview-upload') ||
    lower.includes('#portal') ||
    hasShopQuery

  if (isCustomerRoute) {
    return <CustomerUploadPortal />
  }

  // In Tauri Desktop App, default is the Shopkeeper Dashboard
  if (isTauri) {
    return <App />
  }

  // Web Marketing, Tools & Content Routes (nearbyprint.in)
  return (
    <Suspense fallback={<PageFallback />}>
      {pathname.startsWith('/tools') ? (
        <ToolsPage />
      ) : pathname.startsWith('/download') ? (
        <DownloadPage />
      ) : pathname.startsWith('/guides') ? (
        <GuidesPage />
      ) : pathname.startsWith('/help') ? (
        <HelpPage />
      ) : pathname.startsWith('/privacy-policy') ? (
        <LegalPage type="privacy" />
      ) : pathname.startsWith('/terms') ? (
        <LegalPage type="terms" />
      ) : pathname.startsWith('/about') ? (
        <LegalPage type="about" />
      ) : (
        <HomePage />
      )}
    </Suspense>
  )
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <RootRouter />
  </React.StrictMode>,
)
