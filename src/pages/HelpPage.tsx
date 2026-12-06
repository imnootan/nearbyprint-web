import React, { useEffect, useState } from 'react'
import { Mail, Github, Instagram, HelpCircle, Send, CheckCircle2, Copy, Check, Heart, QrCode } from 'lucide-react'
import { SiteLayout } from '../components/SiteLayout'
import { siteConfig } from '../config/siteConfig'
import { supabase, SupporterRecord } from '../supabaseClient'

const FAQS = [
  {
    q: 'Customer ko "Counter Offline" dikh raha hai toh kya karein?',
    a: 'Ensure karein ki aapke counter PC par NearbyPrint Desktop App khula hua hai aur internet se connected hai. App har kuch seconds me online heartbeat bhejta hai. Agar app band hai toh use open karein aur 5 second baad customer page refresh karein.',
  },
  {
    q: 'Printer connect kaise karein (B&W aur Color alag-alag)?',
    a: 'NearbyPrint app me Dual Printer Assignment section me jayein. Wahan aapke Windows/Mac par installed saare USB aur Wi-Fi printers ki list dikhegi. B&W ke liye Laser printer aur Color/Photo ke liye Inkjet printer select karein.',
  },
  {
    q: '4×6 Photo ya ID Card ka size sahi nahi aa raha?',
    a: 'Customer upload page par "4×6 Photo" aur sahi Orientation (Portrait/Landscape) select karein. Saath hi Windows Printer Preferences me printer tray me 4×6 paper load hone ki pushti karein.',
  },
  {
    q: 'Kya customer ko print bhejne ke liye app install ya Wi-Fi password chahiye?',
    a: 'Bilkul nahi! Customer sirf apne phone camera se counter par rakha QR code scan karta hai aur mobile browser (Chrome/Safari) me bina kisi login ya Wi-Fi password ke document upload kar deta hai.',
  },
]

export default function HelpPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const [copiedUpi, setCopiedUpi] = useState(false)
  const [qrImgError, setQrImgError] = useState(false)
  const [supporters, setSupporters] = useState<SupporterRecord[]>([])
  const [loadingSupporters, setLoadingSupporters] = useState(true)

  useEffect(() => {
    const fetchSupporters = async () => {
      try {
        const { data } = await supabase
          .from('supporters')
          .select('id, name, shop_or_city, created_at')
          .order('created_at', { ascending: false })
        if (data) setSupporters(data as SupporterRecord[])
      } catch {
        // Ignore if table not migrated yet
      } finally {
        setLoadingSupporters(false)
      }
    }
    fetchSupporters()
  }, [])

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(siteConfig.support.upiId)
    setCopiedUpi(true)
    setTimeout(() => setCopiedUpi(false), 2000)
  }

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !message.trim()) return
    const subject = encodeURIComponent(`NearbyPrint Support Request from ${name.trim()}`)
    const body = encodeURIComponent(`Name: ${name.trim()}\nEmail: ${email.trim() || 'Not provided'}\n\nMessage:\n${message.trim()}`)
    window.location.href = `mailto:${siteConfig.creator.email}?subject=${subject}&body=${body}`
    setSent(true)
  }

  return (
    <SiteLayout activePath="/help">
      <section className="bg-[#fbfbfd] pt-16 pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">Help &amp; Support</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[#1d1d1f]">
              How can we help?
            </h1>
            <p className="mt-3 text-base text-[#6e6e73]">
              Quick troubleshooting answers and direct contact with the creator of NearbyPrint.
            </p>
          </div>

          {/* Troubleshooting FAQs */}
          <div className="mt-12 space-y-4">
            <h2 className="text-lg font-semibold text-[#1d1d1f] flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-[#0071e3]" />
              Frequently Asked Questions
            </h2>
            {FAQS.map(item => (
              <div key={item.q} className="rounded-2xl border border-black/[0.07] bg-white p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-[#1d1d1f]">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">{item.a}</p>
              </div>
            ))}
          </div>

          {/* Support NearbyPrint — Scan to Pay + Live Supporters Wall */}
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Scan to Pay QR Card */}
            <div className="rounded-3xl border border-black/[0.08] bg-white p-7 shadow-sm flex flex-col items-center text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-3 py-1 text-[11px] font-semibold text-[#0071e3]">
                <QrCode className="h-3.5 w-3.5" />
                UPI Support
              </span>
              <h2 className="mt-3 text-lg font-semibold tracking-tight text-[#1d1d1f]">
                Support NearbyPrint — Scan to Pay
              </h2>

              <div className="mt-5 rounded-3xl bg-gradient-to-br from-indigo-500/10 via-[#fbfbfd] to-purple-500/10 p-3 ring-1 ring-black/[0.06] shadow-sm transition-transform duration-300 hover:scale-[1.02]">
                <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/[0.04]">
                  {!qrImgError ? (
                    <img
                      src={siteConfig.support.qrImagePath}
                      alt="Support NearbyPrint UPI QR"
                      onError={() => setQrImgError(true)}
                      className="w-52 max-h-64 rounded-xl object-contain bg-white mx-auto"
                    />
                  ) : (
                    <div className="h-44 w-44 rounded-xl bg-white border border-dashed border-black/15 flex flex-col items-center justify-center p-4 text-xs text-[#6e6e73]">
                      <QrCode className="h-10 w-10 text-[#0071e3] mb-2 opacity-70" />
                      <span>QR Image (`public/donate-qr.png`)</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-full border border-black/10 bg-[#fbfbfd] px-3.5 py-1.5">
                <span className="font-mono text-xs font-semibold text-[#1d1d1f] select-all">
                  {siteConfig.support.upiId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#0077ed] transition-colors"
                >
                  {copiedUpi ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedUpi ? 'Copied!' : 'Copy UPI ID'}
                </button>
              </div>

              <p className="mt-3 text-xs text-[#6e6e73] leading-relaxed">
                Scan with any UPI app (PhonePe, GPay, Paytm) to support development.
              </p>
            </div>

            {/* ❤️ Our Supporters Live Wall */}
            <div className="rounded-3xl border border-black/[0.08] bg-white p-7 shadow-sm flex flex-col">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold tracking-tight text-[#1d1d1f] flex items-center gap-2">
                  <Heart className="h-5 w-5 text-rose-500 fill-rose-500" />
                  Our Supporters
                </h2>
                <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600">
                  {supporters.length} {supporters.length === 1 ? 'Supporter' : 'Supporters'}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#6e6e73]">
                Shop owners &amp; community members helping keep NearbyPrint fast and accessible.
              </p>

              <div className="mt-5 flex-1 overflow-y-auto max-h-64 space-y-2.5 pr-1">
                {loadingSupporters ? (
                  <p className="text-xs text-[#6e6e73] py-8 text-center">Loading supporters…</p>
                ) : supporters.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/10 bg-[#fbfbfd] p-6 text-center text-xs text-[#6e6e73]">
                    Be the first supporter on our wall!
                  </div>
                ) : (
                  supporters.map(sup => (
                    <div
                      key={sup.id}
                      className="flex items-center justify-between rounded-2xl border border-black/[0.06] bg-[#fbfbfd] px-4 py-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-xs font-bold text-rose-600">
                          {sup.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#1d1d1f] truncate">{sup.name}</div>
                          {sup.shop_or_city && (
                            <div className="text-[11px] text-[#6e6e73] truncate">{sup.shop_or_city}</div>
                          )}
                        </div>
                      </div>
                      <Heart className="h-3.5 w-3.5 shrink-0 text-rose-400 fill-rose-400" />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Quick Contact + Creator Card */}
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-5">
            <div className="md:col-span-3 rounded-3xl border border-black/[0.08] bg-white p-7 shadow-sm">
              <h2 className="text-lg font-semibold text-[#1d1d1f]">Send a Quick Message</h2>
              <p className="mt-1 text-xs text-[#6e6e73]">
                Report a bug, request a feature, or ask for shop setup assistance.
              </p>

              {sent ? (
                <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-sm text-emerald-800 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                  <div>
                    <p className="font-semibold">Email draft opened!</p>
                    <p className="mt-1 text-xs">
                      You can also reach us directly at <span className="font-medium">{siteConfig.creator.email}</span>.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1d1d1f] mb-1">Your Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="e.g. Rahul Kumar"
                      className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#0071e3]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1d1d1f] mb-1">Your Email (Optional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#0071e3]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1d1d1f] mb-1">Message</label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      placeholder="Describe your question or issue…"
                      className="w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-[#0071e3]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#0077ed]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send Message
                  </button>
                </form>
              )}
            </div>

            <div className="md:col-span-2 rounded-3xl bg-[#1d1d1f] p-7 text-white flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">Developer</p>
                <h2 className="mt-2 text-2xl font-semibold">{siteConfig.creator.name}</h2>
                <p className="mt-1 text-xs text-white/70">{siteConfig.creator.role}</p>
                <p className="mt-4 text-xs leading-relaxed text-white/75">
                  NearbyPrint is independently engineered to help photocopy shops, cyber cafes, and students print faster without compromising document privacy.
                </p>
              </div>
              <div className="mt-6 space-y-2.5 text-xs">
                <a href={`mailto:${siteConfig.creator.email}`} className="flex items-center gap-2 text-white/90 hover:text-white">
                  <Mail className="h-4 w-4 text-blue-400" />
                  {siteConfig.creator.email}
                </a>
                <a href={siteConfig.creator.githubUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-white/90 hover:text-white">
                  <Github className="h-4 w-4 text-white/80" />
                  {siteConfig.creator.githubHandle}
                </a>
                <a href={siteConfig.creator.instagramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-white/90 hover:text-white">
                  <Instagram className="h-4 w-4 text-pink-400" />
                  {siteConfig.creator.instagramHandle}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  )
}
