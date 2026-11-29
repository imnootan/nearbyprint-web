import React, { useEffect, useState } from 'react'
import { Download, Monitor, Laptop, CheckCircle2, ExternalLink } from 'lucide-react'
import { SiteLayout } from '../components/SiteLayout'
import { AdBanner } from '../components/AdBanner'
import { siteConfig } from '../config/siteConfig'

interface ReleaseInfo {
  version: string
  publishedAt: string
  notes: string
  windowsUrl: string
  macUrl: string
  releasePageUrl: string
}

export default function DownloadPage() {
  const [release, setRelease] = useState<ReleaseInfo>({
    version: siteConfig.github.fallbackVersion,
    publishedAt: '',
    notes: 'Includes Dual Printer Routing, 4×6 Photo & Legal support, Instant QR Counter Portal, and Auto-Delete Privacy.',
    windowsUrl: siteConfig.github.fallbackWindowsUrl,
    macUrl: siteConfig.github.fallbackMacUrl,
    releasePageUrl: siteConfig.github.releasesPageUrl,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetch(siteConfig.github.releasesApiUrl)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!active || !data) return
        const assets: Array<{ name: string; browser_download_url: string }> = Array.isArray(data.assets) ? data.assets : []
        const winAsset = assets.find(a => /\.(exe|msi)$/i.test(a.name))
        const macAsset = assets.find(a => /\.(dmg|app\.tar\.gz)$/i.test(a.name))
        setRelease({
          version: data.tag_name || siteConfig.github.fallbackVersion,
          publishedAt: data.published_at ? new Date(data.published_at).toLocaleDateString() : '',
          notes: data.body ? String(data.body).slice(0, 600) : release.notes,
          windowsUrl: winAsset?.browser_download_url || data.html_url || siteConfig.github.fallbackWindowsUrl,
          macUrl: macAsset?.browser_download_url || data.html_url || siteConfig.github.fallbackMacUrl,
          releasePageUrl: data.html_url || siteConfig.github.releasesPageUrl,
        })
      })
      .catch(() => {
        // Keep fallback values cleanly
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <SiteLayout activePath="/download">
      <section className="bg-gradient-to-b from-[#fbfbfd] to-white pt-16 pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-1 text-xs font-medium text-[#1d1d1f]">
            {loading ? 'Checking latest release…' : `Latest Version: ${release.version}`}
            {release.publishedAt && <span className="text-[#6e6e73]">· {release.publishedAt}</span>}
          </span>

          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#1d1d1f] sm:text-5xl">
            NearbyPrint Desktop App
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#6e6e73]">
            Turn any Windows or macOS shop computer into a zero-cable, QR-powered wireless print counter in under 2 minutes.
          </p>

          {/* Windows & macOS Download Cards */}
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 text-left">
            <div className="rounded-3xl border border-black/[0.08] bg-white p-8 shadow-sm flex flex-col justify-between">
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
                  <Monitor className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-2xl font-semibold text-[#1d1d1f]">Windows 10 / 11</h2>
                <p className="mt-2 text-sm text-[#6e6e73]">
                  64-bit Installer (.exe) with bundled silent PDF &amp; photo print engine. Works with USB &amp; Wi-Fi printers.
                </p>
              </div>
              <a
                href={release.windowsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-[#0071e3] px-6 py-3 text-sm font-medium text-white hover:bg-[#0077ed]"
              >
                <Download className="h-4 w-4" />
                Download for Windows ({release.version})
              </a>
            </div>

            <div className="rounded-3xl border border-black/[0.08] bg-[#f5f5f7] p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1d1d1f] text-white">
                  <Laptop className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-2xl font-semibold text-[#1d1d1f]">macOS (Apple Silicon &amp; Intel)</h2>
                <p className="mt-2 text-sm text-[#6e6e73]">
                  Universal Disk Image (.dmg) for macOS 12 Monterey and newer. Native AirPrint &amp; CUPS printer support.
                </p>
              </div>
              <a
                href={release.macUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] px-6 py-3 text-sm font-medium text-white hover:bg-[#333336]"
              >
                <Download className="h-4 w-4" />
                Download for macOS ({release.version})
              </a>
            </div>
          </div>

          <div className="mt-6">
            <a
              href={release.releasePageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0071e3] hover:underline"
            >
              View all releases &amp; checksums on GitHub <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* 3-Step Setup + System Requirements */}
      <section className="border-t border-black/[0.06] bg-[#f5f5f7] py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="rounded-3xl bg-white p-8 shadow-sm">
            <h3 className="text-xl font-semibold text-[#1d1d1f]">3-Step Shop Setup</h3>
            <ol className="mt-5 space-y-4 text-sm text-[#6e6e73]">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0071e3] text-xs font-semibold text-white">1</span>
                <span><strong className="text-[#1d1d1f]">Install &amp; Launch:</strong> Run the NearbyPrint installer on your counter PC and choose your B&amp;W and Color printers.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0071e3] text-xs font-semibold text-white">2</span>
                <span><strong className="text-[#1d1d1f]">Print Your QR Standee:</strong> Click &ldquo;Print QR Standee&rdquo; inside the app and place it on your desk.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0071e3] text-xs font-semibold text-white">3</span>
                <span><strong className="text-[#1d1d1f]">Accept &amp; Print:</strong> Customers scan the QR code, upload documents or ID cards, and jobs appear instantly in your queue.</span>
              </li>
            </ol>
          </div>

          <div className="rounded-3xl bg-white p-8 shadow-sm">
            <h3 className="text-xl font-semibold text-[#1d1d1f]">System Requirements</h3>
            <ul className="mt-5 space-y-3 text-sm text-[#6e6e73]">
              {[
                'Windows 10 / Windows 11 (64-bit) or macOS 12+',
                'Any Canon, HP, Epson, Brother, or Ricoh USB / Wi-Fi / LAN printer',
                '4 GB RAM and 150 MB free disk space',
                'Internet connection for Cloud QR orders (Local LAN works offline too)',
              ].map(req => (
                <li key={req} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-2xl bg-[#f5f5f7] p-4">
              <p className="text-xs font-semibold text-[#1d1d1f]">Release Notes ({release.version})</p>
              <p className="mt-1 text-xs leading-relaxed text-[#6e6e73] whitespace-pre-line">{release.notes}</p>
            </div>
          </div>
        </div>

        <AdBanner className="mt-12 px-4" />
      </section>
    </SiteLayout>
  )
}
