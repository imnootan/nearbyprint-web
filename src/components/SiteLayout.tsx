import React, { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { navigateTo, siteConfig } from '../config/siteConfig'

interface SiteLayoutProps {
  children: React.ReactNode
  activePath?: string
}

const NAV_ITEMS = [
  { label: 'Tools', path: '/tools' },
  { label: 'Download', path: '/download' },
  { label: 'Guides', path: '/guides' },
  { label: 'Help', path: '/help' },
]

export const SiteLayout: React.FC<SiteLayoutProps> = ({ children, activePath = '/' }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const go = (path: string) => {
    setMobileMenuOpen(false)
    navigateTo(path)
  }

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f] antialiased selection:bg-blue-600 selection:text-white flex flex-col">
      {/* Apple-style Frosted Glass Sticky Navbar */}
      <header className="sticky top-0 z-50 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => go('/')}
            className="flex items-center gap-2.5 text-left group"
          >
            <img
              src="/logo.png"
              alt="NearbyPrint Logo"
              className="h-7 w-7 rounded-lg object-contain shadow-sm ring-1 ring-black/5"
            />
            <span className="text-[15px] font-semibold tracking-tight text-[#1d1d1f]">
              {siteConfig.brandName}
            </span>
          </button>

          {/* Desktop Center Nav */}
          <nav className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map(item => {
              const isActive = activePath.startsWith(item.path)
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => go(item.path)}
                  className={`text-xs font-medium tracking-tight transition-colors ${
                    isActive
                      ? 'text-[#0071e3]'
                      : 'text-[#1d1d1f]/75 hover:text-[#1d1d1f]'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>

          {/* Right CTA + Mobile Menu Toggle */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => go('/shop-panel')}
              className="hidden sm:inline-flex items-center rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#333336] active:scale-[0.98]"
            >
              Shopkeeper Login
            </button>
            <button
              type="button"
              aria-label="Toggle Menu"
              onClick={() => setMobileMenuOpen(v => !v)}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-full border border-black/10 text-[#1d1d1f]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-black/[0.06] bg-white/95 backdrop-blur-xl px-4 py-4 space-y-1">
            {NAV_ITEMS.map(item => (
              <button
                key={item.path}
                type="button"
                onClick={() => go(item.path)}
                className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                  activePath.startsWith(item.path)
                    ? 'bg-blue-50 text-[#0071e3]'
                    : 'text-[#1d1d1f] hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => go('/shop-panel')}
              className="mt-2 block w-full rounded-full bg-[#1d1d1f] px-4 py-2.5 text-center text-sm font-medium text-white"
            >
              Shopkeeper Login
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Minimalist Apple-style Footer */}
      <footer className="border-t border-black/[0.06] bg-[#f5f5f7] text-[#6e6e73]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 pb-8 border-b border-black/[0.08]">
            <div>
              <h3 className="text-xs font-semibold text-[#1d1d1f] mb-3">Product</h3>
              <ul className="space-y-2 text-xs">
                <li><button type="button" onClick={() => go('/')} className="hover:text-[#1d1d1f]">Home</button></li>
                <li><button type="button" onClick={() => go('/download')} className="hover:text-[#1d1d1f]">Download App</button></li>
                <li><button type="button" onClick={() => go('/shop-panel')} className="hover:text-[#1d1d1f]">Shopkeeper Login</button></li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#1d1d1f] mb-3">Free Print Tools</h3>
              <ul className="space-y-2 text-xs">
                <li><button type="button" onClick={() => go('/tools')} className="hover:text-[#1d1d1f]">ID Card A4 Sheet Maker</button></li>
                <li><button type="button" onClick={() => go('/tools')} className="hover:text-[#1d1d1f]">Passport Photo Maker</button></li>
                <li><button type="button" onClick={() => go('/tools')} className="hover:text-[#1d1d1f]">Image to PDF & Compressor</button></li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#1d1d1f] mb-3">Resources</h3>
              <ul className="space-y-2 text-xs">
                <li><button type="button" onClick={() => go('/guides')} className="hover:text-[#1d1d1f]">Printing Guides</button></li>
                <li><button type="button" onClick={() => go('/help')} className="hover:text-[#1d1d1f]">Help & Troubleshooting</button></li>
                <li><button type="button" onClick={() => go('/about')} className="hover:text-[#1d1d1f]">About NearbyPrint</button></li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-[#1d1d1f] mb-3">Legal & Contact</h3>
              <ul className="space-y-2 text-xs">
                <li><button type="button" onClick={() => go('/privacy-policy')} className="hover:text-[#1d1d1f]">Privacy Policy</button></li>
                <li><button type="button" onClick={() => go('/terms')} className="hover:text-[#1d1d1f]">Terms of Service</button></li>
                <li>
                  <a href={`mailto:${siteConfig.creator.email}`} className="hover:text-[#1d1d1f]">
                    {siteConfig.creator.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px]">
            <p>
              © {new Date().getFullYear()} {siteConfig.brandName} ({siteConfig.domain.replace('https://', '')}). All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <span>Built by <strong className="font-medium text-[#1d1d1f]">{siteConfig.creator.name}</strong></span>
              <a href={siteConfig.creator.githubUrl} target="_blank" rel="noreferrer" className="hover:text-[#1d1d1f]">
                GitHub
              </a>
              <a href={siteConfig.creator.instagramUrl} target="_blank" rel="noreferrer" className="hover:text-[#1d1d1f]">
                Instagram ({siteConfig.creator.instagramHandle})
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
