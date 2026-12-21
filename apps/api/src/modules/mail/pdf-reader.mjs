import { Buffer } from 'node:buffer'
import process from 'node:process'
import { extractImages, extractText, getDocumentProxy } from 'unpdf'

// Изолируем разбор недоверенного PDF от процесса Nest. Родитель ограничивает время и память.
process.once('message', async ({ bytes, images }) => {
  let pdf
  try {
    pdf = await getDocumentProxy(new Uint8Array(bytes), {
      maxImageSize: 8_000_000,
      useSystemFonts: false,
      isEvalSupported: false,
      verbosity: 0,
    })
    const pages = Array.from({ length: Math.min(pdf.numPages, 10) }, (_, i) => i + 1)
    const { text } = await extractText(pdf, { pages })
    const scans = []
    let partial = pdf.numPages > pages.length
    for (const page of pages) {
      if (text[page - 1]?.trim().length > 40) continue
      if (!images || scans.length >= 2) {
        partial = true
        continue
      }
      const pictures = await extractImages(pdf, page, { format: 'png' })
      const scan = pictures.sort((a, b) => b.width * b.height - a.width * a.height)[0]
      if (scan && scan.width * scan.height >= 50_000 && scan.data.length <= 4 * 1024 * 1024) {
        scans.push(Buffer.from(scan.data))
      } else if (!text[page - 1]?.trim() || pictures.length) {
        partial = true
      }
    }
    const value = text.join('\n')
    process.send({ text: value.slice(0, 12001), scans, partial })
  } catch {
    process.send(null)
  } finally {
    await pdf?.loadingTask.destroy().catch(() => undefined)
    process.disconnect()
  }
})
