const IPP_PORT = 8631

import { useState, useEffect, useRef } from 'react'
import {
  Printer, Settings, Wifi, FileText, Check, X, Moon, Sun,
  Copy, AlertTriangle, Loader2, FolderOpen, ChevronRight, RefreshCw, Plus, Send,
  QrCode, Globe, ShieldCheck, ShieldAlert, Network, HelpCircle, Palette, Monitor,
  Cloud, Store, ExternalLink, Volume2, Sparkles, CheckCircle2,
  Lock, LogOut, Mail, Phone, MessageSquare, Laptop, ArrowRightLeft,
  Heart, Github, Instagram
} from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { QRCodeSVG } from 'qrcode.react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { invoke } from '@tauri-apps/api/core'
import { listen, UnlistenFn } from '@tauri-apps/api/event'
import { openPath, openUrl } from '@tauri-apps/plugin-opener'
import { supabase, ShopRecord, CloudPrintJob, SupporterRecord, deleteTempDoc } from './supabaseClient'
import { siteConfig } from './config/siteConfig'
import { LogoLoader } from './components/LogoLoader'

type JobStatus = 'pending' | 'printing' | 'completed' | 'error' | 'canceled'

type PrintJob = {
  id: number | string
  name: string
  device: string
  user: string
  pages: number
  bytes: number
  format: string
  status: JobStatus
  message: string
  printer: string
  file_path?: string
  file_url?: string
  channel?: 'wifi' | 'web' | 'relay' | 'cloud'
  customer?: string
  color_mode?: 'bw' | 'color'
  is_card?: boolean
  cloud_job_id?: string
  created_at?: string
}

type PrinterInfo = {
  name: string
  uri: string
  isSelf: boolean
  online: boolean
}

type RelayStatus = {
  host: string
  url: string
  forwarding: boolean
  warning: string
}

type DiscoveredHost = {
  name: string
  ip: string
  port: number
  host: string
  url: string
}

const statusStyle: Record<JobStatus, string> = {
  pending: 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-400',
  printing: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  completed: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  error: 'bg-red-500/15 text-red-600 dark:text-red-400',
  canceled: 'bg-muted text-muted-foreground',
}

const statusLabel: Record<JobStatus, string> = {
  pending: 'Pending',
  printing: 'Printing…',
  completed: 'Printed',
  error: 'Failed',
  canceled: 'Rejected',
}

function playDoorbellChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const audioCtx = new AudioCtx()
    if (audioCtx.state === 'suspended') {
      audioCtx.resume()
    }
    const now = audioCtx.currentTime

    // First tone (E5 ~ 659 Hz)
    const osc1 = audioCtx.createOscillator()
    const gain1 = audioCtx.createGain()
    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(659.25, now)
    gain1.gain.setValueAtTime(0.22, now)
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35)
    osc1.connect(gain1)
    gain1.connect(audioCtx.destination)
    osc1.start(now)
    osc1.stop(now + 0.35)

    // Second tone (C5 ~ 523 Hz)
    const osc2 = audioCtx.createOscillator()
    const gain2 = audioCtx.createGain()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(523.25, now + 0.16)
    gain2.gain.setValueAtTime(0.22, now + 0.16)
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65)
    osc2.connect(gain2)
    gain2.connect(audioCtx.destination)
    osc2.start(now + 0.16)
    osc2.stop(now + 0.65)
  } catch (e) {
    console.warn('Audio chime warning:', e)
  }
}

function HostOption({
  title,
  subtitle,
  address,
  selected,
  disabled,
  onSelect,
}: {
  title: string
  subtitle?: string
  address?: string
  selected: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      aria-pressed={selected}
      className={`w-full text-left flex items-center gap-3 p-4 transition-colors
        ${selected ? 'bg-primary/10' : 'hover:bg-muted/50'}
        ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
    >
      <span
        className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center
          ${selected ? 'border-primary' : 'border-muted-foreground/40'}`}
      >
        {selected && <span className="w-2 h-2 rounded-full bg-primary" />}
      </span>
      <span className="flex flex-col gap-0.5 min-w-0 flex-1">
        <span className={`text-sm truncate ${selected ? 'font-medium' : ''}`}>{title}</span>
        {subtitle && <span className="text-xs text-muted-foreground truncate">{subtitle}</span>}
      </span>
      {address && (
        <span className="font-mono text-xs text-muted-foreground shrink-0 select-all">{address}</span>
      )}
    </button>
  )
}

const PERMANENT_PUBLIC_URL = 'https://nearbyprint.in'

function getDefaultPublicUrl(): string {
  return PERMANENT_PUBLIC_URL
}

function sanitizePublicUrl(_url: string | null | undefined): string {
  return PERMANENT_PUBLIC_URL
}

export default function App() {
  // Broadcast & network
  const [isBroadcasting, setIsBroadcasting] = useState(false)
  const [broadcastError, setBroadcastError] = useState('')
  const [serverUrl, setServerUrl] = useState<string>('')
  const [localIps, setLocalIps] = useState<string[]>([])
  const [availablePrinters, setAvailablePrinters] = useState<PrinterInfo[]>([])

  // Dual Printer Selection (B&W vs Color)
  const [selectedBwPrinter, setSelectedBwPrinter] = useState<string>(() => {
    return localStorage.getItem('nearby_selected_bw_printer') || localStorage.getItem('nearby_selected_printer') || ''
  })
  const [selectedColorPrinter, setSelectedColorPrinter] = useState<string>(() => {
    return localStorage.getItem('nearby_selected_color_printer') || ''
  })

  const [isFetchingPrinters, setIsFetchingPrinters] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Network & IP selection state
  const [selectedIp, setSelectedIp] = useState<string>(() => {
    return localStorage.getItem('nearby_selected_ip') || ''
  })
  const [hostnameUrl, setHostnameUrl] = useState<string>('')
  const [useHostnameQr, setUseHostnameQr] = useState<boolean>(() => {
    return localStorage.getItem('nearby_use_hostname_qr') === 'true'
  })
  const [firewallStatus, setFirewallStatus] = useState<string>('')
  const [isFixingFirewall, setIsFixingFirewall] = useState<boolean>(false)

  // Dual-channel auto-print controls
  const [autoPrintWifi, setAutoPrintWifi] = useState<boolean>(() => {
    return localStorage.getItem('nearby_autoprint_wifi') === 'true'
  })
  const [autoPrintWeb, setAutoPrintWeb] = useState<boolean>(() => {
    return localStorage.getItem('nearby_autoprint_web') === 'true'
  })
  const [autoPrintCloud, setAutoPrintCloud] = useState<boolean>(() => {
    return localStorage.getItem('nearby_autoprint_cloud') === 'true'
  })

  // Permanent SaaS Shop Setup
  const [shopId, setShopId] = useState<string>(() => {
    const saved = localStorage.getItem('nearby_shop_unique_id')
    if (saved === 'nootan_prints' && localStorage.getItem('nearby_shop_configured') !== 'true') return ''
    return saved || ''
  })
  const [shopName, setShopName] = useState<string>(() => {
    const saved = localStorage.getItem('nearby_shop_name')
    if (saved === 'Nootan Prints' && localStorage.getItem('nearby_shop_configured') !== 'true') return ''
    return saved || ''
  })
  const [ownerName, setOwnerName] = useState<string>(() => {
    const saved = localStorage.getItem('nearby_owner_name')
    if (saved === 'Nootan' && localStorage.getItem('nearby_shop_configured') !== 'true') return ''
    return saved || ''
  })
  const [publicAppUrl, setPublicAppUrl] = useState<string>(() => {
    const saved = localStorage.getItem('nearby_public_app_url')
    const sanitized = sanitizePublicUrl(saved)
    if (saved !== sanitized) {
      localStorage.setItem('nearby_public_app_url', sanitized)
    }
    return sanitized
  })
  const [isSavingShop, setIsSavingShop] = useState(false)
  const [shopSaveSuccess, setShopSaveSuccess] = useState(false)
  const [showShopModal, setShowShopModal] = useState<boolean>(() => {
    const savedId = localStorage.getItem('nearby_shop_unique_id')
    const savedName = localStorage.getItem('nearby_shop_name')
    const isConfigured = localStorage.getItem('nearby_shop_configured') === 'true'
    return !savedId || !savedName || !isConfigured
  })
  const [isCloudConnected, setIsCloudConnected] = useState(true)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedLocalLink, setCopiedLocalLink] = useState(false)
  const [copiedIpp, setCopiedIpp] = useState(false)

  // Counter View Selection: 'both' | 'wifi' | 'cloud'
  const [counterTab, setCounterTab] = useState<'both' | 'wifi' | 'cloud'>(() => {
    return (localStorage.getItem('nearby_counter_tab') as 'both' | 'wifi' | 'cloud') || 'cloud'
  })
  const [modalQrTab, setModalQrTab] = useState<'wifi' | 'cloud'>('cloud')

  // Queue View Filter: 'all' | 'cloud' | 'wifi'
  const [queueFilter, setQueueFilter] = useState<'all' | 'cloud' | 'wifi'>('all')
  const [supabaseError, setSupabaseError] = useState<string | null>(null)

  const [showQrModal, setShowQrModal] = useState(false)
  const [printStandeeType, setPrintStandeeType] = useState<'cloud' | 'wifi'>('cloud')
  const [showHelpModal, setShowHelpModal] = useState(false)
  const [supporters, setSupporters] = useState<SupporterRecord[]>([])
  const [loadingSupporters, setLoadingSupporters] = useState(false)
  const [copiedUpi, setCopiedUpi] = useState(false)
  const [qrImgError, setQrImgError] = useState(false)
  const [isRejectingAll, setIsRejectingAll] = useState(false)
  const APP_VERSION = '0.1.0'
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'checking' | 'up-to-date' | 'available' | 'error'>('idle')
  const [latestRelease, setLatestRelease] = useState<{ tag: string; url: string; name?: string } | null>(null)
  const [updateError, setUpdateError] = useState('')

  // Shop Owner Google Auth & Permanent Shop ID Lock
  const [authLoading, setAuthLoading] = useState(true)
  const [authSession, setAuthSession] = useState<Session | null>(null)
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [needsShopSetup, setNeedsShopSetup] = useState(false)
  const [onboardingError, setOnboardingError] = useState('')
  const [deviceId] = useState<string>(() => {
    const saved = localStorage.getItem('nearby_device_id')
    if (saved) return saved
    const generated = `pc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
    localStorage.setItem('nearby_device_id', generated)
    return generated
  })
  const [shopLocked, setShopLocked] = useState<boolean>(() => {
    const savedId = localStorage.getItem('nearby_shop_unique_id')
    const isConfigured = localStorage.getItem('nearby_shop_configured') === 'true'
    return localStorage.getItem('nearby_shop_locked') === 'true' || Boolean(savedId && isConfigured)
  })

  // Settings modal & sub-tab
  const [showSettings, setShowSettings] = useState(false)
  const [settingsTab, setSettingsTab] = useState<'cloud' | 'network' | 'printers' | 'firewall' | 'relay'>('cloud')
  const [deviceName, setDeviceName] = useState<string>('')
  const [isSavingName, setIsSavingName] = useState(false)

  // Local relay
  const [relayHost, setRelayHost] = useState('')
  const [relayStatus, setRelayStatus] = useState<RelayStatus>({ host: '', url: '', forwarding: false, warning: '' })
  const [relayWarning, setRelayWarning] = useState('')
  const [discoveredHosts, setDiscoveredHosts] = useState<DiscoveredHost[]>([])
  const [isSavingRelay, setIsSavingRelay] = useState(false)
  const [relayBusy, setRelayBusy] = useState(false)
  const [relayResult, setRelayResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [proxyError, setProxyError] = useState('')
  const [firewallOk, setFirewallOk] = useState<boolean>(true)

  // Theme & jobs
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('nearby_theme') as 'light' | 'dark') || 'dark'
  })
  const [jobs, setJobs] = useState<PrintJob[]>([])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('nearby_theme', theme)
  }, [theme])

  // Dynamic environment detection (Tauri binary vs Web dev preview)
  const isTauri = typeof window !== 'undefined' && Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  const activePort = isTauri ? IPP_PORT : (window.location.port ? Number(window.location.port) : IPP_PORT)

  // Refs for auto-printing without stale closures
  const autoPrintWifiRef = useRef(autoPrintWifi)
  const autoPrintWebRef = useRef(autoPrintWeb)
  const autoPrintCloudRef = useRef(autoPrintCloud)
  const selectedBwPrinterRef = useRef(selectedBwPrinter)
  const selectedColorPrinterRef = useRef(selectedColorPrinter)
  const inFlight = useRef<Set<number | string>>(new Set())

  useEffect(() => {
    autoPrintWifiRef.current = autoPrintWifi
    localStorage.setItem('nearby_autoprint_wifi', String(autoPrintWifi))
  }, [autoPrintWifi])

  useEffect(() => {
    autoPrintWebRef.current = autoPrintWeb
    localStorage.setItem('nearby_autoprint_web', String(autoPrintWeb))
  }, [autoPrintWeb])

  useEffect(() => {
    autoPrintCloudRef.current = autoPrintCloud
    localStorage.setItem('nearby_autoprint_cloud', String(autoPrintCloud))
  }, [autoPrintCloud])

  useEffect(() => {
    selectedBwPrinterRef.current = selectedBwPrinter
    localStorage.setItem('nearby_selected_bw_printer', selectedBwPrinter)
    if (selectedBwPrinter) {
      invoke('set_selected_printer', { printer: selectedBwPrinter }).catch(() => {})
    }
  }, [selectedBwPrinter])

  useEffect(() => {
    selectedColorPrinterRef.current = selectedColorPrinter
    localStorage.setItem('nearby_selected_color_printer', selectedColorPrinter)
  }, [selectedColorPrinter])

  // Resolve target printer based on job color mode
  const getJobPrinter = (colorMode?: 'bw' | 'color'): string => {
    if (colorMode === 'color') {
      return selectedColorPrinterRef.current || selectedBwPrinterRef.current
    }
    return selectedBwPrinterRef.current || selectedColorPrinterRef.current
  }

  // Load printer name & initial relay status on mount
  useEffect(() => {
    invoke<string>('get_printer_name')
      .then(setDeviceName)
      .catch(() => {})
    invoke<RelayStatus>('get_relay_status')
      .then(status => {
        setRelayStatus(status)
        setRelayHost(status.host)
        setRelayWarning(status.warning)
      })
      .catch(() => {})
    invoke<{ running: boolean; error: string }>('get_local_proxy_status')
      .then(status => setProxyError(status.running ? '' : status.error))
      .catch(() => {})
    invoke('start_discovery').catch(e => console.error('Failed to start discovery:', e))
    invoke<DiscoveredHost[]>('get_discovered_hosts')
      .then(setDiscoveredHosts)
      .catch(() => {})
    invoke<boolean>('check_firewall_status')
      .then(setFirewallOk)
      .catch(() => {})
  }, [])

  // Listen for discovered hosts
  useEffect(() => {
    let unlisten: UnlistenFn | undefined
    let cancelled = false
    listen<DiscoveredHost[]>('discovered-hosts', e => {
      if (!cancelled) setDiscoveredHosts(e.payload)
    })
      .then(fn => {
        if (cancelled) fn()
        else unlisten = fn
      })
      .catch(e => console.error('Failed to subscribe to discovered hosts:', e))
    return () => {
      cancelled = true
      unlisten?.()
    }
  }, [])

  // Listen for relay warnings
  useEffect(() => {
    let unlisten: UnlistenFn | undefined
    let cancelled = false
    listen<string>('relay-warning', e => {
      if (!cancelled) setRelayWarning(e.payload)
    })
      .then(fn => {
        if (cancelled) fn()
        else unlisten = fn
      })
      .catch(e => console.error('Failed to subscribe to relay warnings:', e))
    return () => {
      cancelled = true
      unlisten?.()
    }
  }, [])

  // Load network details & IPs on mount
  useEffect(() => {
    invoke<{ ip: string; all_ips: string[]; hostname: string; hostname_url: string }>('get_network_details')
      .then(net => {
        setHostnameUrl(net.hostname_url)
        if (net.all_ips && net.all_ips.length > 0) {
          setLocalIps(net.all_ips)
          if (!selectedIp || !net.all_ips.includes(selectedIp)) {
            const best = net.ip || net.all_ips[0]
            setSelectedIp(best)
            localStorage.setItem('nearby_selected_ip', best)
          }
        }
      })
      .catch(() => {})
  }, [])

  // Supabase Direct Query + 3-Second Polling + Realtime Listener
  useEffect(() => {
    const activeShopId = (shopId || '').trim().toLowerCase()
    if (!activeShopId) {
      setSupabaseError('Shop ID is not configured. Please set your Shop ID in Settings or Edit Shop.')
      return
    }

    setSupabaseError(null)

    // Direct query function: runs immediately and every 3 seconds
    const fetchPendingCloudJobs = async () => {
      try {
        const { data, error } = await supabase
          .from('print_jobs')
          .select('*')
          .eq('shop_unique_id', activeShopId)
          .eq('status', 'pending')
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Supabase query error:', error)
          setSupabaseError(error.message || JSON.stringify(error))
          return
        }

        setSupabaseError(null)

        if (data) {
          // Exact column mapping: id, shop_unique_id, customer_name, file_url, status, created_at
          const pendingCloudJobs: PrintJob[] = data.map((cj: any) => {
            const fileUrl = cj.file_url || ''
            const customerName = cj.customer_name || 'Customer'
            const fileName = fileUrl ? (fileUrl.split('/').pop()?.split('?')[0] || 'document.pdf') : 'document.pdf'
            const isColor = /color/i.test(customerName)
            return {
              id: `cloud_${cj.id}`,
              cloud_job_id: String(cj.id),
              name: decodeURIComponent(fileName),
              device: `Cloud: ${customerName}`,
              user: customerName,
              pages: 1,
              bytes: 0,
              format: 'pdf',
              status: 'pending' as JobStatus,
              message: `Cloud Order from ${customerName}`,
              printer: '',
              file_url: fileUrl,
              channel: 'cloud' as const,
              customer: customerName,
              color_mode: isColor ? ('color' as const) : ('bw' as const),
              created_at: cj.created_at,
            }
          })

          setJobs(prev => {
            const wifiJobs = prev.filter(j => j.channel !== 'cloud')
            const localProcessedCloudJobs = prev.filter(j => j.channel === 'cloud' && j.status !== 'pending')
            const localProcessedIds = new Set(localProcessedCloudJobs.map(j => j.cloud_job_id))

            const activePendingCloud = pendingCloudJobs.filter(j => !localProcessedIds.has(j.cloud_job_id))

            const prevPendingIds = new Set(prev.filter(j => j.channel === 'cloud' && j.status === 'pending').map(j => j.cloud_job_id))
            const newJobs = activePendingCloud.filter(j => !prevPendingIds.has(j.cloud_job_id))

            if (newJobs.length > 0 && prev.length > 0) {
              playDoorbellChime()
            }

            if (autoPrintCloudRef.current) {
              newJobs.forEach(job => {
                if (!inFlight.current.has(job.id)) {
                  handleAcceptCloudJob(job)
                }
              })
            }

            return [...activePendingCloud, ...localProcessedCloudJobs, ...wifiJobs]
          })
        }
      } catch (err: any) {
        console.error('Supabase query exception:', err)
        setSupabaseError(err?.message || String(err))
      }
    }

    // 1. Initial direct query on load
    fetchPendingCloudJobs()

    // 2. 3-Second interval polling
    const pollInterval = setInterval(fetchPendingCloudJobs, 3000)

    // 3. Realtime subscription for instantaneous response
    const channel = supabase
      .channel(`realtime-shop-${activeShopId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'print_jobs',
          filter: `shop_unique_id=eq.${activeShopId}`,
        },
        payload => {
          if (payload.eventType === 'INSERT') {
            fetchPendingCloudJobs()
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as CloudPrintJob
            setJobs(prev =>
              prev.map(j => {
                if (j.cloud_job_id === updated.id) {
                  return {
                    ...j,
                    status: updated.status === 'printed' ? 'completed' : updated.status === 'rejected' ? 'canceled' : (updated.status as JobStatus),
                    message: `Status updated to ${updated.status}`,
                  }
                }
                return j
              })
            )
          }
        }
      )
      .subscribe(status => {
        setIsCloudConnected(status === 'SUBSCRIBED')
      })

    return () => {
      clearInterval(pollInterval)
      supabase.removeChannel(channel)
    }
  }, [shopId])

  // Supabase Auth Session + Load Shop by user_id
  useEffect(() => {
    const syncShopForUser = async (session: Session | null) => {
      setAuthSession(session)
      if (!session?.user) {
        setAuthLoading(false)
        return
      }
      try {
        const { data: userShop } = await supabase
          .from('shops')
          .select('*')
          .eq('user_id', session.user.id)
          .maybeSingle()

        if (userShop && (userShop as ShopRecord).shop_unique_id) {
          const rec = userShop as ShopRecord
          setShopId(rec.shop_unique_id)
          setShopName(rec.shop_name || '')
          setOwnerName(rec.owner_name || '')
          setShopLocked(true)
          setNeedsShopSetup(false)
          setShowShopModal(false)
          localStorage.setItem('nearby_shop_unique_id', rec.shop_unique_id)
          localStorage.setItem('nearby_shop_name', rec.shop_name || '')
          localStorage.setItem('nearby_owner_name', rec.owner_name || '')
          localStorage.setItem('nearby_shop_configured', 'true')
          localStorage.setItem('nearby_shop_locked', 'true')
        } else {
          // New Google User: show First-Time Shop Setup screen
          setShopId('')
          setShopName('')
          setOwnerName(session.user.user_metadata?.full_name || '')
          setShopLocked(false)
          setNeedsShopSetup(true)
          setShowShopModal(false)
          localStorage.removeItem('nearby_shop_unique_id')
          localStorage.removeItem('nearby_shop_name')
          localStorage.removeItem('nearby_owner_name')
          localStorage.removeItem('nearby_shop_configured')
          localStorage.removeItem('nearby_shop_locked')
        }
      } catch {
        setNeedsShopSetup(true)
      } finally {
        setAuthLoading(false)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      syncShopForUser(data.session)
    })

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      syncShopForUser(session)
    })

    return () => {
      authSub.subscription.unsubscribe()
    }
  }, [])

  // Listen for Tauri Desktop OAuth callback from system browser
  useEffect(() => {
    if (!isTauri) return
    let unlisten: UnlistenFn | undefined
    let cancelled = false

    listen<{ code?: string; search?: string; hash?: string }>('oauth-callback', async event => {
      if (cancelled) return
      try {
        setAuthBusy(true)
        setAuthError('')
        const payload = event.payload || {}
        let code = payload.code || ''
        if (!code && payload.search) {
          const params = new URLSearchParams(payload.search)
          code = params.get('code') || ''
          const errDesc = params.get('error_description') || params.get('error')
          if (errDesc) throw new Error(errDesc)
        }
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) throw error
          return
        }
        if (payload.hash) {
          const hashStr = payload.hash.startsWith('#') ? payload.hash.slice(1) : payload.hash
          const hashParams = new URLSearchParams(hashStr)
          const access_token = hashParams.get('access_token')
          const refresh_token = hashParams.get('refresh_token')
          if (access_token && refresh_token) {
            const { error } = await supabase.auth.setSession({ access_token, refresh_token })
            if (error) throw error
            return
          }
          const errDesc = hashParams.get('error_description') || hashParams.get('error')
          if (errDesc) throw new Error(errDesc)
        }
      } catch (err: unknown) {
        setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed')
      } finally {
        setAuthBusy(false)
      }
    })
      .then(fn => {
        if (cancelled) fn()
        else unlisten = fn
      })
      .catch(e => console.error('Failed to listen oauth-callback:', e))

    return () => {
      cancelled = true
      unlisten?.()
    }
  }, [isTauri])

  // Load live supporters from Supabase when Help & Support modal opens
  useEffect(() => {
    if (!showHelpModal) return
    let active = true
    const load = async () => {
      setLoadingSupporters(true)
      try {
        const { data } = await supabase
          .from('supporters')
          .select('id, name, shop_or_city, created_at')
          .order('created_at', { ascending: false })
        if (active && data) setSupporters(data as SupporterRecord[])
      } catch {
        // Ignore if table not migrated yet
      } finally {
        if (active) setLoadingSupporters(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [showHelpModal])

  // Desktop App Heartbeat: Update shops.last_active_at every 30 seconds while app is open
  useEffect(() => {
    const activeShopId = (shopId || '').trim().toLowerCase()
    if (!activeShopId || !authSession?.user || needsShopSetup) return

    const sendHeartbeat = async () => {
      try {
        await supabase
          .from('shops')
          .update({ last_active_at: new Date().toISOString() })
          .eq('shop_unique_id', activeShopId)
      } catch {
        // Ignore transient network errors
      }
    }

    sendHeartbeat()
    const hb = setInterval(sendHeartbeat, 30_000)
    return () => clearInterval(hb)
  }, [shopId, authSession?.user?.id, needsShopSetup])

  const handleGoogleLogin = async () => {
    setAuthError('')
    setAuthBusy(true)
    try {
      if (isTauri) {
        const callbackUrl = await invoke<string>('start_google_oauth')
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: callbackUrl,
            skipBrowserRedirect: true,
          },
        })
        if (error) throw error
        if (data?.url) {
          await openUrl(data.url)
        } else {
          throw new Error('Could not generate Google login URL')
        }
      } else {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/shop-panel`,
          },
        })
        if (error) throw error
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed')
      setAuthBusy(false)
    }
  }

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!authSession?.user) return
    setOnboardingError('')

    const trimmedShopName = shopName.trim()
    const cleanId = shopId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')

    if (!trimmedShopName) {
      setOnboardingError('Please enter your Shop Name.')
      return
    }
    if (!/^[a-z0-9_]{3,40}$/.test(cleanId)) {
      setOnboardingError('Unique Shop ID must be 3–40 characters (lowercase letters, numbers, and _ only).')
      return
    }

    setIsSavingShop(true)
    try {
      // Check if this Unique Shop ID is already taken by another user
      const { data: existingShop, error: checkErr } = await supabase
        .from('shops')
        .select('shop_unique_id, user_id')
        .eq('shop_unique_id', cleanId)
        .maybeSingle()

      if (checkErr) throw checkErr

      if (existingShop && (existingShop as ShopRecord).user_id && (existingShop as ShopRecord).user_id !== authSession.user.id) {
        setOnboardingError(`"${cleanId}" is already taken by another shop. Please choose a different Unique Shop ID.`)
        setIsSavingShop(false)
        return
      }

      if (existingShop && !(existingShop as ShopRecord).user_id) {
        setOnboardingError(`"${cleanId}" is already registered. Please choose a different Unique Shop ID.`)
        setIsSavingShop(false)
        return
      }

      const cleanUrl = sanitizePublicUrl(publicAppUrl)
      const resolvedOwner = ownerName.trim() || authSession.user.user_metadata?.full_name || 'Store Counter'

      const fullPayload: Record<string, unknown> = {
        user_id: authSession.user.id,
        email: authSession.user.email || '',
        device_id: deviceId,
        shop_unique_id: cleanId,
        shop_name: trimmedShopName,
        owner_name: resolvedOwner,
        last_active_at: new Date().toISOString(),
      }

      let { error: insertErr } = await supabase
        .from('shops')
        .upsert(fullPayload, { onConflict: 'shop_unique_id' })

      // Graceful fallback if optional columns (email, device_id) haven't been migrated yet
      if (insertErr && (insertErr.message?.includes('email') || insertErr.message?.includes('device_id'))) {
        const retry = await supabase
          .from('shops')
          .upsert(
            {
              user_id: authSession.user.id,
              shop_unique_id: cleanId,
              shop_name: trimmedShopName,
              owner_name: resolvedOwner,
              last_active_at: new Date().toISOString(),
            },
            { onConflict: 'shop_unique_id' }
          )
        insertErr = retry.error
      }

      if (insertErr) throw insertErr

      localStorage.setItem('nearby_shop_unique_id', cleanId)
      localStorage.setItem('nearby_shop_name', trimmedShopName)
      localStorage.setItem('nearby_owner_name', resolvedOwner)
      localStorage.setItem('nearby_public_app_url', cleanUrl)
      localStorage.setItem('nearby_shop_configured', 'true')
      localStorage.setItem('nearby_shop_locked', 'true')

      setShopId(cleanId)
      setShopName(trimmedShopName)
      setOwnerName(resolvedOwner)
      setPublicAppUrl(cleanUrl)
      setShopLocked(true)
      setNeedsShopSetup(false)
      setShowShopModal(false)
    } catch (err: unknown) {
      setOnboardingError(err instanceof Error ? err.message : 'Failed to save shop details')
    } finally {
      setIsSavingShop(false)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setAuthSession(null)
    setNeedsShopSetup(false)
    setShopId('')
    setShopName('')
    setOwnerName('')
    setShopLocked(false)
    localStorage.removeItem('nearby_shop_unique_id')
    localStorage.removeItem('nearby_shop_name')
    localStorage.removeItem('nearby_owner_name')
    localStorage.removeItem('nearby_shop_configured')
    localStorage.removeItem('nearby_shop_locked')
    setShowSettings(false)
  }

  const handleSaveShop = async () => {
    const trimmedShopName = shopName.trim()
    if (!trimmedShopName) {
      alert('Please enter your Shop Name.')
      return
    }
    let cleanId = shopId.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')
    if (!cleanId) {
      cleanId = trimmedShopName.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '')
    }
    if (!cleanId) cleanId = 'shop_' + Math.floor(1000 + Math.random() * 9000)

    const cleanUrl = sanitizePublicUrl(publicAppUrl)
    setIsSavingShop(true)
    setShopSaveSuccess(false)
    try {
      localStorage.setItem('nearby_shop_unique_id', cleanId)
      localStorage.setItem('nearby_shop_name', trimmedShopName)
      localStorage.setItem('nearby_owner_name', ownerName.trim())
      localStorage.setItem('nearby_public_app_url', cleanUrl)
      localStorage.setItem('nearby_shop_configured', 'true')
      localStorage.setItem('nearby_shop_locked', 'true')
      setShopId(cleanId)
      setShopName(trimmedShopName)
      setPublicAppUrl(cleanUrl)
      setShopLocked(true)

      // Upsert to Supabase shops table with user_id & last_active_at
      const fullPayload: Record<string, unknown> = {
        shop_unique_id: cleanId,
        shop_name: trimmedShopName,
        owner_name: ownerName.trim() || 'Store Counter',
        last_active_at: new Date().toISOString(),
      }
      if (authSession?.user?.id) {
        fullPayload.user_id = authSession.user.id
      }

      let { error } = await supabase
        .from('shops')
        .upsert(fullPayload, { onConflict: 'shop_unique_id' })

      // Graceful fallback if user_id or last_active_at columns aren't migrated yet
      if (error && (error.message?.includes('user_id') || error.message?.includes('last_active_at'))) {
        const fallback = await supabase
          .from('shops')
          .upsert(
            {
              shop_unique_id: cleanId,
              shop_name: trimmedShopName,
              owner_name: ownerName.trim() || 'Store Counter',
            },
            { onConflict: 'shop_unique_id' }
          )
        error = fallback.error
      }

      if (error) throw error

      setShopSaveSuccess(true)
      setTimeout(() => setShopSaveSuccess(false), 3000)
      setShowShopModal(false)
    } catch (err: unknown) {
      console.error('Failed to save shop:', err)
      alert(`Could not save shop to Supabase: ${String(err)}`)
    } finally {
      setIsSavingShop(false)
    }
  }

  const handleFixFirewall = async () => {
    setIsFixingFirewall(true)
    setFirewallStatus('')
    try {
      const res = await invoke<string>('fix_windows_firewall')
      setFirewallStatus(res)
      const ok = await invoke<boolean>('check_firewall_status')
      setFirewallOk(ok)
    } catch (err: unknown) {
      setFirewallStatus(`Error: ${String(err)}`)
    } finally {
      setIsFixingFirewall(false)
    }
  }

  const serverIp = (() => {
    try {
      if (!serverUrl) return ''
      const match = serverUrl.match(/:\/\/([^:/]+)/)
      return match ? match[1] : ''
    } catch {
      return ''
    }
  })()

  const activeIp = (selectedIp && localIps.includes(selectedIp))
    ? selectedIp
    : (localIps.find(ip => ip !== '127.0.0.1') || serverIp || localIps[0] || '127.0.0.1')

  const localPortalUrl = useHostnameQr && hostnameUrl
    ? hostnameUrl
    : (activeIp !== '127.0.0.1' ? `http://${activeIp}:${activePort}/portal` : (serverUrl ? `${serverUrl.replace(/\/$/, '')}/portal` : `http://localhost:${activePort}/portal`))

  const cleanShop = (shopId || 'my_shop').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')
  const permanentCustomerUrl = `${sanitizePublicUrl(publicAppUrl)}/upload?shop=${cleanShop}`

  const handleCopyLink = () => {
    navigator.clipboard.writeText(permanentCustomerUrl)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2200)
  }

  const handleCopyLocalLink = () => {
    navigator.clipboard.writeText(localPortalUrl)
    setCopiedLocalLink(true)
    setTimeout(() => setCopiedLocalLink(false), 2200)
  }

  const handleCopyIpp = () => {
    navigator.clipboard.writeText(wirelessIppUrl)
    setCopiedIpp(true)
    setTimeout(() => setCopiedIpp(false), 2200)
  }

  const handlePrintLocalQrCard = () => {
    setPrintStandeeType('wifi')
    setTimeout(() => {
      window.print()
    }, 150)
  }

  const handlePrintPermanentQrCard = () => {
    setPrintStandeeType('cloud')
    setTimeout(() => {
      window.print()
    }, 150)
  }

  const maybeAutoPrint = (job: PrintJob) => {
    const isWeb = job.channel === 'web'
    const allowed = isWeb ? autoPrintWebRef.current : autoPrintWifiRef.current
    if (!allowed) return
    if (job.bytes <= 0 || job.status !== 'pending') return
    if (inFlight.current.has(job.id)) return
    const printer = getJobPrinter(job.color_mode)
    if (!printer) return
    inFlight.current.add(job.id)
    invoke('print_file', { jobId: Number(job.id), printer })
      .catch((e: unknown) => console.error('Auto print failed:', e))
      .finally(() => inFlight.current.delete(job.id))
  }

  const upsertJob = (job: PrintJob) => {
    // Cloud jobs are already tracked via Supabase state in handleAcceptCloudJob;
    // ignore local Tauri job_updated echoes so each cloud print shows only once.
    if (job.channel === 'cloud') return
    setJobs(prev =>
      prev.some(j => j.id === job.id)
        ? prev.map(j => (j.id === job.id ? job : j))
        : [job, ...prev]
    )
    maybeAutoPrint(job)
  }

  // Listen for local IPP & Web Print events
  useEffect(() => {
    const unlisteners: UnlistenFn[] = []
    let cancelled = false

    const register = (event: string) => {
      listen<PrintJob>(event, e => {
        if (cancelled) return
        upsertJob(e.payload)
      })
        .then(fn => {
          if (cancelled) fn()
          else unlisteners.push(fn)
        })
        .catch(err => console.error(`Failed to listen to ${event}:`, err))
    }

    register('new-print-job')
    register('job_updated')

    return () => {
      cancelled = true
      unlisteners.forEach(fn => fn())
    }
  }, [])

  // Poll server status & printer list
  const refreshStatus = async () => {
    try {
      let running = false
      let url = ''
      let error = ''
      try {
        const bs = await invoke<{ broadcasting?: boolean; running?: boolean; url?: string; last_error?: string; error?: string }>('get_broadcast_status')
        running = bs.broadcasting ?? bs.running ?? false
        url = bs.url || ''
        error = bs.last_error || bs.error || ''
      } catch {
        const s = await invoke<{ running?: boolean; broadcasting?: boolean; url?: string; error?: string; last_error?: string }>('get_server_status')
        running = s.running ?? s.broadcasting ?? false
        url = s.url || ''
        error = s.error || s.last_error || ''
      }
      setIsBroadcasting(running)
      setServerUrl(url)
      setBroadcastError(error)
    } catch (e) {
      console.error('Failed to get server status:', e)
    }
  }

  const refreshPrinters = async () => {
    setIsFetchingPrinters(true)
    try {
      let list: PrinterInfo[] = []
      try {
        list = await invoke<PrinterInfo[]>('get_printers')
      } catch {
        list = await invoke<PrinterInfo[]>('get_available_printers')
      }
      setAvailablePrinters(list)

      const usable = list.filter(p => !p.isSelf)
      if (usable.length > 0) {
        const isVirtual = (name: string) => /pdf|onenote|fax|xps/i.test(name)
        const physical = usable.filter(p => !isVirtual(p.name))

        if (!selectedBwPrinter || !usable.some(p => p.name === selectedBwPrinter) || isVirtual(selectedBwPrinter)) {
          const hpLaserJet = usable.find(p => /laserjet/i.test(p.name))
          const defaultBw = hpLaserJet?.name
            || physical.find(p => p.online)?.name
            || physical[0]?.name
            || usable.find(p => p.online)?.name
            || usable[0].name
          setSelectedBwPrinter(defaultBw)
        }
        if (!selectedColorPrinter || !usable.some(p => p.name === selectedColorPrinter)) {
          const colorPrn = physical.find(p => /epson|canon|color|inktank/i.test(p.name))
          if (colorPrn) {
            setSelectedColorPrinter(colorPrn.name)
          }
        }
      }
    } catch (e) {
      console.error('Failed to load printers:', e)
    } finally {
      setIsFetchingPrinters(false)
    }
  }

  const refreshAll = async () => {
    setIsRefreshing(true)
    await Promise.all([refreshStatus(), refreshPrinters()])
    // Auto-restore local wireless IPP & mDNS broadcasting if stopped
    try {
      const net = await invoke<{ running?: boolean; port?: number }>('get_network_status').catch(() => null)
      if (net && !net.running) {
        await invoke('toggle_broadcast', { enable: true })
        await refreshStatus()
      }
    } catch {}
    setIsRefreshing(false)
  }

  useEffect(() => {
    refreshAll()
    const interval = setInterval(refreshStatus, 4000)
    return () => clearInterval(interval)
  }, [])

  const toggleBroadcast = async () => {
    try {
      const next = !isBroadcasting
      await invoke('toggle_broadcast', { enable: next })
      await refreshStatus()
    } catch (e: unknown) {
      console.error('Failed to toggle broadcast:', e)
      setBroadcastError(String(e))
    }
  }

  const toggleTheme = () => {
    setTheme(t => (t === 'light' ? 'dark' : 'light'))
  }

  const savePrinterName = async () => {
    if (!deviceName.trim()) return
    setIsSavingName(true)
    try {
      await invoke('update_printer_name', { name: deviceName.trim() })
    } catch (e) {
      console.error('Failed to update printer name:', e)
    } finally {
      setIsSavingName(false)
    }
  }

  const handleOpenFile = async (filePath?: string) => {
    if (!filePath) return
    try {
      await openPath(filePath)
    } catch (err) {
      console.error('Failed to open file:', err)
    }
  }

  // Accept and print a local job
  const handleAcceptLocalJob = async (job: PrintJob) => {
    const printer = getJobPrinter(job.color_mode)
    if (!printer) return
    inFlight.current.add(job.id)
    try {
      await invoke('print_file', { jobId: Number(job.id), printer })
    } catch (e) {
      console.error('Print failed', e)
    } finally {
      inFlight.current.delete(job.id)
    }
  }

  // Accept and print a Cloud job (Download -> Print -> Update Supabase -> Delete from temp_docs)
  const handleAcceptCloudJob = async (job: PrintJob) => {
    if (!job.file_url) return
    const targetPrinter = getJobPrinter(job.color_mode)
    if (!targetPrinter) {
      alert('Please select a printer in Dual Printer Assignment first.')
      return
    }

    if (inFlight.current.has(job.id)) return
    inFlight.current.add(job.id)

    // Update status locally to printing
    setJobs(prev =>
      prev.map(j => (j.id === job.id ? { ...j, status: 'printing', message: `Printing on ${targetPrinter}…` } : j))
    )

    try {
      // 1. Download file bytes from Supabase Storage
      const res = await fetch(job.file_url)
      if (!res.ok) throw new Error(`Download failed: ${res.statusText}`)
      const arrayBuffer = await res.arrayBuffer()
      const bytes = Array.from(new Uint8Array(arrayBuffer))

      // 2. Submit to local print queue
      const isPdf = job.name.toLowerCase().endsWith('.pdf') || (job.file_url && job.file_url.toLowerCase().includes('.pdf'))
      const isPng = job.name.toLowerCase().endsWith('.png') || (job.file_url && job.file_url.toLowerCase().includes('.png'))
      const contentType = isPdf ? 'application/pdf' : (isPng ? 'image/png' : 'image/jpeg')

      const metaStr = job.customer || job.user || ''
      const copiesMatch = metaStr.match(/(\d+)\s+Cop(?:y|ies)/i)
      const paperMatch = metaStr.match(/\b(A4|Legal|4x6)\b/i)
      const orientMatch = metaStr.match(/\((portrait|landscape)\)/i)

      const localJobId = await invoke<number>('submit_cloud_job', {
        customer: job.customer || job.user,
        filename: job.name,
        data: bytes,
        contentType,
        copies: copiesMatch ? Number(copiesMatch[1]) : 1,
        colorMode: job.color_mode || 'bw',
        paperSize: paperMatch ? paperMatch[1] : undefined,
        orientation: orientMatch ? orientMatch[1].toLowerCase() : undefined,
      })

      // 3. Print the document
      await invoke('print_file', { jobId: localJobId, printer: targetPrinter })

      // 4. Update status in Supabase table
      if (job.cloud_job_id) {
        await supabase
          .from('print_jobs')
          .update({ status: 'printed' })
          .eq('id', job.cloud_job_id)

        // 5. Automatically delete file from temp_docs storage bucket!
        await deleteTempDoc(job.file_url)
      }

      setJobs(prev =>
        prev.map(j => (j.id === job.id ? { ...j, status: 'completed', message: `Printed on ${targetPrinter}` } : j))
      )
    } catch (err: unknown) {
      console.error('Cloud print execution failed:', err)
      setJobs(prev =>
        prev.map(j => (j.id === job.id ? { ...j, status: 'error', message: `Print failed: ${String(err)}` } : j))
      )
    } finally {
      inFlight.current.delete(job.id)
    }
  }

  // Reject a job
  const handleRejectJob = async (job: PrintJob) => {
    if (job.channel === 'cloud') {
      if (job.cloud_job_id) {
        try {
          await supabase
            .from('print_jobs')
            .update({ status: 'rejected' })
            .eq('id', job.cloud_job_id)

          if (job.file_url) {
            await deleteTempDoc(job.file_url)
          }
        } catch (e) {
          console.warn('Reject error:', e)
        }
      }
      setJobs(prev => prev.map(j => (j.id === job.id ? { ...j, status: 'canceled', message: 'Rejected' } : j)))
    } else {
      invoke('cancel_job', { jobId: Number(job.id) }).catch(e => console.error('Cancel failed', e))
    }
  }

  const handleCheckForUpdates = async () => {
    setUpdateStatus('checking')
    setUpdateError('')
    try {
      const res = await fetch('https://api.github.com/repos/imnootan/nearbyprint-web/releases/latest', {
        headers: { Accept: 'application/vnd.github+json' },
      })
      if (res.status === 404) {
        // No formal GitHub release published yet — check tags as fallback
        const tagRes = await fetch('https://api.github.com/repos/imnootan/nearbyprint-web/tags')
        if (!tagRes.ok) throw new Error('Could not check releases')
        const tags = (await tagRes.json()) as Array<{ name: string }>
        if (!tags || tags.length === 0) {
          setLatestRelease({ tag: `v${APP_VERSION}`, url: 'https://github.com/imnootan/nearbyprint-web/releases' })
          setUpdateStatus('up-to-date')
          return
        }
        const latestTag = tags[0].name
        const cleanLatest = latestTag.replace(/^v/i, '')
        setLatestRelease({ tag: latestTag, url: 'https://github.com/imnootan/nearbyprint-web/releases' })
        setUpdateStatus(cleanLatest !== APP_VERSION ? 'available' : 'up-to-date')
        return
      }
      if (!res.ok) throw new Error(`GitHub API error (${res.status})`)
      const data = await res.json()
      const tag = String(data.tag_name || `v${APP_VERSION}`)
      const cleanLatest = tag.replace(/^v/i, '')
      const url = String(data.html_url || 'https://github.com/imnootan/nearbyprint-web/releases/latest')
      setLatestRelease({ tag, url, name: data.name })

      const parseVer = (v: string) => v.split('.').map(n => parseInt(n, 10) || 0)
      const [lMaj, lMin, lPat] = parseVer(cleanLatest)
      const [cMaj, cMin, cPat] = parseVer(APP_VERSION)
      const isNewer = lMaj > cMaj || (lMaj === cMaj && lMin > cMin) || (lMaj === cMaj && lMin === cMin && lPat > cPat)

      setUpdateStatus(isNewer ? 'available' : 'up-to-date')
    } catch (err: unknown) {
      setUpdateStatus('error')
      setUpdateError(err instanceof Error ? err.message : 'Failed to check updates')
    }
  }

  // Reject all pending jobs and immediately clean up Supabase temp_docs files
  const handleRejectAllPending = async () => {
    const pendingList = jobs.filter(j => j.status === 'pending')
    if (pendingList.length === 0 || isRejectingAll) return
    setIsRejectingAll(true)
    try {
      const cloudJobs = pendingList.filter(j => j.channel === 'cloud' && j.cloud_job_id)
      const cloudIds = cloudJobs.map(j => j.cloud_job_id as string)
      if (cloudIds.length > 0) {
        await supabase
          .from('print_jobs')
          .update({ status: 'rejected' })
          .in('id', cloudIds)

        await Promise.all(
          cloudJobs.map(j => (j.file_url ? deleteTempDoc(j.file_url) : Promise.resolve(false)))
        )
      }

      const localJobs = pendingList.filter(j => j.channel !== 'cloud')
      for (const lj of localJobs) {
        await invoke('cancel_job', { jobId: Number(lj.id) }).catch(() => {})
      }

      const rejectedIds = new Set(pendingList.map(j => j.id))
      setJobs(prev =>
        prev.map(j => (rejectedIds.has(j.id) ? { ...j, status: 'canceled', message: 'Rejected (Bulk)' } : j))
      )
    } catch (err) {
      console.error('Reject All error:', err)
    } finally {
      setIsRejectingAll(false)
    }
  }

  const selectRelayHost = async (chosen: string) => {
    if (isSavingRelay) return
    setIsSavingRelay(true)
    setRelayResult(null)
    try {
      const next = await invoke<RelayStatus>('set_relay_host', { host: chosen })
      setRelayStatus(next)
      setRelayHost(next.host)
      setRelayWarning(next.warning)
      setRelayResult({
        ok: true,
        message: chosen ? `Relay forwarding enabled to ${chosen}` : 'Relay forwarding disabled.',
      })
    } catch (err: unknown) {
      setRelayResult({ ok: false, message: String(err) })
    } finally {
      setIsSavingRelay(false)
    }
  }

  const usablePrinters = availablePrinters.filter(p => !p.isSelf)
  const pendingJobs = jobs.filter(j => j.status === 'pending')
  const pendingCloudJobs = pendingJobs.filter(j => j.channel === 'cloud')
  const pendingLocalJobs = pendingJobs.filter(j => j.channel !== 'cloud')

  const filteredJobs = jobs.filter(j => {
    if (queueFilter === 'cloud') return j.channel === 'cloud'
    if (queueFilter === 'wifi') return j.channel !== 'cloud'
    return true
  })

  const wirelessIppUrl = `ipp://${activeIp}:${activePort}/ipp/print`

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center">
        <LogoLoader
          size={160}
          label="Loading NearbyPrint…"
          labelClassName="text-xs font-semibold text-muted-foreground uppercase tracking-wider"
        />
      </div>
    )
  }

  if (!authSession) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-card border border-border rounded-2xl p-6 shadow-2xl flex flex-col gap-5 text-center">
          <div className="flex flex-col items-center gap-3">
            <img src="/logo.png" alt="NearbyPrint Logo" className="w-16 h-16 rounded-2xl shadow-md object-contain bg-white p-1" />
            <div>
              <div className="flex items-center justify-center gap-2">
                <h1 className="text-xl font-bold tracking-tight">NearbyPrint</h1>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-500 border border-indigo-500/30">
                  BETA
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Sign in with Google to access your Shop Counter &amp; Permanent QR
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-medium text-left">
              {authError}
            </div>
          )}

          <Button
            type="button"
            onClick={handleGoogleLogin}
            disabled={authBusy}
            className="w-full h-11 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-semibold text-sm gap-3 shadow-sm"
          >
            {authBusy ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
            )}
            <span>{authBusy ? 'Opening Google Sign-In…' : 'Continue with Google'}</span>
          </Button>

          <p className="text-[11px] text-muted-foreground">
            {isTauri
              ? 'Your system browser will open to complete Google login.'
              : 'Secure one-click Google authentication.'}
          </p>
        </div>
      </div>
    )
  }

  if (needsShopSetup) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <form
          onSubmit={handleOnboardingSubmit}
          className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl flex flex-col gap-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-500/15 text-indigo-500 rounded-xl border border-indigo-500/30">
                <Store className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-base font-bold">Setup Your Print Shop</h1>
                <p className="text-[11px] text-muted-foreground">
                  Signed in as <span className="font-mono text-foreground">{authSession.user.email}</span>
                </p>
              </div>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={handleSignOut} className="text-xs text-muted-foreground gap-1">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </Button>
          </div>

          {onboardingError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-medium">
              {onboardingError}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold">
              Shop Name <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              required
              value={shopName}
              onChange={e => {
                const val = e.target.value
                setShopName(val)
                if (!shopId || shopId === shopName.toLowerCase().replace(/[^a-z0-9]/g, '_')) {
                  setShopId(val.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, ''))
                }
              }}
              placeholder="e.g. Nootan Digital Studio"
              className="text-xs h-10"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold">
              Unique Shop ID <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              required
              value={shopId}
              onChange={e => setShopId(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
              placeholder="e.g. nootan_prints"
              className="font-mono text-xs h-10"
            />
            <span className="text-[11px] text-muted-foreground">
              Only lowercase letters, numbers &amp; underscore (<span className="font-mono">_</span>). Once saved, it will be permanently locked.
            </span>
          </div>

          <Button
            type="submit"
            disabled={isSavingShop}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 mt-1 gap-1.5"
          >
            {isSavingShop ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {isSavingShop ? 'Checking & Saving…' : 'Create Permanent Shop & Open Dashboard'}
          </Button>
        </form>
      </div>
    )
  }

  return (
    <>
    <div id="app-main-ui" className="min-h-screen bg-background text-foreground flex flex-col font-sans transition-colors duration-200">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3.5 border-b border-border bg-card/60 backdrop-blur-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="NearbyPrint" className="w-9 h-9 rounded-xl shadow-sm object-contain bg-white p-0.5" />
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight">NearbyPrint</h1>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-500 dark:text-indigo-400 border border-indigo-500/30 uppercase tracking-wider">
                BETA
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Online
              </span>
            </div>
            {shopName ? (
              <div className="text-xs text-muted-foreground truncate max-w-[340px] text-left flex items-center gap-1.5 mt-0.5">
                <span>{shopName} {ownerName ? `(${ownerName})` : ''}</span>
                {shopLocked && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground" title="Permanent Shop ID Locked">
                    <Lock className="w-2.5 h-2.5" /> {shopId}
                  </span>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowShopModal(true)}
                className="text-xs font-semibold text-amber-500 hover:text-amber-400 flex items-center gap-1 mt-0.5 animate-pulse text-left"
              >
                ⚠️ Click here to set your Shop Name &amp; Shop ID
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={refreshAll}
            disabled={isRefreshing}
            title="Refresh printers"
            aria-label="Refresh printers"
            className="h-9 w-9"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleTheme} className="h-9 w-9" title="Toggle Theme">
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowHelpModal(true)}
            className="gap-1.5 h-9 font-medium shadow-sm"
            title="Help & Support"
          >
            <HelpCircle className="w-4 h-4 text-sky-500" />
            <span className="hidden sm:inline">Help</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSettings(true)}
            className="gap-2 h-9 font-medium shadow-sm"
          >
            <Settings className="w-4 h-4 text-primary" />
            <span>Settings</span>
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full flex flex-col gap-5 px-5 py-5">
        {/* CLEAN COUNTER SWITCHER */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border text-xs">
            <button
              type="button"
              onClick={() => {
                setCounterTab('cloud')
                localStorage.setItem('nearby_counter_tab', 'cloud')
              }}
              className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                counterTab !== 'wifi'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              Cloud Counter
            </button>
            <button
              type="button"
              onClick={() => {
                setCounterTab('wifi')
                localStorage.setItem('nearby_counter_tab', 'wifi')
              }}
              className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                counterTab === 'wifi'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              Local Wi-Fi
            </button>
          </div>
        </div>

        {/* LOCAL WI-FI & WINDOWS-TO-WINDOWS LAN PRINTER SHARING */}
        {counterTab === 'wifi' && (
          <section className="bg-gradient-to-br from-card via-card to-sky-500/5 border border-border rounded-2xl p-5 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-sky-500" />
                  <h2 className="text-base font-bold">Local Wi-Fi</h2>
                </div>
                <p className="text-xs text-muted-foreground">
                  Share printers across Windows PCs on the same Wi-Fi / LAN without internet.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handlePrintLocalQrCard}
                className="gap-1.5 text-xs h-8"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Wi-Fi Standee
              </Button>
            </div>

            <div className="p-4 bg-muted/40 border border-border rounded-xl flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-sky-500" />
                  <span className="text-xs font-bold">Windows-to-Windows LAN Printer Bridge</span>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${relayStatus.forwarding ? 'bg-sky-500/15 text-sky-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
                  {relayStatus.forwarding ? `Forwarding → ${relayStatus.host}` : 'Host Mode (This PC Prints)'}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <HostOption
                  title="This PC (Share local printer over Wi-Fi / LAN)"
                  subtitle={`Broadcasting as '${deviceName || 'NearbyPrint'}' at ${wirelessIppUrl}`}
                  selected={!relayStatus.forwarding}
                  disabled={isSavingRelay}
                  onSelect={() => selectRelayHost('')}
                />
                {discoveredHosts.map(h => (
                  <HostOption
                    key={h.host}
                    title={`Send to ${h.name}`}
                    subtitle={`Windows LAN PC · ${h.ip}:${h.port}`}
                    address={h.ip}
                    selected={relayStatus.forwarding && relayStatus.host === h.host}
                    disabled={isSavingRelay}
                    onSelect={() => selectRelayHost(h.host)}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <Input
                  value={relayHost}
                  onChange={e => setRelayHost(e.target.value)}
                  placeholder="Enter another Windows PC IP (e.g. 192.168.1.15)"
                  className="font-mono text-xs h-8 flex-1 min-w-[200px]"
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isSavingRelay || !relayHost.trim()}
                  onClick={() => selectRelayHost(relayHost.trim())}
                  className="h-8 text-xs gap-1"
                >
                  <Laptop className="w-3.5 h-3.5" />
                  Connect PC
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={relayBusy}
                  onClick={async () => {
                    setRelayBusy(true)
                    try {
                      await invoke('add_to_windows')
                    } catch (e) {
                      console.warn(e)
                    } finally {
                      setRelayBusy(false)
                    }
                  }}
                  className="h-8 text-xs text-sky-500"
                  title="Install virtual IPP printer in Windows"
                >
                  + Add Virtual Printer
                </Button>
              </div>
              {relayResult && (
                <div className={`text-[11px] font-medium ${relayResult.ok ? 'text-emerald-500' : 'text-red-500'}`}>
                  {relayResult.message}
                </div>
              )}
              {relayWarning && (
                <div className="text-[11px] text-amber-500">{relayWarning}</div>
              )}
            </div>
          </section>
        )}

        {/* CLOUD COUNTER & QR CODE */}
        {counterTab !== 'wifi' && (
        <section className="bg-gradient-to-br from-card via-card to-indigo-500/5 border border-border rounded-2xl p-5 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-indigo-500" />
                  <h2 className="text-base font-bold">
                    Cloud Counter
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground">
                  Scan to Print — Safe, Easy &amp; Fast
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {!shopLocked && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowShopModal(true)}
                    className="gap-1.5 text-xs h-8"
                  >
                    <Store className="w-3.5 h-3.5 text-indigo-500" />
                    Set Shop ID
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={handlePrintPermanentQrCard}
                  className="gap-1.5 text-xs h-8 bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Cloud Standee
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5 bg-muted/40 border border-border rounded-xl p-4">
              {/* Permanent QR Code */}
              <div className="flex flex-col items-center gap-1.5 shrink-0">
                <div
                  className="p-2 bg-white rounded-xl shadow-sm border border-slate-200 cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => {
                    setModalQrTab('cloud')
                    setShowQrModal(true)
                  }}
                  title="Click to zoom Permanent QR"
                >
                  <QRCodeSVG
                    id="permanent-counter-qr"
                    value={permanentCustomerUrl}
                    size={110}
                    level="M"
                    includeMargin={false}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                  <QrCode className="w-3 h-3 text-indigo-500" /> Cloud Internet QR
                </span>
              </div>

              {/* Permanent Shop Info & Link */}
              <div className="flex flex-col gap-3 min-w-0 flex-1 w-full">
                {/* Shop Badge & ID */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-foreground">{shopName}</span>
                    <span className="font-mono text-[11px] bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-full font-semibold">
                      ID: {shopId}
                    </span>
                  </div>
                  {supabaseError ? (
                    <span className="text-[11px] text-red-500 font-bold flex items-center gap-1 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                      <AlertTriangle className="w-3 h-3 text-red-500 shrink-0" />
                      Supabase Error: {supabaseError}
                    </span>
                  ) : (
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Supabase Realtime Active
                    </span>
                  )}
                </div>

                {/* Shareable Link Input with Copy */}
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-indigo-500" /> Customer Upload Link (Internet)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs bg-background border border-border px-2.5 py-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 font-semibold select-all truncate flex-1">
                      {permanentCustomerUrl}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopyLink}
                      className="h-8 px-2.5 text-xs gap-1 shrink-0"
                      title="Copy Permanent Link"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Copied!' : 'Copy'}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(permanentCustomerUrl, '_blank')}
                      className="h-8 px-2 text-xs gap-1 shrink-0 text-muted-foreground hover:text-foreground"
                      title="Preview Customer Upload Portal"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Cloud Auto-Print Control */}
                <div className="pt-1 border-t border-border/60">
                  <div className="flex items-center justify-between p-2 rounded-lg bg-background/60 border border-border/60">
                    <div className="flex items-center gap-2">
                      <Cloud className="w-3.5 h-3.5 text-indigo-500" />
                      <span className="text-xs font-semibold">Auto-Print: Cloud Web Queue</span>
                    </div>
                    <Switch
                      checked={autoPrintCloud}
                      onCheckedChange={setAutoPrintCloud}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 2: DUAL PRINTER ASSIGNMENT (B&W vs COLOR) */}
        <section className="bg-card border border-border rounded-2xl p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Printer className="w-4 h-4 text-primary" />
                Dual Printer Assignment
              </h2>
              <p className="text-xs text-muted-foreground">
                Black &amp; White and Color jobs automatically route to their designated printer.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-1">
            {/* Black & White Printer Card */}
            <div className="p-3.5 bg-muted/40 border border-border rounded-xl flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-800 dark:bg-slate-300" />
                  B&amp;W Printer (LaserJet)
                </span>
                <span className="text-[11px] text-muted-foreground">Standard Xerox &amp; Docs</span>
              </div>
              <select
                value={selectedBwPrinter}
                onChange={e => setSelectedBwPrinter(e.target.value)}
                className="w-full text-sm font-medium bg-background border border-border rounded-lg p-2.5 outline-none text-foreground cursor-pointer focus:ring-2 focus:ring-primary/20"
              >
                {usablePrinters.length === 0 && <option value="">No printers found</option>}
                {usablePrinters.map(p => (
                  <option key={p.name} value={p.name}>
                    {p.name} {p.online ? '(Online)' : '(Offline)'}
                  </option>
                ))}
              </select>
            </div>

            {/* Color Printer Card */}
            <div className="p-3.5 bg-muted/40 border border-border rounded-xl flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-pink-500 to-indigo-500" />
                  Color Printer (InkTank)
                </span>
                <span className="text-[11px] text-muted-foreground">Color Photos &amp; Forms</span>
              </div>
              <select
                value={selectedColorPrinter}
                onChange={e => setSelectedColorPrinter(e.target.value)}
                className="w-full text-sm font-medium bg-background border border-border rounded-lg p-2.5 outline-none text-foreground cursor-pointer focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Same as B&amp;W Printer</option>
                {usablePrinters.map(p => (
                  <option key={p.name} value={p.name}>
                    {p.name} {p.online ? '(Online)' : '(Offline)'}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* SECTION 3: DUAL-CHANNEL PRINT QUEUE */}
        <section className="flex flex-col gap-3 mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 ml-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                Print Queue
              </h3>
              {pendingJobs.length > 0 && (
                <span className="bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs px-2.5 py-0.5 rounded-full font-bold animate-pulse">
                  {pendingJobs.length} Waiting
                </span>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border text-xs">
              <button
                type="button"
                onClick={() => setQueueFilter('all')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  queueFilter === 'all'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All ({jobs.length})
              </button>
              <button
                type="button"
                onClick={() => setQueueFilter('cloud')}
                className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                  queueFilter === 'cloud'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Cloud className="w-3 h-3" />
                Cloud ({jobs.filter(j => j.channel === 'cloud').length})
                {pendingCloudJobs.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                )}
              </button>
              {jobs.filter(j => j.channel !== 'cloud').length > 0 && (
                <button
                  type="button"
                  onClick={() => setQueueFilter('wifi')}
                  className={`px-3 py-1 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                    queueFilter === 'wifi'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Wifi className="w-3 h-3" />
                  Wi-Fi ({jobs.filter(j => j.channel !== 'cloud').length})
                </button>
              )}
            </div>

            {pendingJobs.length > 0 && (
              <Button
                size="sm"
                onClick={handleRejectAllPending}
                disabled={isRejectingAll}
                className="h-8 px-3 text-xs bg-red-600 hover:bg-red-700 text-white font-semibold gap-1.5 shadow-sm"
              >
                <X className="w-3.5 h-3.5" />
                {isRejectingAll ? 'Rejecting…' : `Reject All (${pendingJobs.length})`}
              </Button>
            )}
          </div>

          {/* Cloud Polling Status & Supabase Error Notification */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-card/60 border border-border px-3 py-2 rounded-xl text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-muted-foreground font-medium">Shop ID:</span>
              <span className="font-mono bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-md font-semibold">
                {shopId || '(Not Set)'}
              </span>
              {!shopLocked && (
                <button
                  type="button"
                  onClick={() => setShowShopModal(true)}
                  className="text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 underline font-semibold ml-1 cursor-pointer"
                >
                  Set Shop ID
                </button>
              )}
            </div>
            {supabaseError ? (
              <span className="text-red-500 dark:text-red-400 font-bold flex items-center gap-1.5 bg-red-500/10 px-2.5 py-1 rounded-md border border-red-500/20">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Error: {supabaseError}</span>
              </span>
            ) : (
              <span className="text-muted-foreground text-[11px]">
                Query: <span className="font-mono text-foreground font-semibold">status = 'pending'</span>
              </span>
            )}
          </div>

          {filteredJobs.length === 0 ? (
            <div className="bg-card/50 border border-border border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-muted-foreground text-center gap-2">
              <FileText className="w-8 h-8 opacity-40" />
              <p className="text-sm font-medium">No print jobs in this view</p>
              <p className="text-xs opacity-75">
                Customer internet uploads and Wi-Fi prints will appear here in realtime.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredJobs.map(job => {
                const targetPrinter = getJobPrinter(job.color_mode)
                return (
                  <div
                    key={job.id}
                    className="bg-card border border-border rounded-xl p-4 flex flex-col gap-3 shadow-sm hover:border-border/80 transition-all"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        {job.file_path ? (
                          <button
                            type="button"
                            onClick={() => handleOpenFile(job.file_path)}
                            title="Open / Preview File"
                            className="p-3 bg-muted rounded-xl shrink-0 cursor-pointer transition-all hover:bg-muted/80 hover:scale-105 group"
                          >
                            <FileText className="w-6 h-6 text-foreground transition-opacity group-hover:opacity-75" />
                          </button>
                        ) : job.file_url ? (
                          <button
                            type="button"
                            onClick={() => window.open(job.file_url, '_blank')}
                            title="View Cloud Document"
                            className="p-3 bg-indigo-500/10 text-indigo-500 rounded-xl shrink-0 cursor-pointer transition-all hover:scale-105"
                          >
                            <FileText className="w-6 h-6" />
                          </button>
                        ) : (
                          <div className="p-3 bg-muted rounded-xl shrink-0">
                            <FileText className="w-6 h-6 text-foreground opacity-40" />
                          </div>
                        )}

                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap mb-1">
                            {job.channel === 'cloud' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                                <Cloud className="w-3 h-3" /> Cloud Internet
                              </span>
                            ) : job.channel === 'web' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full">
                                <Globe className="w-3 h-3" /> Local Portal
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full">
                                <Wifi className="w-3 h-3" /> Wi-Fi Direct
                              </span>
                            )}

                            {job.is_card && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                                🪪 ID Card CR80
                              </span>
                            )}

                            <span className="text-[11px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                              {job.color_mode === 'color' ? '🎨 Color' : '⚫ B&W'}
                            </span>

                            {targetPrinter && (
                              <span
                                className="text-[11px] font-mono text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded truncate max-w-[160px]"
                                title={`Routes to ${targetPrinter}`}
                              >
                                → {targetPrinter}
                              </span>
                            )}
                          </div>

                          <span className="font-semibold text-base truncate flex items-center gap-2">
                            {job.customer ? (
                              <span className="text-primary font-bold">{job.customer}:</span>
                            ) : null}
                            <span className="truncate">{job.name}</span>
                          </span>

                          <span className="text-xs text-muted-foreground truncate">
                            {job.device}
                            {job.bytes > 0 && ` · ${Math.max(1, Math.round(job.bytes / 1024))} KB`}
                          </span>

                          {job.message && (
                            <span
                              className={`text-xs mt-1 ${
                                job.status === 'error'
                                  ? 'text-red-500 font-medium'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {job.message}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${
                          statusStyle[job.status]
                        }`}
                      >
                        {statusLabel[job.status]}
                      </span>
                    </div>

                    {/* Action Bar for Pending Jobs */}
                    {job.status === 'pending' && (
                      <div className="flex items-center justify-end gap-2 border-t border-border/50 pt-2.5 mt-1">
                        {job.file_url && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(job.file_url, '_blank')}
                            className="gap-1.5 h-8 text-xs"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> View Doc
                          </Button>
                        )}
                        {job.file_path && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenFile(job.file_path)}
                            className="gap-1.5 h-8 text-xs"
                          >
                            <FolderOpen className="w-3.5 h-3.5" /> Preview
                          </Button>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRejectJob(job)}
                          className="text-red-500 hover:text-red-600 hover:bg-red-500/10 border-red-500/20 h-8 text-xs"
                        >
                          <X className="w-3.5 h-3.5 mr-1" /> Reject
                        </Button>

                        <Button
                          size="sm"
                          onClick={() =>
                            job.channel === 'cloud'
                              ? handleAcceptCloudJob(job)
                              : handleAcceptLocalJob(job)
                          }
                          className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1 font-semibold"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" /> Accept &amp; Print
                        </Button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>

      {/* Edit Shop ID / SaaS Modal */}
      {showShopModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowShopModal(false)}
        >
          <div
            className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-5 gap-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-base">Permanent Shop Configuration</h3>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowShopModal(false)} className="h-8 w-8">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-col gap-3.5 text-xs">
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Enter your shop details below. A permanent QR code will be generated for your counter.
              </p>

              <div>
                <label className="font-semibold block mb-1">
                  Shop Display Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={shopName}
                  onChange={e => {
                    const val = e.target.value
                    setShopName(val)
                    // Auto-slugify if shopId is empty or was auto-generated
                    if (!shopId || shopId === shopName.toLowerCase().replace(/[^a-z0-9]/g, '_')) {
                      setShopId(val.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, ''))
                    }
                  }}
                  placeholder="e.g. Kunal Printing &amp; Xerox"
                  className="text-xs"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">
                    Permanent Shop ID <span className="text-red-500">*</span>
                  </label>
                  {shopLocked && (
                    <span className="text-[10px] font-bold text-amber-500 inline-flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" /> Locked
                    </span>
                  )}
                </div>
                <Input
                  value={shopId}
                  disabled={shopLocked}
                  onChange={e => !shopLocked && setShopId(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
                  placeholder="e.g. kunal_printing"
                  className={`font-mono text-xs ${shopLocked ? 'opacity-70 cursor-not-allowed' : ''}`}
                  required
                />
                <span className="text-[11px] text-muted-foreground mt-0.5 block">
                  Lowercase alphanumeric + underscore only. QR Link: <span className="font-mono text-indigo-500">{publicAppUrl}/upload?shop={shopId || 'your_shop'}</span>
                </span>
              </div>

              <div>
                <label className="font-semibold block mb-1">Owner / Counter Name</label>
                <Input
                  value={ownerName}
                  onChange={e => setOwnerName(e.target.value)}
                  placeholder="e.g. Kunal Kumar"
                  className="text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">Public Web App Domain</label>
                  <span className="text-[10px] font-bold text-amber-500 inline-flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" /> Locked
                  </span>
                </div>
                <Input
                  value={PERMANENT_PUBLIC_URL}
                  disabled
                  className="font-mono text-xs opacity-70 cursor-not-allowed"
                />
                <span className="text-[11px] text-muted-foreground mt-0.5 block">
                  Permanent customer portal domain.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button variant="outline" size="sm" onClick={() => setShowShopModal(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSaveShop}
                disabled={isSavingShop}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold gap-1.5"
              >
                {isSavingShop ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Save &amp; Sync to Cloud
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Enlarged QR Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-card border border-border rounded-2xl shadow-2xl p-6 flex flex-col items-center gap-4 max-w-sm w-full text-center"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between w-full">
              <span className="font-bold text-sm text-foreground">{shopName}</span>
              <Button variant="ghost" size="icon" onClick={() => setShowQrModal(false)} className="h-8 w-8">
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* QR Image */}
            <div className="p-3 bg-white rounded-2xl shadow-md border border-slate-200">
              <QRCodeSVG
                id="modal-cloud-qr"
                value={permanentCustomerUrl}
                size={220}
                level="M"
                includeMargin={false}
              />
            </div>

            <div className="flex flex-col gap-1 w-full text-center">
              <span className="text-[11px] font-semibold text-muted-foreground">
                ☁️ Permanent Customer Self-Service QR (Any Internet / 4G / 5G)
              </span>
              <div className="font-mono text-xs px-3 py-1.5 rounded-lg select-all break-all text-indigo-600 bg-indigo-500/10">
                {permanentCustomerUrl}
              </div>
            </div>

            <div className="flex gap-2 w-full pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="flex-1 text-xs"
              >
                {copiedLink ? 'Copied! ✓' : 'Copy Cloud Link'}
              </Button>
              <Button
                size="sm"
                onClick={handlePrintPermanentQrCard}
                className="flex-1 text-xs text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Print Standee
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal (Organized & Clean) */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowSettings(false)}>
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[88vh]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                <h2 className="text-base font-semibold">Settings &amp; Configuration</h2>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowSettings(false)} className="h-8 w-8">
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Settings Tabs */}
            <div className="flex border-b border-border bg-muted/40 px-3 pt-2 gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setSettingsTab('cloud')}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 ${settingsTab === 'cloud' ? 'border-indigo-500 text-indigo-500 bg-card' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                <Cloud className="w-3.5 h-3.5" /> Cloud SaaS &amp; Shop ID
              </button>
              <button
                type="button"
                onClick={() => setSettingsTab('network')}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 ${settingsTab === 'network' ? 'border-primary text-primary bg-card' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                <Network className="w-3.5 h-3.5" /> Wi-Fi LAN
              </button>
              <button
                type="button"
                onClick={() => setSettingsTab('firewall')}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 ${settingsTab === 'firewall' ? 'border-primary text-primary bg-card' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Firewall
              </button>
              <button
                type="button"
                onClick={() => setSettingsTab('printers')}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 ${settingsTab === 'printers' ? 'border-primary text-primary bg-card' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                <Printer className="w-3.5 h-3.5" /> Printers
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto flex flex-col gap-4 text-xs">
              {/* Tab: Cloud SaaS */}
              {settingsTab === 'cloud' && (
                <div className="flex flex-col gap-4">
                  <div className="p-3.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-bold text-indigo-500 text-xs block">Supabase SaaS Platform Status</span>
                      <span className="text-[11px] text-muted-foreground">URL: https://xxabrfeoskaiwhldqhyc.supabase.co</span>
                    </div>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                      Connected 🟢
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-foreground text-xs">Permanent Shop ID</label>
                      {shopLocked && (
                        <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> Locked
                        </span>
                      )}
                    </div>
                    <Input
                      value={shopId}
                      disabled={shopLocked}
                      onChange={e => {
                        if (shopLocked) return
                        const val = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_')
                        setShopId(val)
                        localStorage.setItem('nearby_shop_unique_id', val)
                      }}
                      className={`font-mono text-xs ${shopLocked ? 'opacity-70 cursor-not-allowed' : ''}`}
                      placeholder="e.g. kunal_print"
                    />
                    <span className="text-[11px] text-muted-foreground">
                      {shopLocked
                        ? 'Your Permanent Shop ID is locked to protect your printed QR standee.'
                        : 'Choose carefully — once saved, Shop ID cannot be changed.'}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-foreground text-xs">Shop Name</label>
                    <Input
                      value={shopName}
                      onChange={e => {
                        const val = e.target.value
                        setShopName(val)
                        localStorage.setItem('nearby_shop_name', val)
                      }}
                      className="text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-foreground text-xs">Public Customer Portal Domain</label>
                      <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" /> Locked
                      </span>
                    </div>
                    <Input
                      value={PERMANENT_PUBLIC_URL}
                      disabled
                      className="font-mono text-xs opacity-70 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex items-center gap-2 mt-1">
                    <Button
                      onClick={handleSaveShop}
                      disabled={isSavingShop}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs"
                    >
                      {isSavingShop ? 'Saving…' : 'Save & Sync Shop Info'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleSignOut}
                      className="text-red-500 hover:text-red-600 hover:bg-red-500/10 border-red-500/20 text-xs gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </Button>
                  </div>
                </div>
              )}

              {/* Tab: Wi-Fi LAN */}
              {settingsTab === 'network' && (
                <div className="flex flex-col gap-4">
                  {/* 1. Wireless Connection (IPP Address) */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5 text-sky-500" /> Wireless Connection (IPP Address)
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs bg-background border border-border px-2.5 py-2 rounded-lg text-foreground font-semibold select-all truncate flex-1">
                        {wirelessIppUrl}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopyIpp}
                        className="h-9 px-3 text-xs gap-1.5 shrink-0"
                      >
                        {copiedIpp ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedIpp ? 'Copied!' : 'Copy IPP'}</span>
                      </Button>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      Use this IPP address to print directly from Android / iPhone / Mac on the same Wi-Fi router.
                    </span>
                  </div>

                  {/* 2. Customer Web Portal URL (Shop Wi-Fi) */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-purple-500" /> Local Customer Web Portal URL (Shop Wi-Fi)
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs bg-background border border-border px-2.5 py-2 rounded-lg text-primary font-semibold select-all truncate flex-1">
                        {localPortalUrl}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopyLocalLink}
                        className="h-9 px-3 text-xs gap-1.5 shrink-0"
                      >
                        {copiedLocalLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLocalLink ? 'Copied!' : 'Copy Link'}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(localPortalUrl, '_blank')}
                        className="h-9 px-2 text-xs gap-1 shrink-0 text-muted-foreground hover:text-foreground"
                        title="Open in Browser"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* 3. Active Network Adapter IP */}
                  <div className="flex flex-col gap-1.5">
                    <label className="font-semibold text-foreground text-xs">Active Network Adapter IP</label>
                    <select
                      value={activeIp}
                      onChange={e => {
                        setSelectedIp(e.target.value)
                        localStorage.setItem('nearby_selected_ip', e.target.value)
                      }}
                      className="font-mono bg-background border border-border rounded-lg p-2 outline-none text-foreground cursor-pointer text-xs"
                    >
                      {localIps.map(ip => (
                        <option key={ip} value={ip}>{ip}</option>
                      ))}
                    </select>
                  </div>

                  {/* 4. Local Wi-Fi Broadcast Toggle */}
                  <div className="p-3 bg-muted/40 border border-border rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-semibold block text-xs">Local Wi-Fi IPP &amp; mDNS Broadcast</span>
                      <span className="text-[11px] text-muted-foreground">
                        {isBroadcasting ? 'Broadcasting on local network (Port 8631)' : 'Broadcast currently disabled'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${isBroadcasting ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                      <Switch
                        checked={isBroadcasting}
                        onCheckedChange={toggleBroadcast}
                      />
                    </div>
                  </div>

                  {/* 5. Local Wi-Fi Auto-Print Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40 border border-border">
                      <div className="flex items-center gap-2">
                        <Wifi className="w-3.5 h-3.5 text-sky-500" />
                        <span className="text-xs font-semibold">Auto-Print: Wi-Fi Direct</span>
                      </div>
                      <Switch
                        checked={autoPrintWifi}
                        onCheckedChange={setAutoPrintWifi}
                      />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40 border border-border">
                      <div className="flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 text-purple-500" />
                        <span className="text-xs font-semibold">Auto-Print: Web Portal</span>
                      </div>
                      <Switch
                        checked={autoPrintWeb}
                        onCheckedChange={setAutoPrintWeb}
                      />
                    </div>
                  </div>

                  {/* 6. Wi-Fi Stand Card */}
                  <div className="flex justify-end pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handlePrintLocalQrCard}
                      className="gap-1.5 text-xs h-8"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print Local Wi-Fi Standee
                    </Button>
                  </div>
                </div>
              )}

              {/* Tab: Firewall */}
              {settingsTab === 'firewall' && (
                <div className="flex flex-col gap-3">
                  <div className="p-3 bg-muted/40 border border-border rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-semibold block text-xs">Windows Firewall Port 8631</span>
                      <span className="text-[11px] text-muted-foreground">Required for mobile devices on same Wi-Fi</span>
                    </div>
                    <Button size="sm" onClick={handleFixFirewall} disabled={isFixingFirewall} className="text-xs h-7">
                      {isFixingFirewall ? 'Allowing…' : 'Allow in Firewall'}
                    </Button>
                  </div>
                  {firewallStatus && <div className="text-xs p-2 bg-muted rounded font-mono">{firewallStatus}</div>}
                </div>
              )}

              {/* Tab: Printers List */}
              {settingsTab === 'printers' && (
                <div className="flex flex-col gap-2">
                  {usablePrinters.map(p => (
                    <div key={p.name} className="p-2.5 bg-muted/30 border border-border rounded-lg flex items-center justify-between">
                      <span className="font-medium">{p.name}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${p.online ? 'bg-emerald-500/15 text-emerald-500' : 'bg-muted text-muted-foreground'}`}>
                        {p.online ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Help & Support Modal */}
      {showHelpModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowHelpModal(false)}
        >
          <div
            className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[88vh]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-sky-500" />
                <h2 className="text-base font-semibold">Help &amp; Support</h2>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowHelpModal(false)} className="h-8 w-8">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-5 overflow-y-auto flex flex-col gap-4 text-xs">
              <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex flex-col gap-1.5">
                <span className="font-bold text-sm text-indigo-500">
                  NearbyPrint Support — Developed by {siteConfig.creator.name}
                </span>
                <p className="text-muted-foreground leading-relaxed">
                  Commercial SaaS Print Counter &amp; LAN Printer Bridge for Indian Print Shops &amp; CSC Centers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <a
                  href={`mailto:${siteConfig.creator.email}`}
                  className="p-3 rounded-xl bg-muted/40 border border-border hover:border-indigo-500/50 transition-colors flex items-center gap-2.5"
                >
                  <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-500 shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-semibold text-foreground">Email</span>
                    <span className="text-[11px] text-indigo-500 font-mono truncate block">{siteConfig.creator.email}</span>
                  </div>
                </a>

                <a
                  href={siteConfig.creator.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl bg-muted/40 border border-border hover:border-slate-500/50 transition-colors flex items-center gap-2.5"
                >
                  <div className="p-2 rounded-lg bg-slate-500/15 text-foreground shrink-0">
                    <Github className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-semibold text-foreground">GitHub</span>
                    <span className="text-[11px] text-muted-foreground font-mono truncate block">{siteConfig.creator.githubHandle}</span>
                  </div>
                </a>

                <a
                  href={siteConfig.creator.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl bg-muted/40 border border-border hover:border-pink-500/50 transition-colors flex items-center gap-2.5"
                >
                  <div className="p-2 rounded-lg bg-pink-500/15 text-pink-500 shrink-0">
                    <Instagram className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-semibold text-foreground">Instagram</span>
                    <span className="text-[11px] text-pink-500 font-mono truncate block">{siteConfig.creator.instagramHandle}</span>
                  </div>
                </a>
              </div>

              {/* Support NearbyPrint — Scan to Pay + Live Supporters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col items-center text-center gap-2.5">
                  <span className="text-xs font-bold text-foreground">
                    Support NearbyPrint — Scan to Pay
                  </span>
                  <div className="p-2 rounded-2xl bg-gradient-to-br from-indigo-500/15 via-white to-purple-500/15 border border-border shadow-md">
                    <div className="p-2 bg-white rounded-xl shadow-sm">
                      {!qrImgError ? (
                        <img
                          src={siteConfig.support.qrImagePath}
                          alt="Support NearbyPrint UPI QR"
                          onError={() => setQrImgError(true)}
                          className="w-36 max-h-48 object-contain rounded-lg mx-auto"
                        />
                      ) : (
                        <div className="w-28 h-28 flex flex-col items-center justify-center text-[10px] text-slate-500 border border-dashed border-slate-300 rounded-lg p-2">
                          <QrCode className="w-6 h-6 text-indigo-500 mb-1" />
                          <span>public/donate-qr.png</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 bg-background border border-border rounded-full px-2.5 py-1">
                    <span className="font-mono text-[11px] font-semibold select-all">{siteConfig.support.upiId}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(siteConfig.support.upiId)
                        setCopiedUpi(true)
                        setTimeout(() => setCopiedUpi(false), 2000)
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-0.5 text-[10px] font-semibold"
                    >
                      {copiedUpi ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                      {copiedUpi ? 'Copied' : 'Copy UPI ID'}
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-snug">
                    Scan with any UPI app (PhonePe, GPay, Paytm) to support development.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                      Our Supporters
                    </span>
                    <span className="text-[10px] font-semibold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-full">
                      {supporters.length}
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto max-h-44 space-y-1.5 pr-0.5">
                    {loadingSupporters ? (
                      <p className="text-[11px] text-muted-foreground py-6 text-center">Loading supporters…</p>
                    ) : supporters.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground py-6 text-center">
                        Supporters will appear here live!
                      </p>
                    ) : (
                      supporters.map(sup => (
                        <div
                          key={sup.id}
                          className="flex items-center justify-between rounded-lg bg-background/70 border border-border/60 px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[11px] text-foreground truncate">{sup.name}</div>
                            {sup.shop_or_city && (
                              <div className="text-[10px] text-muted-foreground truncate">{sup.shop_or_city}</div>
                            )}
                          </div>
                          <Heart className="w-3 h-3 text-rose-400 fill-rose-400 shrink-0" />
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="font-bold text-foreground block">App Updates</span>
                    <span className="text-[11px] text-muted-foreground">
                      Current Version: <span className="font-mono font-semibold text-foreground">v{APP_VERSION}</span>
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCheckForUpdates}
                    disabled={updateStatus === 'checking'}
                    className="h-8 text-xs gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${updateStatus === 'checking' ? 'animate-spin' : ''}`} />
                    {updateStatus === 'checking' ? 'Checking…' : 'Check for Updates'}
                  </Button>
                </div>

                {updateStatus === 'up-to-date' && (
                  <div className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>You are on the latest version ({latestRelease?.tag || `v${APP_VERSION}`}).</span>
                  </div>
                )}

                {updateStatus === 'available' && latestRelease && (
                  <div className="flex items-center justify-between gap-2 bg-indigo-500/10 border border-indigo-500/30 px-3 py-2 rounded-lg">
                    <div className="text-[11px] text-indigo-400 font-semibold">
                      New Release Available: <span className="font-mono font-bold">{latestRelease.tag}</span>
                      {latestRelease.name ? ` · ${latestRelease.name}` : ''}
                    </div>
                    <Button
                      size="sm"
                      onClick={() => window.open(latestRelease.url, '_blank')}
                      className="h-7 text-[11px] bg-indigo-600 hover:bg-indigo-700 text-white gap-1 shrink-0"
                    >
                      <ExternalLink className="w-3 h-3" /> Download
                    </Button>
                  </div>
                )}

                {updateStatus === 'error' && (
                  <div className="text-[11px] text-red-500 font-medium">
                    Update check failed: {updateError}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <h3 className="font-bold text-foreground text-xs uppercase tracking-wider">Quick Troubleshooting Guide</h3>
                <div className="p-3 rounded-xl bg-muted/30 border border-border flex flex-col gap-2 leading-relaxed text-muted-foreground">
                  <div>
                    <strong className="text-foreground">1. Customer sees &ldquo;Counter Offline&rdquo;:</strong> Keep this NearbyPrint Desktop app open on your shop PC. It sends a live heartbeat every 30 seconds.
                  </div>
                  <div>
                    <strong className="text-foreground">2. Printer not printing:</strong> Check <em>Dual Printer Assignment</em> and make sure your physical printer (HP LaserJet / Epson / Canon) is selected instead of Microsoft Print to PDF.
                  </div>
                  <div>
                    <strong className="text-foreground">3. Windows-to-Windows LAN Sharing:</strong> Switch to the <strong>Local Wi-Fi</strong> tab to share a printer or forward jobs to another Windows PC on the same router. Allow Port 8631 in Settings → Firewall if blocked.
                  </div>
                  <div>
                    <strong className="text-foreground">4. Spam / Pending Queue Cleanup:</strong> Use the red <strong>Reject All</strong> button in the Print Queue to clear unwanted jobs and delete their cloud files immediately.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* Printable Counter Standee Card (Visible only during Print / PDF Export) */}
    <div id="standee-print-area">
      <div
        style={{
          border: `3px solid ${printStandeeType === 'wifi' ? '#2563eb' : '#4f46e5'}`,
          borderRadius: '24px',
          padding: '38px 28px',
          maxWidth: '460px',
          width: '100%',
          margin: '0 auto',
          textAlign: 'center',
          background: '#ffffff',
          color: '#0f172a',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            background: printStandeeType === 'wifi' ? '#eff6ff' : '#eef2ff',
            color: printStandeeType === 'wifi' ? '#2563eb' : '#4f46e5',
            fontSize: '12px',
            fontWeight: 800,
            padding: '6px 14px',
            borderRadius: '999px',
            marginBottom: '12px',
            border: `1px solid ${printStandeeType === 'wifi' ? '#bfdbfe' : '#c7d2fe'}`,
            letterSpacing: '0.04em',
          }}
        >
          {printStandeeType === 'wifi' ? '📶 LOCAL WI-FI SMART PRINT' : '🌐 SELF-SERVICE SMART PRINT'}
        </div>

        <div style={{ fontSize: '32px', fontWeight: 900, color: '#1e1b4b', margin: '0 0 4px', letterSpacing: '-0.5px' }}>
          NearbyPrint
        </div>

        <div
          style={{
            fontSize: '20px',
            fontWeight: 700,
            color: printStandeeType === 'wifi' ? '#2563eb' : '#4f46e5',
            marginBottom: '22px',
          }}
        >
          {shopName || 'NearbyPrint Counter'}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0' }}>
          <div style={{ padding: '14px', background: '#ffffff', border: '2px solid #e2e8f0', borderRadius: '18px' }}>
            <QRCodeSVG
              value={printStandeeType === 'wifi' ? localPortalUrl : permanentCustomerUrl}
              size={220}
              level="M"
              includeMargin={false}
            />
          </div>
        </div>

        <div style={{ fontSize: '21px', fontWeight: 800, color: '#0f172a', margin: '14px 0 6px' }}>
          Scan to Print — Safe, Easy &amp; Fast
        </div>
        <div style={{ fontSize: '14px', color: '#475569', marginBottom: '18px', fontWeight: 600 }}>
          फ़ोन कैमरा से स्कैन करके सीधे प्रिंट भेजें — सुरक्षित, आसान और तेज़
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-around',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '12px 8px',
            margin: '16px 0',
            fontSize: '12px',
            fontWeight: 700,
            color: '#334155',
          }}
        >
          <span>🔒 100% Safe</span>
          <span>✨ Easy 1-Tap</span>
          <span>⚡ Fast Print</span>
        </div>

        <div
          style={{
            fontFamily: 'monospace',
            fontSize: '12px',
            color: printStandeeType === 'wifi' ? '#2563eb' : '#4f46e5',
            background: printStandeeType === 'wifi' ? '#eff6ff' : '#f5f3ff',
            border: `1px solid ${printStandeeType === 'wifi' ? '#bfdbfe' : '#ddd6fe'}`,
            padding: '8px 14px',
            borderRadius: '8px',
            display: 'inline-block',
            wordBreak: 'break-all',
            marginTop: '6px',
            fontWeight: 600,
          }}
        >
          {printStandeeType === 'wifi' ? localPortalUrl : permanentCustomerUrl}
        </div>

        <div style={{ marginTop: '22px', fontSize: '11px', color: '#64748b', fontWeight: 500 }}>
          Files are automatically deleted immediately after printing.
        </div>
      </div>
    </div>
    </>
  )
}
