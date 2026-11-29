import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { ShieldCheck } from 'lucide-react'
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
