import React from 'react'
import { QrCode, ScanLine, ShieldCheck, Printer, ArrowRight, Sparkles, Github, Mail, Instagram } from 'lucide-react'
import { SiteLayout } from '../components/SiteLayout'
import { AdBanner } from '../components/AdBanner'
import { navigateTo, siteConfig } from '../config/siteConfig'

export default function HomePage() {
  return (
    <SiteLayout activePath="/">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#fbfbfd] via-white to-[#f5f5f7]/60 pt-20 pb-24 sm:pt-28 sm:pb-32">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1d1d1f] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Built for Photocopy Shops, Cyber Cafes &amp; Students
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight text-[#1d1d1f] sm:text-6xl sm:leading-[1.06]">
            Print from anywhere in the shop.
            <span className="block bg-gradient-to-r from-[#0071e3] via-[#2563eb] to-[#0ea5e9] bg-clip-text text-transparent">
              Zero cables. Zero Wi-Fi passwords.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#6e6e73] sm:text-xl">
            Customers simply scan your counter QR code, enhance ID cards or documents right in their browser,
            and send print jobs directly to your shop printer — without WhatsApp clutter or sharing your Wi-Fi password.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => navigateTo('/download')}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#0071e3] px-7 py-3.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[#0077ed] active:scale-[0.98]"
            >
              Download Desktop App
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/tools')}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-black/15 bg-white px-7 py-3.5 text-sm font-medium text-[#1d1d1f] transition-all hover:bg-[#f5f5f7] active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4 text-[#0071e3]" />
              Open Free Print Tools
            </button>
          </div>
        </div>
      </section>

      {/* Bento Grid Showcase */}
      <section className="py-20 sm:py-24 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-12 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
              Designed for Speed &amp; Privacy
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
              Everything a modern print counter needs.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-6">
            {/* Card 1: Large */}
            <div className="md:col-span-4 rounded-3xl bg-[#f5f5f7] p-8 sm:p-10 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0071e3] text-white shadow-sm">
                  <QrCode className="h-5 w-5" />
                </div>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight text-[#1d1d1f]">
                  Instant QR Scan-to-Print
                </h3>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#6e6e73]">
                  Place a NearbyPrint standee on your desk. Customers scan with any phone camera and upload PDFs, photos,
                  or ID cards in under a second — no app install, no WhatsApp number exchange, and no Wi-Fi password required.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-2">
                {['Works on Android & iPhone', 'Local LAN + Cloud', 'Zero Customer Login'].map(tag => (
                  <span key={tag} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-[#1d1d1f] shadow-sm">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Card 2: Dark contrast */}
            <div className="md:col-span-2 rounded-3xl bg-[#1d1d1f] p-8 sm:p-10 text-white flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-blue-400">
                  <ScanLine className="h-5 w-5" />
                </div>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight">
                  Smart ID Card Auto-Crop
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">
                  Automatic 4-corner perspective straightening and shadow-removal filters align Aadhaar, PAN, and Voter IDs
                  onto exact CR80 (85.6 × 54 mm) dimensions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('/tools')}
                className="mt-8 inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Try ID Card Maker Free <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Card 3 */}
            <div className="md:col-span-2 rounded-3xl bg-[#f5f5f7] p-8 sm:p-10 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="mt-6 text-xl font-semibold tracking-tight text-[#1d1d1f]">
                  Auto-Delete Privacy
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#6e6e73]">
                  Unlike WhatsApp chat history, NearbyPrint automatically purges temporary customer documents immediately
                  after the print job completes or is rejected.
                </p>
              </div>
            </div>

            {/* Card 4: Wide */}
            <div className="md:col-span-4 rounded-3xl border border-black/[0.08] bg-white p-8 sm:p-10 flex flex-col justify-between shadow-sm transition-transform duration-300 hover:-translate-y-0.5">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white">
                  <Printer className="h-5 w-5" />
                </div>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight text-[#1d1d1f]">
                  Dual Printer Routing (B&amp;W + Color)
                </h3>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#6e6e73]">
                  Assign your fast Laser printer for Black &amp; White documents and your Inkjet/Photo printer for Color or
                  4×6 photo sheets. NearbyPrint routes every incoming job to the right hardware automatically.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigateTo('/download')}
                  className="text-xs font-semibold text-[#0071e3] hover:underline"
                >
                  Download for Windows &amp; macOS →
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('/guides')}
                  className="text-xs font-semibold text-[#1d1d1f]/70 hover:text-[#1d1d1f]"
                >
                  Read Shop Setup Guides →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Free Tools Strip */}
      <section className="bg-[#f5f5f7] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">100% Free &amp; Private</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f]">
                Browser-Based Print Tools
              </h2>
              <p className="mt-2 text-sm text-[#6e6e73]">
                Runs locally inside your browser — zero server uploads, instant 300 DPI downloads.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('/tools')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#333336]"
            >
              Open All Tools <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: 'Aadhaar & ID Card A4 Maker',
                desc: 'Place front and back photos in exact CR80 (85.6 × 54 mm) size on a single A4 JPG or PDF.',
                badge: 'Most Popular',
              },
              {
                title: 'Passport Photo Sheet Maker',
                desc: 'Generate 6, 8, or 12 crisp 3.5 × 4.5 cm passport photos with cut borders on A4 or 4×6.',
                badge: '300 DPI Ready',
              },
              {
                title: 'Image to PDF & Compressor',
                desc: 'Combine multiple JPG/PNG pages into one clean A4 PDF or reduce file size for online forms.',
                badge: 'Multi-Page PDF',
              },
            ].map(tool => (
              <div
                key={tool.title}
                onClick={() => navigateTo('/tools')}
                className="cursor-pointer rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/[0.05] transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0071e3]">
                  {tool.badge}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-[#1d1d1f]">{tool.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#6e6e73]">{tool.desc}</p>
              </div>
            ))}
          </div>

          <AdBanner className="mt-12" />
        </div>
      </section>

      {/* Creator / Developer Card */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="rounded-3xl border border-black/[0.08] bg-[#fbfbfd] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">Creator &amp; Support</p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#1d1d1f]">
                {siteConfig.creator.name}
              </h2>
              <p className="mt-1 text-sm text-[#6e6e73]">
                {siteConfig.creator.role} · Building fast, privacy-first printing tools for local shops.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`mailto:${siteConfig.creator.email}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-[#1d1d1f] hover:bg-slate-50"
              >
                <Mail className="h-3.5 w-3.5 text-[#0071e3]" />
                {siteConfig.creator.email}
              </a>
              <a
                href={siteConfig.creator.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-[#1d1d1f] hover:bg-slate-50"
              >
                <Github className="h-3.5 w-3.5" />
                GitHub
              </a>
              <a
                href={siteConfig.creator.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-[#1d1d1f] hover:bg-slate-50"
              >
                <Instagram className="h-3.5 w-3.5 text-pink-600" />
                {siteConfig.creator.instagramHandle}
              </a>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  )
}
