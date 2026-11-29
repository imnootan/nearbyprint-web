/**
 * Zero-dependency browser PDF generator that wraps one or more JPEG canvases
 * into a standard multi-page A4/4x6 PDF using /DCTDecode streams.
 */

export interface PdfPageInput {
  canvas: HTMLCanvasElement
  widthPt: number
  heightPt: number
  quality?: number
}

function asciiBytes(str: string): Uint8Array {
  const out = new Uint8Array(str.length)
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff
  }
  return out
}

async function canvasToJpegBytes(canvas: HTMLCanvasElement, quality = 0.92): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      b => (b ? resolve(b) : reject(new Error('Failed to encode canvas to JPEG'))),
      'image/jpeg',
      quality
    )
  })
  const buf = await blob.arrayBuffer()
  return new Uint8Array(buf)
}

export async function buildPdfFromCanvases(pages: PdfPageInput[]): Promise<Blob> {
  if (pages.length === 0) {
    throw new Error('At least one page is required to build a PDF')
  }

  const encodedPages = await Promise.all(
    pages.map(async p => ({
      jpeg: await canvasToJpegBytes(p.canvas, p.quality ?? 0.92),
      pxW: p.canvas.width,
      pxH: p.canvas.height,
      widthPt: p.widthPt,
      heightPt: p.heightPt,
    }))
  )

  // Object numbering:
  // 1: Catalog, 2: Pages
  // For each page i (0..n-1):
  //   pageObj   = 3 + i * 3
  //   imageObj  = 4 + i * 3
  //   contentObj = 5 + i * 3
  const chunks: Uint8Array[] = []
  const offsets: number[] = [0] // 1-indexed objects; offsets[0] unused
  let cursor = 0

  const push = (bytes: Uint8Array) => {
    chunks.push(bytes)
    cursor += bytes.length
  }

  const pushStr = (s: string) => push(asciiBytes(s))

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n')

  // 1: Catalog
  offsets[1] = cursor
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')

  // 2: Pages
  const kids = encodedPages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')
  offsets[2] = cursor
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${kids} ] /Count ${encodedPages.length} >>\nendobj\n`)

  encodedPages.forEach((p, i) => {
    const pageId = 3 + i * 3
    const imgId = 4 + i * 3
    const contentId = 5 + i * 3

    // Page object
    offsets[pageId] = cursor
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.widthPt.toFixed(2)} ${p.heightPt.toFixed(2)}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    )

    // Image XObject
    offsets[imgId] = cursor
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.pxW} /Height ${p.pxH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`
    )
    push(p.jpeg)
    pushStr('\nendstream\nendobj\n')

    // Content stream drawing image full-bleed into page MediaBox
    const streamStr = `q\n${p.widthPt.toFixed(2)} 0 0 ${p.heightPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`
    offsets[contentId] = cursor
    pushStr(`${contentId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`)
  })

  const xrefOffset = cursor
  const totalObjects = 2 + encodedPages.length * 3 + 1
  pushStr(`xref\n0 ${totalObjects}\n0000000000 65535 f \n`)
  for (let id = 1; id < totalObjects; id++) {
    const off = String(offsets[id]).padStart(10, '0')
    pushStr(`${off} 00000 n \n`)
  }
  pushStr(`trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`)

  return new Blob(chunks as unknown as BlobPart[], { type: 'application/pdf' })
}
