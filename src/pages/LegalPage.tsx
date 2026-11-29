import React from 'react'
import { SiteLayout } from '../components/SiteLayout'
import { siteConfig } from '../config/siteConfig'

interface LegalPageProps {
  type: 'privacy' | 'terms' | 'about'
}

export default function LegalPage({ type }: LegalPageProps) {
  const path =
    type === 'privacy' ? '/privacy-policy' : type === 'terms' ? '/terms' : '/about'

  return (
    <SiteLayout activePath={path}>
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        {type === 'privacy' && (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">Legal</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-[#6e6e73]">Last updated: November 2026 · {siteConfig.domain}</p>

            <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#424245]">
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">1. Overview</h2>
                <p className="mt-2">
                  At NearbyPrint ({siteConfig.domain}), we take document privacy seriously. Whether you use our free
                  browser-based printing tools (/tools) or upload a document to a local print shop (/upload), your files
                  are handled strictly for printing and formatting.
                </p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">2. Client-Side Print Tools (/tools)</h2>
                <p className="mt-2">
                  All image cropping, ID card layout generation, passport photo sheet creation, and Image-to-PDF
                  compression on our /tools page run 100% locally inside your browser. Your photos and documents are
                  never uploaded to our servers when using these tools.
                </p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">3. Counter Upload &amp; Auto-Deletion</h2>
                <p className="mt-2">
                  When you scan a shop&apos;s QR code and submit a file to print, the file is transmitted securely to
                  temporary storage solely so the shop&apos;s NearbyPrint desktop app can spool it to the printer.
                  Once printed or rejected, the temporary file is automatically deleted.
                </p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">4. Cookies &amp; Advertising</h2>
                <p className="mt-2">
                  We use local storage only for user preferences (such as selected language). Informational pages
                  (/, /tools, /guides, /download) may display Google AdSense ads, which may use cookies in accordance
                  with Google&apos;s Privacy Policy. Ad scripts are never loaded on customer QR upload pages (/upload).
                </p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">5. Contact</h2>
                <p className="mt-2">
                  For any privacy questions, contact {siteConfig.creator.name} at{' '}
                  <a href={`mailto:${siteConfig.creator.email}`} className="text-[#0071e3] hover:underline">
                    {siteConfig.creator.email}
                  </a>.
                </p>
              </section>
            </div>
          </>
        )}

        {type === 'terms' && (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">Legal</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
              Terms of Service
            </h1>
            <p className="mt-2 text-xs text-[#6e6e73]">Last updated: November 2026 · {siteConfig.domain}</p>

            <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#424245]">
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">1. Acceptance of Terms</h2>
                <p className="mt-2">
                  By accessing NearbyPrint ({siteConfig.domain}), using our free browser tools, or installing the
                  NearbyPrint Desktop application, you agree to these Terms of Service.
                </p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">2. Acceptable Use</h2>
                <p className="mt-2">
                  You agree to use NearbyPrint only for lawful document printing and personal formatting purposes.
                  Automated abuse, spamming print queues, or uploading malicious files is strictly prohibited.
                </p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">3. Disclaimer of Warranties</h2>
                <p className="mt-2">
                  NearbyPrint is provided &ldquo;as is&rdquo; without warranties of any kind. Shopkeepers are solely
                  responsible for their physical printers, paper stock, and verifying customer print jobs before printing.
                </p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-[#1d1d1f]">4. Contact</h2>
                <p className="mt-2">
                  Questions regarding these terms can be sent to{' '}
                  <a href={`mailto:${siteConfig.creator.email}`} className="text-[#0071e3] hover:underline">
                    {siteConfig.creator.email}
                  </a>.
                </p>
              </section>
            </div>
          </>
        )}

        {type === 'about' && (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">About</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
              About NearbyPrint
            </h1>

            <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#424245]">
              <p>
                <strong>NearbyPrint</strong> was created by <strong>{siteConfig.creator.name}</strong> to solve a
                daily headache at local photocopy shops, cyber cafes, and college print counters: customers having to
                save the shopkeeper&apos;s phone number on WhatsApp, share Wi-Fi passwords, or plug in untrusted USB
                drives just to print a two-page PDF or an Aadhaar card.
              </p>
              <p>
                With NearbyPrint, a shopkeeper installs a lightweight desktop app on Windows or macOS and places a
                single QR standee on the counter. Customers scan, auto-crop ID cards in crisp CR80 dimensions, and
                print in seconds — while temporary files are automatically deleted once printed.
              </p>
              <p>
                Alongside the desktop counter app, NearbyPrint provides free, 100% browser-based tools for students
                and shopkeepers, including our Aadhaar/ID Card A4 Sheet Maker, Passport Photo Sheet Maker, and
                Image-to-PDF Compressor.
              </p>
              <p>
                Reach out anytime at{' '}
                <a href={`mailto:${siteConfig.creator.email}`} className="text-[#0071e3] hover:underline">
                  {siteConfig.creator.email}
                </a>.
              </p>
            </div>
          </>
        )}
      </article>
    </SiteLayout>
  )
}
