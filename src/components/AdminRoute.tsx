import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Loader2, ShieldCheck } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { isAdminEmail } from '../config/siteConfig'
import { Button } from './ui/button'
import { Input } from './ui/input'

type AdminRouteProps = {
  children: ReactNode
}

export default function AdminRoute({ children }: AdminRouteProps) {
  const [authLoading, setAuthLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [emailInput, setEmailInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [authError, setAuthError] = useState('')
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setAuthLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const isAuthorizedAdmin = Boolean(session?.user && isAdminEmail(session.user.email))

  // Immediately redirect any logged-in non-admin user to Home ('/') without flashing admin UI
  useEffect(() => {
    if (!authLoading && session?.user && !isAuthorizedAdmin) {
      window.location.replace('/')
    }
  }, [authLoading, session, isAuthorizedAdmin])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setIsSigningIn(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailInput.trim(),
        password: passwordInput,
      })
      if (error) throw error
      if (!isAdminEmail(data.user?.email)) {
        window.location.replace('/')
        return
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setIsSigningIn(false)
    }
  }

  const handleGoogleLogin = async () => {
    setAuthError('')
    setIsGoogleSigningIn(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/admin`,
        },
      })
      if (error) throw error
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed')
      setIsGoogleSigningIn(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#090d16] flex flex-col items-center justify-center gap-4">
        <div className="w-[84px] h-[84px] rounded-[20px] bg-white flex items-center justify-center shadow-2xl">
          <div className="loader"></div>
        </div>
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Verifying Admin Session…
        </span>
      </div>
    )
  }

  // Logged-in user who is NOT in ADMIN_EMAILS -> render nothing while redirecting to '/'
  if (session?.user && !isAuthorizedAdmin) {
    return null
  }

  // Not logged in -> show Admin Login screen
  if (!session?.user) {
    return (
      <div className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm bg-[#131b2e] border border-[#1e293b] rounded-2xl p-6 shadow-2xl flex flex-col gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold">NearbyPrint Super Admin</h1>
              <p className="text-xs text-slate-400">Privacy-First Analytics Console</p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
              {authError}
            </div>
          )}

          <Button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleSigningIn || isSigningIn}
            className="w-full h-10 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-semibold text-xs gap-2.5 shadow-sm"
          >
            {isGoogleSigningIn ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
            )}
            <span>{isGoogleSigningIn ? 'Redirecting to Google…' : 'Continue with Google'}</span>
          </Button>

          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-[#1e293b]" />
            <span className="px-2.5 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
              or
            </span>
            <div className="flex-grow border-t border-[#1e293b]" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-300">Admin Email</label>
            <Input
              type="email"
              required
              autoComplete="email"
              value={emailInput}
              onChange={e => setEmailInput(e.target.value)}
              placeholder="Enter admin email"
              className="bg-[#090d16] border-[#1e293b] text-xs"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-300">Password</label>
            <Input
              type="password"
              required
              autoComplete="current-password"
              value={passwordInput}
              onChange={e => setPasswordInput(e.target.value)}
              placeholder="Enter password"
              className="bg-[#090d16] border-[#1e293b] text-xs"
            />
          </div>

          <Button
            type="submit"
            disabled={isSigningIn}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 mt-1"
          >
            {isSigningIn ? 'Signing In…' : 'Sign In to Super Admin'}
          </Button>
        </form>
      </div>
    )
  }

  return <>{children}</>
}
