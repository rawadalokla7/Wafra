import { useCopy } from './hooks/useCopy'
import { useEffect, useState, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Landing, Page } from './pages/Welcome'
import { pref, remember } from './lib/storage'
const Dashboard = lazy(() => import('./pages/Workspace'))
const Account = lazy(() => import('./pages/Account'))
export default function App() {
  const { ar, l } = useCopy()
  const [dark, setDark] = useState(
    () => pref('scheme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') === 'dark',
  )
  useEffect(() => {
    const root = document.documentElement
    root.dir = ar ? 'rtl' : 'ltr'
    root.lang = ar ? 'ar' : 'en'
    remember('lang', root.lang)
    document.title = ar ? 'وفرة | إدارة الأموال الشخصية' : 'Wafra | Personal finance'
  }, [ar])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    remember('scheme', dark ? 'dark' : 'light')
  }, [dark])
  const props = { dark, onToggleDark: () => setDark((x) => !x) }
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense
        fallback={
          <p className="loading" role="status">
            {l('جارٍ التحميل…', 'Loading…')}
          </p>
        }
      >
        <Routes>
          <Route path="/" element={<Landing {...props} />} />
          {['about', 'terms', 'privacy', 'contact'].map((page) => (
            <Route key={page} path={'/' + page} element={<Page {...props} page={page} />} />
          ))}
          <Route path="/dashboard" element={<Dashboard {...props} />} />
          {['login', 'signup', 'forgot-password', 'reset-password', 'account'].map((page) => (
            <Route
              key={page}
              path={'/' + page}
              element={
                import.meta.env.VITE_ENABLE_CLOUD === 'true' ? (
                  <Account {...props} page={page} />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
