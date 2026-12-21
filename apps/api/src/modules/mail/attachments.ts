import { fork } from 'node:child_process'
import { join } from 'node:path'
import { officeText } from './office'
import { plainText, type MessageFile } from './read-message'

interface ExtractedFile {
  text: string
  scans: Buffer[]
  partial: boolean
}

function pdfData(bytes: Buffer, images: boolean) {
  return new Promise<ExtractedFile>((resolve, reject) => {
    const child = fork(join(__dirname, 'pdf-reader.mjs'), [], {
      execArgv: ['--max-old-space-size=160'],
      env: {},
      stdio: 'ignore',
      serialization: 'advanced',
      timeout: 12_000,
      windowsHide: true,
    })
    const failed = () => reject(new Error('PDF extraction failed'))
    child.once('error', failed)
    child.once('exit', failed)
    child.once('message', (message: ExtractedFile | null) => {
      if (!message) failed()
      else resolve(message)
    })
    child.send({ bytes, images }, (error) => {
      if (error) failed()
    })
  })
}

async function extract(file: MessageFile, images: boolean): Promise<ExtractedFile> {
  const { name, type, data } = file
  if (type === 'application/pdf' || /\.pdf$/i.test(name)) return pdfData(data, images)
  let text: string
  if (/\.(docx|xlsx)$/i.test(name)) text = await officeText(data, /\.xlsx$/i.test(name))
  else {
    text = new TextDecoder(file.charset || 'utf-8').decode(data)
    if (type === 'text/html' || /\.html?$/i.test(name)) text = plainText(text)
  }
  return { text: text.trim(), scans: [], partial: false }
}

export async function prepareFiles(files: MessageFile[], images: boolean) {
  const warnings: string[] = []
  const documents: { name: string; text: string }[] = []
  const pictures: { name: string; url: string }[] = []
  let remaining = 8 * 1024 * 1024
  let characters = 24_000
  function picture(name: string, type: string, data: Buffer) {
    if (!images || data.length > remaining || pictures.length >= 4) {
      warnings.push('Изображение не передано — ' + name)
      return
    }
    remaining -= data.length
    pictures.push({ name, url: 'data:' + type + ';base64,' + data.toString('base64') })
  }
  for (const file of files) {
    try {
      if (file.type.startsWith('image/')) {
        picture(file.name, file.type, file.data)
        continue
      }
      const { text, scans, partial } = await extract(file, images)
      const excerpt = text.slice(0, Math.min(12_000, characters))
      if (excerpt) documents.push({ name: file.name, text: excerpt })
      characters -= excerpt.length
      for (const scan of scans) picture(file.name, 'image/png', scan)
      if (!excerpt && !scans.length) warnings.push('Нет доступного текста — ' + file.name)
      else if (partial || excerpt.length < text.length) warnings.push('Файл прочитан частично — ' + file.name)
    } catch {
      warnings.push('Не удалось прочитать файл — ' + file.name)
    }
  }
  return { warnings, documents, pictures }
}
