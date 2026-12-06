import { useEffect, useMemo, useState } from 'react'
import {
  ShieldCheck, Store, Printer, Activity, Calendar, Lock, LogOut,
  RefreshCw, Search, AlertTriangle, BarChart3, ArrowUpDown, ArrowUp, ArrowDown, Trophy,
  Heart, Trash2, UserPlus
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip
} from 'recharts'
import type { User } from '@supabase/supabase-js'
import { supabase, isShopLive, SupporterRecord } from './supabaseClient'
import { isAdminEmail } from './config/siteConfig'
import { LogoLoader } from './components/LogoLoader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

function isSuperAdminUser(user: User | null | undefined): boolean {
  return Boolean(user && isAdminEmail(user.email))
}

type AdminShopRow = {
  id?: string
  shop_unique_id: string
  shop_name: string
  owner_name?: string
  last_active_at?: string | null
  created_at?: string
}

// Strict privacy: never query file_url or customer_name in Admin Panel
type AdminJobMeta = {
  id: string
  shop_unique_id: string
  status: string
  created_at?: string
}

export default function AdminPanel() {
  const [authLoading, setAuthLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [emailInput, setEmailInput] = useState('')
  const [passwordInput, setPasswordInput] = useState('')
  const [authError, setAuthError] = useState('')
  const [isSigningIn, setIsSigningIn] = useState(false)

  const [shops, setShops] = useState<AdminShopRow[]>([])
  const [jobs, setJobs] = useState<AdminJobMeta[]>([])
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [dataError, setDataError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  // Supporters Management
  const [supporters, setSupporters] = useState<SupporterRecord[]>([])
  const [supporterName, setSupporterName] = useState('')
  const [supporterShopCity, setSupporterShopCity] = useState('')
  const [isSavingSupporter, setIsSavingSupporter] = useState(false)
  const [supporterError, setSupporterError] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline'>('all')
  const [sortBy, setSortBy] = useState<'shop_name' | 'live' | 'todayPrints' | 'totalPrints'>('totalPrints')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setCurrentUser(data.session?.user ?? null)
      setAuthLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ?? null)
      setAuthLoading(false)
    })

    return () => {
      sub.subscription.unsubscribe()
    }
  }, [])

  const userEmail = currentUser?.email?.toLowerCase() || null
  const isAuthorizedAdmin = isSuperAdminUser(currentUser)

  const fetchAdminData = async () => {
    if (!isAuthorizedAdmin) return
    setIsLoadingData(true)
    setDataError('')
    try {
      const [shopsRes, jobsRes] = await Promise.all([
        supabase
          .from('shops')
          .select('id, shop_unique_id, shop_name, owner_name, last_active_at, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('print_jobs')
          .select('id, shop_unique_id, status, created_at')
          .order('created_at', { ascending: false })
          .limit(5000),
      ])

      if (shopsRes.error) {
        // Fallback if last_active_at column hasn't been added yet
        const fallbackShops = await supabase
          .from('shops')
          .select('id, shop_unique_id, shop_name, owner_name, created_at')
          .order('created_at', { ascending: false })
        if (fallbackShops.error) throw fallbackShops.error
        setShops((fallbackShops.data || []) as AdminShopRow[])
      } else {
        setShops((shopsRes.data || []) as AdminShopRow[])
      }

      if (jobsRes.error) throw jobsRes.error
      setJobs((jobsRes.data || []) as AdminJobMeta[])

      const { data: supData } = await supabase
        .from('supporters')
        .select('id, name, shop_or_city, created_at')
        .order('created_at', { ascending: false })
      if (supData) setSupporters(supData as SupporterRecord[])
    } catch (err: unknown) {
      console.error('Admin fetch error:', err)
      setDataError(err instanceof Error ? err.message : String(err))
    } finally {
      setIsLoadingData(false)
    }
  }

  useEffect(() => {
    if (isAuthorizedAdmin) {
      fetchAdminData()
      const interval = setInterval(fetchAdminData, 30_000)
      return () => clearInterval(interval)
    }
  }, [isAuthorizedAdmin])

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
      if (!isSuperAdminUser(data.user)) {
        await supabase.auth.signOut()
        setCurrentUser(null)
        setPasswordInput('')
        setAuthError('Access Denied: You do not have Super Admin privileges.')
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setIsSigningIn(false)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setCurrentUser(null)
    setPasswordInput('')
  }

  const handleAddSupporter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supporterName.trim() || isSavingSupporter) return
    setSupporterError('')
    setIsSavingSupporter(true)
    try {
      const { data, error } = await supabase
        .from('supporters')
        .insert([
          {
            name: supporterName.trim(),
            shop_or_city: supporterShopCity.trim() || null,
          },
        ])
        .select('id, name, shop_or_city, created_at')
        .single()
      if (error) throw error
      if (data) {
        setSupporters(prev => [data as SupporterRecord, ...prev])
      }
      setSupporterName('')
      setSupporterShopCity('')
    } catch (err: unknown) {
      setSupporterError(err instanceof Error ? err.message : 'Failed to add supporter')
    } finally {
      setIsSavingSupporter(false)
    }
  }

  const handleDeleteSupporter = async (id: string) => {
    setSupporterError('')
    try {
      const { error } = await supabase.from('supporters').delete().eq('id', id)
      if (error) throw error
      setSupporters(prev => prev.filter(s => s.id !== id))
    } catch (err: unknown) {
      setSupporterError(err instanceof Error ? err.message : 'Failed to delete supporter')
    }
  }

  // Compute KPIs, 7-Day Daily Volume, and Shop-wise Usage (counts only)
  const metrics = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()

    const printedJobs = jobs.filter(j => j.status === 'printed')
    const todaysPrints = printedJobs.filter(j => j.created_at && new Date(j.created_at).getTime() >= startOfToday).length
    const lifetimePrints = printedJobs.length
    const liveShopsCount = shops.filter(s => isShopLive(s.last_active_at)).length

    // Last 7 days daily volume
    const dailyMap = new Map<string, { date: string; prints: number; totalJobs: number }>()
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(now.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
      dailyMap.set(key, { date: label, prints: 0, totalJobs: 0 })
    }

    for (const j of jobs) {
      if (!j.created_at) continue
      const key = new Date(j.created_at).toISOString().slice(0, 10)
      const bucket = dailyMap.get(key)
      if (bucket) {
        bucket.totalJobs += 1
        if (j.status === 'printed') {
          bucket.prints += 1
        }
      }
    }

    const dailyChartData = Array.from(dailyMap.values())

    // Shop-wise counts
    const shopCounts = new Map<string, { today: number; total: number }>()
    for (const j of printedJobs) {
      const sid = (j.shop_unique_id || '').toLowerCase()
      if (!sid) continue
      const cur = shopCounts.get(sid) || { today: 0, total: 0 }
      cur.total += 1
      if (j.created_at && new Date(j.created_at).getTime() >= startOfToday) {
        cur.today += 1
      }
      shopCounts.set(sid, cur)
    }

    const shopRows = shops.map(s => {
      const sid = (s.shop_unique_id || '').toLowerCase()
      const counts = shopCounts.get(sid) || { today: 0, total: 0 }
      return {
        ...s,
        live: isShopLive(s.last_active_at),
        todayPrints: counts.today,
        totalPrints: counts.total,
      }
    })

    const topShops = [...shopRows]
      .sort((a, b) => b.totalPrints - a.totalPrints || b.todayPrints - a.todayPrints)
      .slice(0, 5)

    return {
      totalShops: shops.length,
      liveShopsCount,
      offlineShopsCount: shops.length - liveShopsCount,
      todaysPrints,
      lifetimePrints,
      dailyChartData,
      topShops,
      shopRows,
    }
  }, [shops, jobs])

  const handleSort = (column: 'shop_name' | 'live' | 'todayPrints' | 'totalPrints') => {
    if (sortBy === column) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(column)
      setSortDir(column === 'shop_name' ? 'asc' : 'desc')
    }
  }

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = metrics.shopRows.filter(s => {
      if (statusFilter === 'online' && !s.live) return false
      if (statusFilter === 'offline' && s.live) return false
      if (!q) return true
      return (
        s.shop_name?.toLowerCase().includes(q) ||
        s.shop_unique_id?.toLowerCase().includes(q) ||
        s.owner_name?.toLowerCase().includes(q)
      )
    })

    const dir = sortDir === 'asc' ? 1 : -1
    return [...list].sort((a, b) => {
      if (sortBy === 'shop_name') {
        return (a.shop_name || a.shop_unique_id).localeCompare(b.shop_name || b.shop_unique_id) * dir
      }
      if (sortBy === 'live') {
        if (a.live !== b.live) return (Number(a.live) - Number(b.live)) * dir
        return (b.todayPrints - a.todayPrints)
      }
      if (sortBy === 'todayPrints') {
        if (a.todayPrints !== b.todayPrints) return (a.todayPrints - b.todayPrints) * dir
        return (b.totalPrints - a.totalPrints)
      }
      if (a.totalPrints !== b.totalPrints) return (a.totalPrints - b.totalPrints) * dir
      return (b.todayPrints - a.todayPrints)
    })
  }, [metrics.shopRows, searchQuery, statusFilter, sortBy, sortDir])

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#090d16] flex flex-col items-center justify-center">
        <LogoLoader size={160} label="Verifying Admin Session…" />
      </div>
    )
  }

  if (!userEmail) {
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

  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-[#131b2e] border border-red-500/30 rounded-2xl p-6 text-center flex flex-col items-center gap-4">
          <div className="p-3 rounded-full bg-red-500/15 text-red-400">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-base font-bold text-red-400">Access Denied</h2>
            <p className="text-xs text-slate-400 mt-1">
              Signed in as <span className="font-mono text-slate-200">{userEmail}</span>. Only the authorized Super Admin can view this panel.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleSignOut} className="gap-2 text-xs">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#131b2e]/90 backdrop-blur-md border-b border-[#1e293b] px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight">NearbyPrint Super Admin</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> Privacy-First
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Counts &amp; shop metadata only — zero document access</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAdminData}
            disabled={isLoadingData}
            className="gap-1.5 text-xs h-8 bg-[#090d16] border-[#1e293b]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="gap-1.5 text-xs h-8 text-slate-400 hover:text-white"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full p-5 flex flex-col gap-6">
        {dataError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {/* Top KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#131b2e] border border-[#1e293b] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-slate-400">Total Registered Shops</span>
              <div className="text-2xl font-extrabold mt-1">{metrics.totalShops}</div>
            </div>
            <div className="p-3 rounded-xl bg-indigo-500/15 text-indigo-400">
              <Store className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-[#131b2e] border border-[#1e293b] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Active Shops
              </span>
              <div className="text-2xl font-extrabold text-emerald-400 mt-1">{metrics.liveShopsCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-[#131b2e] border border-[#1e293b] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-slate-400">Today&apos;s Prints</span>
              <div className="text-2xl font-extrabold text-sky-400 mt-1">{metrics.todaysPrints}</div>
            </div>
            <div className="p-3 rounded-xl bg-sky-500/15 text-sky-400">
              <Calendar className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-[#131b2e] border border-[#1e293b] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-slate-400">Lifetime Total Prints</span>
              <div className="text-2xl font-extrabold text-purple-400 mt-1">{metrics.lifetimePrints}</div>
            </div>
            <div className="p-3 rounded-xl bg-purple-500/15 text-purple-400">
              <Printer className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* Visual Analytics (Area Chart + Top Shops Leaderboard) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chart 1: Daily Print Volume */}
          <div className="lg:col-span-2 bg-[#131b2e] border border-[#1e293b] rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-400" />
                  Daily Print Volume (Last 7 Days)
                </h2>
                <p className="text-[11px] text-slate-400">Printed documents vs total submitted jobs</p>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.dailyChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPrints" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '10px', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="prints" name="Printed" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorPrints)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Panel 2: Top Active Shops Leaderboard (replaces Column Graph) */}
          <div className="bg-[#131b2e] border border-[#1e293b] rounded-2xl p-5 flex flex-col gap-3">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                Top Shops Leaderboard
              </h2>
              <p className="text-[11px] text-slate-400">Highest lifetime &amp; today&apos;s print volume</p>
            </div>
            <div className="flex flex-col gap-2.5 flex-1 justify-center">
              {metrics.topShops.length === 0 ? (
                <div className="text-xs text-slate-500 text-center py-8">No shop activity yet.</div>
              ) : (
                metrics.topShops.map((shop, idx) => (
                  <div
                    key={shop.shop_unique_id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#090d16]/80 border border-[#1e293b]/80"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        idx === 0
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${shop.live ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                          <span className="truncate">{shop.shop_name || shop.shop_unique_id}</span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 truncate">{shop.shop_unique_id}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-emerald-400">{shop.totalPrints}</div>
                      <div className="text-[10px] text-sky-400 font-medium">+{shop.todayPrints} today</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Shop-wise List */}
        <section className="bg-[#131b2e] border border-[#1e293b] rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">
                Registered Shops Directory
                <span className="ml-2 text-[11px] font-normal text-slate-400">
                  ({filteredShops.length} of {metrics.totalShops})
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">Click column headers or use filters to sort by prints or status</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {/* Status Filter Pills */}
              <div className="inline-flex items-center rounded-lg bg-[#090d16] border border-[#1e293b] p-0.5 text-[11px]">
                {([
                  { id: 'all', label: `All (${metrics.totalShops})` },
                  { id: 'online', label: `Online (${metrics.liveShopsCount})` },
                  { id: 'offline', label: `Offline (${metrics.offlineShopsCount})` },
                ] as const).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      statusFilter === tab.id
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Quick Sort Dropdown */}
              <select
                value={`${sortBy}:${sortDir}`}
                onChange={e => {
                  const [col, dir] = e.target.value.split(':') as [
                    'shop_name' | 'live' | 'todayPrints' | 'totalPrints',
                    'asc' | 'desc'
                  ]
                  setSortBy(col)
                  setSortDir(dir)
                }}
                aria-label="Sort shops"
                className="h-8 rounded-lg bg-[#090d16] border border-[#1e293b] px-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="totalPrints:desc">Sort: Total Prints (High → Low)</option>
                <option value="totalPrints:asc">Sort: Total Prints (Low → High)</option>
                <option value="todayPrints:desc">Sort: Today&apos;s Prints (High → Low)</option>
                <option value="todayPrints:asc">Sort: Today&apos;s Prints (Low → High)</option>
                <option value="live:desc">Sort: Status (Online First)</option>
                <option value="live:asc">Sort: Status (Offline First)</option>
                <option value="shop_name:asc">Sort: Shop Name (A → Z)</option>
                <option value="shop_name:desc">Sort: Shop Name (Z → A)</option>
              </select>

              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search shop name or ID..."
                  className="pl-8 bg-[#090d16] border-[#1e293b] text-xs h-8"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1e293b] text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('shop_name')}
                      className="inline-flex items-center gap-1 hover:text-slate-100 transition-colors uppercase"
                    >
                      <span>Shop Name</span>
                      {sortBy === 'shop_name' ? (
                        sortDir === 'asc' ? <ArrowUp className="w-3 h-3 text-indigo-400" /> : <ArrowDown className="w-3 h-3 text-indigo-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-50" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Shop ID</th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => handleSort('live')}
                      className="inline-flex items-center gap-1 hover:text-slate-100 transition-colors uppercase"
                    >
                      <span>Status</span>
                      {sortBy === 'live' ? (
                        sortDir === 'desc' ? <ArrowUp className="w-3 h-3 text-indigo-400" /> : <ArrowDown className="w-3 h-3 text-indigo-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-50" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('todayPrints')}
                      className="inline-flex items-center justify-end gap-1 hover:text-slate-100 transition-colors uppercase ml-auto"
                    >
                      <span>Today&apos;s Prints</span>
                      {sortBy === 'todayPrints' ? (
                        sortDir === 'asc' ? <ArrowUp className="w-3 h-3 text-indigo-400" /> : <ArrowDown className="w-3 h-3 text-indigo-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-50" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('totalPrints')}
                      className="inline-flex items-center justify-end gap-1 hover:text-slate-100 transition-colors uppercase ml-auto"
                    >
                      <span>Total Prints</span>
                      {sortBy === 'totalPrints' ? (
                        sortDir === 'asc' ? <ArrowUp className="w-3 h-3 text-indigo-400" /> : <ArrowDown className="w-3 h-3 text-indigo-400" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 opacity-50" />
                      )}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b]/60">
                {filteredShops.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No shops found.
                    </td>
                  </tr>
                ) : (
                  filteredShops.map(shop => (
                    <tr key={shop.shop_unique_id} className="hover:bg-[#090d16]/50 transition-colors">
                      <td className="py-3 px-3 font-semibold text-slate-100">
                        {shop.shop_name || 'Unnamed Shop'}
                        {shop.owner_name && (
                          <span className="block text-[10px] text-slate-400 font-normal">{shop.owner_name}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-indigo-400">{shop.shop_unique_id}</td>
                      <td className="py-3 px-3">
                        {shop.live ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Online
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-500/15 text-slate-400 border border-slate-500/20 text-[10px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                            Offline
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-sky-400">{shop.todayPrints}</td>
                      <td className="py-3 px-3 text-right font-bold text-emerald-400">{shop.totalPrints}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Manage Supporters Section */}
        <section className="bg-[#131b2e] border border-[#1e293b] rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
                Manage Supporters
              </h2>
              <p className="text-[11px] text-slate-400">
                Add donors verified in PhonePe Business to display live on /help and the Desktop App.
              </p>
            </div>
            <span className="text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2.5 py-0.5 rounded-full">
              {supporters.length} Total
            </span>
          </div>

          {supporterError && (
            <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
              {supporterError}
            </div>
          )}

          <form onSubmit={handleAddSupporter} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              required
              value={supporterName}
              onChange={e => setSupporterName(e.target.value)}
              placeholder="Donor Name (e.g. Amit Verma)"
              className="bg-[#090d16] border-[#1e293b] text-xs h-9"
            />
            <Input
              value={supporterShopCity}
              onChange={e => setSupporterShopCity(e.target.value)}
              placeholder="Shop / City (Optional)"
              className="bg-[#090d16] border-[#1e293b] text-xs h-9"
            />
            <Button
              type="submit"
              disabled={isSavingSupporter}
              className="h-9 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {isSavingSupporter ? 'Adding…' : 'Add Supporter'}
            </Button>
          </form>

          {supporters.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {supporters.map(s => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#1e293b] bg-[#090d16] px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100 truncate">{s.name}</div>
                    {s.shop_or_city && (
                      <div className="text-[11px] text-slate-400 truncate">{s.shop_or_city}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSupporter(s.id)}
                    title="Remove supporter"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
