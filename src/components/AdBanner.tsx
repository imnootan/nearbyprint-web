import React, { useEffect, useRef } from 'react'
import { siteConfig } from '../config/siteConfig'

interface AdBannerProps {
  slot?: string
  format?: 'auto' | 'horizontal' | 'rectangle'
  className?: string
}

let adsenseScriptLoaded = false

function isCustomerUploadRoute(): boolean {
  if (typeof window === 'undefined') return true
  const path = window.location.pathname.toLowerCase()
  const search = window.location.search.toLowerCase()
  return (
    path.startsWith('/upload') ||
    path.startsWith('/portal') ||
    path.startsWith('/shop') ||
    path.startsWith('/admin') ||
    search.includes('shop=')
  )
}

export const AdBanner: React.FC<AdBannerProps> = ({
  slot = siteConfig.adsense.defaultSlot,
  format = 'auto',
  className = '',
}) => {
  const adRef = useRef<HTMLModElement>(null)
  const clientId = siteConfig.adsense.clientId
  const blockedRoute = isCustomerUploadRoute()

  useEffect(() => {
    if (blockedRoute || !clientId) return

    if (!adsenseScriptLoaded) {
      const existing = document.getElementById('google-adsense-script')
      if (!existing) {
        const script = document.createElement('script')
        script.id = 'google-adsense-script'
        script.async = true
        script.crossOrigin = 'anonymous'
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`
        document.head.appendChild(script)
      }
      adsenseScriptLoaded = true
    }

    try {
      const w = window as unknown as { adsbygoogle?: unknown[] }
      w.adsbygoogle = w.adsbygoogle || []
      w.adsbygoogle.push({})
    } catch {
      // Ignore AdSense push errors in dev / blocked environments
    }
  }, [blockedRoute, clientId])

  if (blockedRoute) return null

  // Before AdSense clientId is configured, render a clean, lightweight reserved slot
  if (!clientId) {
    return (
      <div
        className={`mx-auto max-w-4xl rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-center ${className}`}
      >
        <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
          Sponsored · NearbyPrint Free Tools
        </span>
      </div>
    )
  }

  return (
    <div className={`mx-auto max-w-4xl overflow-hidden text-center ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={clientId}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  )
}
