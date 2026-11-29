import React, { useCallback, useEffect, useRef, useState } from 'react'
import { CreditCard, UserSquare2, FileText, Download, Trash2, ArrowUp, ArrowDown, Upload } from 'lucide-react'
import { SiteLayout } from '../components/SiteLayout'
import { AdBanner } from '../components/AdBanner'
import { buildPdfFromCanvases } from '../lib/pdfBuilder'

type ToolTab = 'idcard' | 'passport' | 'img2pdf'

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not load image'))
    }
    img.src = url
  })
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function applySimpleEnhance(canvas: HTMLCanvasElement, mode: 'original' | 'bw' | 'color') {
  if (mode === 'original') return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const d = imgData.data
  for (let i = 0; i < d.length; i += 4) {
    if (mode === 'bw') {
      const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
      const c = Math.min(255, Math.max(0, (g - 128) * 1.45 + 145))
      d[i] = c
      d[i + 1] = c
      d[i + 2] = c
    } else if (mode === 'color') {
      d[i] = Math.min(255, Math.round(d[i] * 1.08 + 8))
      d[i + 1] = Math.min(255, Math.round(d[i + 1] * 1.08 + 8))
      d[i + 2] = Math.min(255, Math.round(d[i + 2] * 1.08 + 8))
    }
  }
  ctx.putImageData(imgData, 0, 0)
}

export default function ToolsPage() {
  const [activeTab, setActiveTab] = useState<ToolTab>('idcard')

  // ----------------------------------------------------------------
  // TOOL 1: ID Card Front-Back A4 Sheet Maker (85.6mm x 54mm CR80)
  // ----------------------------------------------------------------
  const [idFront, setIdFront] = useState<HTMLImageElement | null>(null)
  const [idBack, setIdBack] = useState<HTMLImageElement | null>(null)
  const [idPlacement, setIdPlacement] = useState<'top' | 'center'>('top')
  const [idFilter, setIdFilter] = useState<'original' | 'bw' | 'color'>('original')
  const idCanvasRef = useRef<HTMLCanvasElement>(null)

  const renderIdSheet = useCallback((target: HTMLCanvasElement, w: number, h: number) => {
    const ctx = target.getContext('2d')
    if (!ctx) return
    target.width = w
    target.height = h
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    // Standard CR80: 85.6mm x 54.0mm on A4 (210mm x 297mm)
    const cardW = Math.round(w * (85.6 / 210.0))
    const cardH = Math.round(w * (54.0 / 210.0))
    const gap = Math.round(h * 0.03)
    const totalH = cardH * 2 + gap
    const startY = idPlacement === 'center' ? Math.round((h - totalH) / 2) : Math.round(h * 0.045)
    const x = Math.round((w - cardW) / 2)

    const drawSlot = (img: HTMLImageElement | null, y: number, label: string) => {
      if (!img) {
        ctx.save()
        ctx.fillStyle = '#f8fafc'
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = Math.max(1, w / 400)
        ctx.fillRect(x, y, cardW, cardH)
        ctx.strokeRect(x, y, cardW, cardH)
        ctx.fillStyle = '#94a3b8'
        ctx.font = `${Math.max(12, Math.round(w / 42))}px sans-serif`
        ctx.textAlign = 'center'
        ctx.fillText(label, x + cardW / 2, y + cardH / 2 + 4)
        ctx.restore()
      } else {
        const tmp = document.createElement('canvas')
        tmp.width = cardW
        tmp.height = cardH
        const tCtx = tmp.getContext('2d')!
        tCtx.drawImage(img, 0, 0, cardW, cardH)
        applySimpleEnhance(tmp, idFilter)
        ctx.drawImage(tmp, x, y, cardW, cardH)
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = Math.max(1, w / 600)
        ctx.strokeRect(x, y, cardW, cardH)
      }
    }

    drawSlot(idFront, startY, 'Front Side (85.6 × 54 mm)')
    drawSlot(idBack, startY + cardH + gap, 'Back Side (85.6 × 54 mm)')
  }, [idFront, idBack, idPlacement, idFilter])

  useEffect(() => {
    if (activeTab === 'idcard' && idCanvasRef.current) {
      renderIdSheet(idCanvasRef.current, 595, 842)
    }
  }, [activeTab, renderIdSheet])

  const downloadIdCard = async (format: 'jpg' | 'pdf') => {
    if (!idFront && !idBack) {
      alert('Please upload at least the Front or Back ID card image first.')
      return
    }
    const hiRes = document.createElement('canvas')
    renderIdSheet(hiRes, 2480, 3508) // 300 DPI A4
    if (format === 'jpg') {
      hiRes.toBlob(b => b && triggerDownload(b, 'ID_Card_A4_300DPI.jpg'), 'image/jpeg', 0.95)
    } else {
      const pdf = await buildPdfFromCanvases([{ canvas: hiRes, widthPt: 595.28, heightPt: 841.89, quality: 0.94 }])
      triggerDownload(pdf, 'ID_Card_A4_300DPI.pdf')
    }
  }

  // ----------------------------------------------------------------
  // TOOL 2: Passport Photo Sheet Maker (3.5 x 4.5 cm)
  // ----------------------------------------------------------------
  const [passPhoto, setPassPhoto] = useState<HTMLImageElement | null>(null)
  const [passSheet, setPassSheet] = useState<'A4' | '4x6'>('4x6')
  const [passCount, setPassCount] = useState<6 | 8 | 12>(8)
  const [passBorder, setPassBorder] = useState(true)
  const passCanvasRef = useRef<HTMLCanvasElement>(null)

  const renderPassportSheet = useCallback((target: HTMLCanvasElement, dpi: number) => {
    const ctx = target.getContext('2d')
    if (!ctx) return
    const sheetMmW = passSheet === '4x6' ? 152.4 : 210.0 // 4x6 in landscape fits 8 photos (4x2) cleanly
    const sheetMmH = passSheet === '4x6' ? 101.6 : 297.0
    const pxPerMm = dpi / 25.4
    const w = Math.round(sheetMmW * pxPerMm)
    const h = Math.round(sheetMmH * pxPerMm)
    target.width = w
    target.height = h

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    // Standard 3.5 x 4.5 cm = 35mm x 45mm
    const photoW = Math.round(35 * pxPerMm)
    const photoH = Math.round(45 * pxPerMm)
    const gap = Math.round(2.5 * pxPerMm)

    const cols = passSheet === '4x6' ? 4 : passCount === 6 ? 3 : 4
    const rows = Math.ceil(passCount / cols)
    const gridW = cols * photoW + (cols - 1) * gap
    const gridH = rows * photoH + (rows - 1) * gap
    const startX = Math.max(8, Math.round((w - gridW) / 2))
    const startY = Math.max(8, Math.round((h - gridH) / 2))

    for (let i = 0; i < passCount; i++) {
      const r = Math.floor(i / cols)
      const c = i % cols
      const x = startX + c * (photoW + gap)
      const y = startY + r * (photoH + gap)
      if (y + photoH > h - 4) break

      if (passPhoto) {
        // Center-crop image to 35:45 aspect ratio
        const targetRatio = 35 / 45
        const imgRatio = passPhoto.width / passPhoto.height
        let sx = 0, sy = 0, sw = passPhoto.width, sh = passPhoto.height
        if (imgRatio > targetRatio) {
          sw = passPhoto.height * targetRatio
          sx = (passPhoto.width - sw) / 2
        } else {
          sh = passPhoto.width / targetRatio
          sy = (passPhoto.height - sh) / 2
        }
        ctx.drawImage(passPhoto, sx, sy, sw, sh, x, y, photoW, photoH)
      } else {
        ctx.fillStyle = '#f1f5f9'
        ctx.fillRect(x, y, photoW, photoH)
      }

      if (passBorder) {
        ctx.strokeStyle = '#94a3b8'
        ctx.lineWidth = Math.max(1, Math.round(dpi / 150))
        ctx.strokeRect(x, y, photoW, photoH)
      }
    }
  }, [passPhoto, passSheet, passCount, passBorder])

  useEffect(() => {
    if (activeTab === 'passport' && passCanvasRef.current) {
      renderPassportSheet(passCanvasRef.current, 96)
    }
  }, [activeTab, renderPassportSheet])

  const downloadPassport = async (format: 'jpg' | 'pdf') => {
    if (!passPhoto) {
      alert('Please upload a portrait photo first.')
      return
    }
    const hiRes = document.createElement('canvas')
    renderPassportSheet(hiRes, 300)
    if (format === 'jpg') {
      hiRes.toBlob(b => b && triggerDownload(b, `Passport_${passCount}x_${passSheet}_300DPI.jpg`), 'image/jpeg', 0.96)
    } else {
      const widthPt = passSheet === '4x6' ? 432 : 595.28
      const heightPt = passSheet === '4x6' ? 288 : 841.89
      const pdf = await buildPdfFromCanvases([{ canvas: hiRes, widthPt, heightPt, quality: 0.95 }])
      triggerDownload(pdf, `Passport_${passCount}x_${passSheet}_300DPI.pdf`)
    }
  }

  // ----------------------------------------------------------------
  // TOOL 3: Image to PDF & Compressor
  // ----------------------------------------------------------------
  const [pdfImages, setPdfImages] = useState<Array<{ id: string; name: string; size: number; img: HTMLImageElement; thumbUrl: string }>>([])
  const [pdfQuality, setPdfQuality] = useState<0.9 | 0.75 | 0.55>(0.75)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [lastPdfInfo, setLastPdfInfo] = useState<{ origKb: number; outKb: number } | null>(null)

  const handleAddPdfImages = async (files: FileList | null) => {
    if (!files) return
    const items: Array<{ id: string; name: string; size: number; img: HTMLImageElement; thumbUrl: string }> = []
    for (const f of Array.from(files)) {
      if (!f.type.startsWith('image/')) continue
      const img = await loadImageFromFile(f)
      const thumbCanvas = document.createElement('canvas')
      thumbCanvas.width = 120
      thumbCanvas.height = Math.round((img.height / img.width) * 120)
      thumbCanvas.getContext('2d')?.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height)
      items.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        size: f.size,
        img,
        thumbUrl: thumbCanvas.toDataURL('image/jpeg', 0.7),
      })
    }
    setPdfImages(prev => [...prev, ...items])
    setLastPdfInfo(null)
  }

  const movePdfImage = (idx: number, dir: -1 | 1) => {
    setPdfImages(prev => {
      const next = [...prev]
      const target = idx + dir
      if (target < 0 || target >= next.length) return prev
      const [item] = next.splice(idx, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  const handleBuildMultiPdf = async () => {
    if (pdfImages.length === 0) return
    setPdfBusy(true)
    try {
      const pageW = pdfQuality === 0.55 ? 1240 : 1654 // ~150-200 DPI A4 for crisp compressed PDF
      const pageH = Math.round(pageW * (297 / 210))
      const pages = pdfImages.map(item => {
        const c = document.createElement('canvas')
        c.width = pageW
        c.height = pageH
        const ctx = c.getContext('2d')!
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, pageW, pageH)
        const margin = Math.round(pageW * 0.04)
        const maxW = pageW - margin * 2
        const maxH = pageH - margin * 2
        const s = Math.min(maxW / item.img.width, maxH / item.img.height)
        const dw = Math.round(item.img.width * s)
        const dh = Math.round(item.img.height * s)
        ctx.drawImage(item.img, Math.round((pageW - dw) / 2), Math.round((pageH - dh) / 2), dw, dh)
        return { canvas: c, widthPt: 595.28, heightPt: 841.89, quality: pdfQuality }
      })

      const pdfBlob = await buildPdfFromCanvases(pages)
      const origKb = Math.round(pdfImages.reduce((acc, i) => acc + i.size, 0) / 1024)
      const outKb = Math.round(pdfBlob.size / 1024)
      setLastPdfInfo({ origKb, outKb })
      triggerDownload(pdfBlob, `NearbyPrint_Document_${pdfImages.length}pages.pdf`)
    } finally {
      setPdfBusy(false)
    }
  }

  return (
    <SiteLayout activePath="/tools">
      <section className="bg-[#fbfbfd] pt-14 pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center mb-10">
            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0071e3]">
              100% Browser-Based · Zero Server Uploads
            </span>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-5xl">
              Free Print &amp; Document Tools
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-[#6e6e73] sm:text-base">
              Built for cyber cafes, photocopy shops, and students. Everything runs privately inside your browser.
            </p>
          </div>

          {/* Apple-style Segmented Tab Bar */}
          <div className="mx-auto mb-8 grid max-w-2xl grid-cols-3 rounded-2xl bg-[#e8e8ed] p-1.5">
            {[
              { id: 'idcard' as const, label: 'ID Card A4 Maker', icon: CreditCard },
              { id: 'passport' as const, label: 'Passport Photo', icon: UserSquare2 },
              { id: 'img2pdf' as const, label: 'Image to PDF', icon: FileText },
            ].map(tab => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-2 text-xs sm:text-sm font-medium transition-all ${
                    active ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* TOOL 1 UI */}
          {activeTab === 'idcard' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-8 shadow-sm">
                <div className="lg:col-span-6 space-y-5">
                  <div>
                    <h2 className="text-xl font-semibold text-[#1d1d1f]">Aadhaar &amp; ID Card A4 Sheet Maker</h2>
                    <p className="mt-1 text-xs text-[#6e6e73]">
                      Aligns front and back in exact standard CR80 size (85.6 × 54 mm) on a 300 DPI A4 sheet.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 hover:border-[#0071e3] bg-[#fbfbfd] p-4 text-center transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async e => {
                          const f = e.target.files?.[0]
                          if (f) setIdFront(await loadImageFromFile(f))
                          e.target.value = ''
                        }}
                      />
                      <Upload className="mx-auto h-5 w-5 text-[#0071e3]" />
                      <p className="mt-2 text-xs font-semibold text-[#1d1d1f]">
                        {idFront ? '✓ Front Loaded' : 'Upload Front'}
                      </p>
                    </label>

                    <label className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 hover:border-[#0071e3] bg-[#fbfbfd] p-4 text-center transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async e => {
                          const f = e.target.files?.[0]
                          if (f) setIdBack(await loadImageFromFile(f))
                          e.target.value = ''
                        }}
                      />
                      <Upload className="mx-auto h-5 w-5 text-[#0071e3]" />
                      <p className="mt-2 text-xs font-semibold text-[#1d1d1f]">
                        {idBack ? '✓ Back Loaded' : 'Upload Back'}
                      </p>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1d1d1f] mb-2">Page Placement</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['top', 'center'] as const).map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setIdPlacement(p)}
                          className={`rounded-xl border py-2 text-xs font-medium ${
                            idPlacement === p ? 'border-[#0071e3] bg-blue-50 text-[#0071e3]' : 'border-slate-200 text-[#6e6e73]'
                          }`}
                        >
                          {p === 'top' ? 'Upper Half (Xerox)' : 'Center of Page'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1d1d1f] mb-2">Enhancement Filter</label>
                    <div className="grid grid-cols-3 gap-2">
                      {([
                        { id: 'original', label: 'Original' },
                        { id: 'bw', label: 'Crisp B&W' },
                        { id: 'color', label: 'Magic Color' },
                      ] as const).map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setIdFilter(f.id)}
                          className={`rounded-xl border py-2 text-xs font-medium ${
                            idFilter === f.id ? 'border-[#0071e3] bg-blue-50 text-[#0071e3]' : 'border-slate-200 text-[#6e6e73]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => downloadIdCard('pdf')}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-3 text-xs font-semibold text-white hover:bg-[#0077ed]"
                    >
                      <Download className="h-4 w-4" /> Download A4 PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadIdCard('jpg')}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] px-5 py-3 text-xs font-semibold text-white hover:bg-[#333336]"
                    >
                      <Download className="h-4 w-4" /> Download A4 JPG
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6 flex flex-col items-center justify-center rounded-2xl bg-[#f5f5f7] p-4">
                  <p className="mb-2 text-[11px] font-medium text-[#6e6e73]">Live A4 Preview (300 DPI Output)</p>
                  <canvas
                    ref={idCanvasRef}
                    className="max-h-[420px] w-auto rounded-lg bg-white shadow-md ring-1 ring-black/5"
                  />
                </div>
              </div>

              <div className="rounded-3xl bg-white p-6 sm:p-8 border border-black/[0.06] space-y-4">
                <h3 className="text-base font-semibold text-[#1d1d1f]">How to Use &amp; FAQ</h3>
                <p className="text-xs leading-relaxed text-[#6e6e73]">
                  1. Upload the Front and Back photos of your Aadhaar, PAN, or Voter ID. 2. Choose Upper Half (for standard photocopy paper reuse) or Center placement. 3. Click Download A4 PDF or JPG — both cards are sized to exact 85.6 × 54 mm CR80 dimensions ready for lamination.
                </p>
                <p className="text-xs leading-relaxed text-[#6e6e73]">
                  <strong>Is my ID card uploaded to any server?</strong> No. All image processing happens 100% locally in your browser memory.
                </p>
              </div>
            </div>
          )}

          {/* TOOL 2 UI */}
          {activeTab === 'passport' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-8 shadow-sm">
                <div className="lg:col-span-5 space-y-5">
                  <div>
                    <h2 className="text-xl font-semibold text-[#1d1d1f]">Passport Photo Sheet Maker</h2>
                    <p className="mt-1 text-xs text-[#6e6e73]">
                      Creates exact 3.5 × 4.5 cm passport photos with optional cut borders on A4 or 4×6 photo paper.
                    </p>
                  </div>

                  <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 hover:border-[#0071e3] bg-[#fbfbfd] p-5 text-center transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async e => {
                        const f = e.target.files?.[0]
                        if (f) setPassPhoto(await loadImageFromFile(f))
                        e.target.value = ''
                      }}
                    />
                    <Upload className="mx-auto h-5 w-5 text-[#0071e3]" />
                    <p className="mt-2 text-xs font-semibold text-[#1d1d1f]">
                      {passPhoto ? '✓ Portrait Photo Loaded (Click to change)' : 'Upload Portrait Photo'}
                    </p>
                  </label>

                  <div>
                    <label className="block text-xs font-semibold text-[#1d1d1f] mb-2">Paper Sheet</label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['4x6', 'A4'] as const).map(s => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setPassSheet(s)}
                          className={`rounded-xl border py-2 text-xs font-medium ${
                            passSheet === s ? 'border-[#0071e3] bg-blue-50 text-[#0071e3]' : 'border-slate-200 text-[#6e6e73]'
                          }`}
                        >
                          {s === '4x6' ? '4×6 Photo Paper' : 'A4 Sheet'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1d1d1f] mb-2">Number of Copies</label>
                    <div className="grid grid-cols-3 gap-2">
                      {([6, 8, 12] as const).map(n => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setPassCount(n)}
                          className={`rounded-xl border py-2 text-xs font-medium ${
                            passCount === n ? 'border-[#0071e3] bg-blue-50 text-[#0071e3]' : 'border-slate-200 text-[#6e6e73]'
                          }`}
                        >
                          {n} Photos
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-[#1d1d1f] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={passBorder}
                      onChange={e => setPassBorder(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Add thin cut-guide border around each photo
                  </label>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => downloadPassport('jpg')}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-3 text-xs font-semibold text-white hover:bg-[#0077ed]"
                    >
                      <Download className="h-4 w-4" /> Download JPG
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadPassport('pdf')}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] px-5 py-3 text-xs font-semibold text-white hover:bg-[#333336]"
                    >
                      <Download className="h-4 w-4" /> Download PDF
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-2xl bg-[#f5f5f7] p-4">
                  <p className="mb-2 text-[11px] font-medium text-[#6e6e73]">
                    Live {passSheet} Preview · 3.5 × 4.5 cm ({passCount} copies)
                  </p>
                  <canvas
                    ref={passCanvasRef}
                    className="max-h-[400px] max-w-full rounded-lg bg-white shadow-md ring-1 ring-black/5"
                  />
                </div>
              </div>

              <div className="rounded-3xl bg-white p-6 sm:p-8 border border-black/[0.06] space-y-3">
                <h3 className="text-base font-semibold text-[#1d1d1f]">How to Use Passport Photo Maker</h3>
                <p className="text-xs leading-relaxed text-[#6e6e73]">
                  Upload a straight portrait photo, choose 4×6 Photo Paper (ideal for 8 copies) or A4 Sheet (up to 12 copies), and download at 300 DPI. Note: on 4×6 landscape paper, up to 8 standard 3.5 × 4.5 cm photos fit cleanly; choose A4 for 12 copies.
                </p>
              </div>
            </div>
          )}

          {/* TOOL 3 UI */}
          {activeTab === 'img2pdf' && (
            <div className="space-y-8">
              <div className="rounded-3xl border border-black/[0.08] bg-white p-6 sm:p-8 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-[#1d1d1f]">Image to PDF &amp; Compressor</h2>
                    <p className="mt-1 text-xs text-[#6e6e73]">
                      Merge multiple JPG/PNG photos into a single compact A4 PDF right inside your browser.
                    </p>
                  </div>
                  <label className="cursor-pointer inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0077ed]">
                    <Upload className="h-4 w-4" />
                    Add Images
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={e => {
                        handleAddPdfImages(e.target.files)
                        e.target.value = ''
                      }}
                    />
                  </label>
                </div>

                {pdfImages.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-[#fbfbfd] p-10 text-center text-xs text-[#6e6e73]">
                    No images added yet. Click &ldquo;Add Images&rdquo; above to select 1 or more JPG/PNG pages.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {pdfImages.map((item, idx) => (
                      <div key={item.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-[#fbfbfd] p-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs font-semibold text-[#6e6e73] w-5 text-center">{idx + 1}</span>
                          <img src={item.thumbUrl} alt={item.name} className="h-11 w-11 rounded-lg object-cover border border-slate-200" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#1d1d1f]">{item.name}</p>
                            <p className="text-[11px] text-[#6e6e73]">{(item.size / 1024).toFixed(0)} KB</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => movePdfImage(idx, -1)}
                            disabled={idx === 0}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePdfImage(idx, 1)}
                            disabled={idx === pdfImages.length - 1}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPdfImages(prev => prev.filter(x => x.id !== item.id))}
                            className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#1d1d1f]">Compression:</span>
                    {([
                      { q: 0.9, label: 'High (90%)' },
                      { q: 0.75, label: 'Balanced (75%)' },
                      { q: 0.55, label: 'Compact (55%)' },
                    ] as const).map(opt => (
                      <button
                        key={opt.q}
                        type="button"
                        onClick={() => setPdfQuality(opt.q)}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium border ${
                          pdfQuality === opt.q
                            ? 'border-[#0071e3] bg-blue-50 text-[#0071e3]'
                            : 'border-slate-200 text-[#6e6e73]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={pdfImages.length === 0 || pdfBusy}
                    onClick={handleBuildMultiPdf}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1d1d1f] px-6 py-3 text-xs font-semibold text-white disabled:opacity-40 hover:bg-[#333336]"
                  >
                    <Download className="h-4 w-4" />
                    {pdfBusy ? 'Building PDF…' : `Merge & Download PDF (${pdfImages.length})`}
                  </button>
                </div>

                {lastPdfInfo && (
                  <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
                    ✓ PDF generated! Original images: <strong>{lastPdfInfo.origKb} KB</strong> → Final PDF:{' '}
                    <strong>{lastPdfInfo.outKb} KB</strong>
                  </p>
                )}
              </div>

              <div className="rounded-3xl bg-white p-6 sm:p-8 border border-black/[0.06] space-y-3">
                <h3 className="text-base font-semibold text-[#1d1d1f]">How to Use Image to PDF &amp; Compressor</h3>
                <p className="text-xs leading-relaxed text-[#6e6e73]">
                  Add your scanned pages or photos, use the up/down arrows to arrange page order, pick Compact (55%) for government/exam portal uploads or High (90%) for printing, and click Merge &amp; Download PDF.
                </p>
              </div>
            </div>
          )}

          <AdBanner className="mt-12" />
        </div>
      </section>
    </SiteLayout>
  )
}
