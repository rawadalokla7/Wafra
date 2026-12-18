import { useCopy } from '../hooks/useCopy'
import { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { useAuth } from '../context/useAuth'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { Login } from './Login'
import { Signup } from './Signup'
import { ForgotPassword } from './ForgotPassword'
import { ResetPassword } from './ResetPassword'
import Workspace from './Workspace'
import { type ThemeProps } from '../components/Brand'
export default function Account({ page, ...props }: ThemeProps & { page: string }) {
  if (!isSupabaseConfigured) return <Navigate to="/dashboard" replace />
  return (
    <AuthProvider>
      {page === 'account' ? (
        <Gate {...props} />
      ) : page === 'login' ? (
        <Login {...props} />
      ) : page === 'signup' ? (
        <Signup {...props} />
      ) : page === 'forgot-password' ? (
        <ForgotPassword {...props} />
      ) : (
        <ResetPassword {...props} />
      )}
    </AuthProvider>
  )
}
function Gate(p: ThemeProps) {
  const { user, loading, signOut } = useAuth()
  if (loading) return <p role="status">…</p>
  return user ? <Verify {...p} id={user.id} key={user.id} exit={signOut} /> : <Navigate to="/login" replace />
}
function Verify({ id, exit, ...p }: ThemeProps & { id: string; exit: () => Promise<void> }) {
  const { l } = useCopy()
  const [factor, set] = useState(''),
    [code, change] = useState(''),
    [ready, allow] = useState(false),
    [error, fail] = useState(false),
    [busy, wait] = useState(false)
  useEffect(() => {
    let on = true
    async function check() {
      const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      if (!on) return
      if (error || !data?.currentLevel) return fail(true)
      if (data.currentLevel === 'aal2' || data.nextLevel !== 'aal2') return allow(true)
      const res = await supabase.auth.mfa.listFactors()
      if (on) {
        const f = res.data?.totp[0]
        if (f) set(f.id)
        else fail(true)
      }
    }
    check().catch(() => fail(true))
    return () => {
      on = false
    }
  }, [])
  if (ready) return <Workspace {...p} cloudId={id} exit={exit} />
  return (
    <main className="paper gate">
      <h1>{l('التحقق من الحساب', 'Verify your account')}</h1>
      {factor && (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            wait(true)
            try {
              const res = await supabase.auth.mfa.challengeAndVerify({ factorId: factor, code })
              if (!res.error) allow(true)
              else fail(true)
            } catch {
              fail(true)
            } finally {
              wait(false)
            }
          }}
        >
          <label>
            {l('رمز تطبيق المصادقة', 'Authenticator code')}
            <input
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              required
              value={code}
              onChange={(e) => change(e.target.value)}
            />
          </label>
          <button className="primary" disabled={busy}>
            {l('تأكيد', 'Verify')}
          </button>
        </form>
      )}
      {error && <p role="alert">{l('تعذر التحقق', 'Verification failed')}</p>}
      <button onClick={exit}>{l('خروج', 'Sign out')}</button>
    </main>
  )
}
