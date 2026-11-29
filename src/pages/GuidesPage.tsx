import React, { useState } from 'react'
import { BookOpen, Clock, ArrowLeft } from 'lucide-react'
import { SiteLayout } from '../components/SiteLayout'
import { AdBanner } from '../components/AdBanner'

interface GuideArticle {
  id: string
  title: string
  readTime: string
  category: string
  summary: string
  sections: Array<{ heading: string; body: string }>
}

const ARTICLES: GuideArticle[] = [
  {
    id: 'aadhaar-pan-a4',
    title: 'How to Print Aadhaar & PAN Card Front-Back on Single A4 Page',
    readTime: '4 min read',
    category: 'ID Card Printing',
    summary:
      'Learn the exact CR80 card dimensions (85.6 × 54 mm), alignment tips, and shadow-removal steps to print crisp Aadhaar and PAN cards on one A4 sheet.',
    sections: [
      {
        heading: 'Why Standardizing CR80 Size Matters',
        body: 'Most government and bank ID cards in India — including Aadhaar, PAN, Voter ID, and Driving Licenses — follow the international ISO/IEC 7810 ID-1 (CR80) standard of 85.60 mm × 53.98 mm. When customers take a phone photo of their card and send it over WhatsApp, the shopkeeper often has to manually resize it inside Photoshop or MS Word. If the scale is even slightly off, the card will not fit inside a standard lamination pouch.',
      },
      {
        heading: 'Step 1: Capture Clean, Straight Photos',
        body: 'Place the ID card on a contrasting, well-lit surface such as a dark wooden desk. Avoid overhead flash glare directly on glossy PVC cards. Using NearbyPrint’s built-in 4-corner perspective cropper, you can straighten tilted camera angles in seconds so all four edges are parallel.',
      },
      {
        heading: 'Step 2: Remove Shadows with Adaptive Filtering',
        body: 'Phone cameras often cast a hand shadow across half of the card. Instead of increasing global brightness (which washes out small text and QR codes), use an adaptive threshold or shadow-removal filter like NearbyPrint’s Crisp B&W or Magic Color mode. This keeps the paper background pure white while preserving the sharpness of the 12-digit Aadhaar number and QR code.',
      },
      {
        heading: 'Step 3: Upper Half vs. Center Placement on A4',
        body: 'In photocopy shops, placing both the Front and Back cards stacked in the upper half of an A4 sheet is standard practice. It leaves the lower half of the A4 sheet clean so you can reuse the bottom half for another customer’s card later, cutting paper waste in half. At 300 DPI, an A4 sheet is 2480 × 3508 pixels, and each CR80 card occupies 1011 × 637 pixels.',
      },
    ],
  },
  {
    id: 'wireless-prints-no-wifi',
    title: 'How Photocopy Shops Can Accept Wireless Prints Without Sharing Wi-Fi',
    readTime: '5 min read',
    category: 'Shop Workflow',
    summary:
      'Stop giving out your shop Wi-Fi password or personal WhatsApp number. Discover how QR-based local and cloud print routing speeds up your counter.',
    sections: [
      {
        heading: 'The Hidden Cost of WhatsApp & USB Drives',
        body: 'Every photocopy shop owner knows the daily bottleneck: a customer asks for your WhatsApp number, waits for the OTP or contact save, sends 6 separate photos, and then asks you to find the right PDF among dozens of chats. Meanwhile, plugging customer USB pen drives into your main billing PC exposes your system to malware and shortcut viruses.',
      },
      {
        heading: 'Why Sharing Your Shop Wi-Fi Password Is Risky',
        body: 'If you let 50 customers a day connect to your shop Wi-Fi router just to use AirPrint or Wi-Fi Direct, your local network bandwidth slows down and unauthorized devices sit on the same subnet as your billing PC and printers.',
      },
      {
        heading: 'How QR Scan-to-Print Solves Both Problems',
        body: 'With NearbyPrint, your shop PC runs a lightweight desktop receiver connected to your USB or network printers. You print one QR standee and keep it on the counter. Customers scan the QR code with their mobile data or any network — no Wi-Fi password needed — and upload their PDF or photo directly in their mobile browser.',
      },
      {
        heading: 'Dual Printer Routing Saves Manual Clicking',
        body: 'Customers choose Black & White or Color on their phone before submitting. When you click Accept on your counter PC, NearbyPrint automatically routes B&W jobs to your fast Laser printer and Color jobs to your Inkjet printer, eliminating accidental color prints on expensive ink.',
      },
    ],
  },
  {
    id: 'document-privacy-auto-delete',
    title: 'Document Privacy: Why Auto-Deleting Print Files Matters',
    readTime: '4 min read',
    category: 'Security & Privacy',
    summary:
      'Customer Aadhaar cards, bank statements, and exam admit cards should never sit in Downloads or WhatsApp folders forever. Here is how zero-retention printing builds trust.',
    sections: [
      {
        heading: 'What Happens to Files Sent Over Chat Apps?',
        body: 'When a customer sends their Aadhaar card, PAN card, or property agreement over WhatsApp or Telegram to a cyber cafe, a copy of that sensitive document remains inside the shop PC’s Downloads folder and chat backup indefinitely. Over months, thousands of personal identity documents accumulate on a shared computer.',
      },
      {
        heading: 'Why Customers Prefer Privacy-First Print Counters',
        body: 'Students, working professionals, and families are increasingly cautious about where their KYC documents are stored. Advertising "Auto-Deleted After Printing" right on your counter QR standee immediately builds confidence and sets your shop apart.',
      },
      {
        heading: 'How NearbyPrint Enforces Auto-Deletion',
        body: 'NearbyPrint treats every uploaded file as ephemeral. When a job is submitted via the cloud portal, it is stored temporarily only until the shopkeeper prints or rejects it. The moment the print command finishes spooling to the Windows or macOS print queue, the desktop app deletes both the temporary local spool file and the cloud storage object.',
      },
      {
        heading: 'Client-Side Tools Keep Data on Your Own Device',
        body: 'For formatting tasks like our ID Card A4 Sheet Maker, Passport Photo Maker, and Image-to-PDF Compressor on nearbyprint.in/tools, zero bytes are sent to any server — all canvas rendering happens strictly inside your browser.',
      },
    ],
  },
  {
    id: 'paper-dpi-settings',
    title: 'Best Paper & DPI Settings for Crisp Black & White and Color Prints',
    readTime: '5 min read',
    category: 'Print Quality',
    summary:
      'Understand 300 DPI pixel dimensions for A4, Legal, and 4×6 photo paper so your prints never come out blurry, stretched, or clipped.',
    sections: [
      {
        heading: 'What 300 DPI Means in Pixels',
        body: 'DPI stands for Dots Per Inch. While phone screens look fine at 72–96 PPI, physical printers require 300 DPI for sharp text, barcodes, and passport faces. At 300 DPI, an A4 sheet (8.27 × 11.69 inches) equals 2480 × 3508 pixels, US Legal (8.5 × 14 inches) equals 2550 × 4200 pixels, and a 4×6 photo card equals 1200 × 1800 pixels.',
      },
      {
        heading: 'Choosing the Right Paper Size',
        body: 'Use A4 (75–80 GSM) for everyday forms, admit cards, and ID card Xerox sheets. Use Legal (8.5 × 14 in) for court affidavits, land deeds, and long legal contracts so text is never scaled down awkwardly. Use 4×6 glossy photo paper (180–260 GSM) for passport photo grids and customer snapshots.',
      },
      {
        heading: 'Preventing Blurry Scaling Issues',
        body: 'Always match the paper size selected in the web portal with the physical paper loaded in your printer tray. Sending an A4 image to a 4×6 tray without matching page bounds causes clipping or tiny margins. NearbyPrint passes explicit PaperSize and Orientation metadata directly to your printer driver.',
      },
      {
        heading: 'Optimizing B&W vs. Color Jobs',
        body: 'For scanned phone photos of notes or documents, always apply a Crisp B&W shadow-removal filter before printing on a monochrome laser printer. Gray backgrounds waste toner and make text harder to read, whereas clean white backgrounds print faster and look like original photocopies.',
      },
    ],
  },
]

export default function GuidesPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const activeArticle = ARTICLES.find(a => a.id === selectedId) || null

  return (
    <SiteLayout activePath="/guides">
      <section className="bg-[#fbfbfd] pt-14 pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          {!activeArticle ? (
            <>
              <div className="text-center mb-12">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">Knowledge Hub</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-5xl">
                  Printing &amp; Shop Setup Guides
                </h1>
                <p className="mx-auto mt-3 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
                  Practical guides for photocopy shops, cyber cafes, and students to get sharper prints in less time.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {ARTICLES.map(article => (
                  <article
                    key={article.id}
                    onClick={() => setSelectedId(article.id)}
                    className="cursor-pointer rounded-3xl border border-black/[0.07] bg-white p-7 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-medium text-[#6e6e73]">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[#0071e3] font-semibold">
                          {article.category}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {article.readTime}
                        </span>
                      </div>
                      <h2 className="mt-4 text-lg font-semibold leading-snug text-[#1d1d1f]">
                        {article.title}
                      </h2>
                      <p className="mt-2 text-xs leading-relaxed text-[#6e6e73]">
                        {article.summary}
                      </p>
                    </div>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3]">
                      <BookOpen className="h-3.5 w-3.5" /> Read Full Guide →
                    </span>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-3xl border border-black/[0.08] bg-white p-7 sm:p-10 shadow-sm">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3] hover:underline mb-6"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to All Guides
              </button>

              <div className="flex items-center gap-3 text-xs text-[#6e6e73]">
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-[#0071e3]">
                  {activeArticle.category}
                </span>
                <span>{activeArticle.readTime}</span>
              </div>

              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-4xl">
                {activeArticle.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#6e6e73] border-b border-slate-100 pb-6">
                {activeArticle.summary}
              </p>

              <div className="mt-6 space-y-6">
                {activeArticle.sections.map(sec => (
                  <section key={sec.heading}>
                    <h2 className="text-lg font-semibold text-[#1d1d1f]">{sec.heading}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#424245]">{sec.body}</p>
                  </section>
                ))}
              </div>
            </div>
          )}

          <AdBanner className="mt-12" />
        </div>
      </section>
    </SiteLayout>
  )
}
