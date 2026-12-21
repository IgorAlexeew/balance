import { text } from 'node:stream/consumers'
import { Parser } from 'htmlparser2'
import { fromBufferPromise } from 'yauzl'

/** Читаем только XML с данными, без распаковки на диск, формул, макросов и внешних связей. */
export async function officeText(data: Buffer, spreadsheet: boolean) {
  const zip = await fromBufferPromise(data, { lazyEntries: true, validateEntrySizes: true })
  const xml = new Map<string, string>()
  let remaining = 6 * 1024 * 1024
  try {
    if (zip.entryCount > 1000) throw new Error('Too many entries')
    for await (const entry of zip.eachEntry()) {
      if (
        spreadsheet
          ? !/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(entry.fileName)
          : entry.fileName !== 'word/document.xml'
      )
        continue
      remaining -= entry.uncompressedSize
      if (remaining < 0 || xml.size >= 32 || entry.isEncrypted()) throw new Error('File limit')
      xml.set(entry.fileName, await text(await zip.openReadStreamPromise(entry)))
    }
  } finally {
    zip.close()
  }
  if (!spreadsheet) {
    const parts: string[] = []
    let visible = false
    new Parser(
      {
        onopentag(name) {
          visible = name === 'w:t'
        },
        ontext(value) {
          if (visible) parts.push(value)
        },
        onclosetag(name) {
          visible = false
          if (name === 'w:p') parts.push('\n')
          if (name === 'w:tc') parts.push('\t')
        },
      },
      { xmlMode: true },
    ).end(xml.get('word/document.xml') ?? '')
    return parts.join('').trim()
  }
  const strings: string[] = []
  let current = ''
  let visible = false
  new Parser(
    {
      onopentag(name) {
        visible = name === 't'
      },
      ontext(value) {
        if (visible) current += value
      },
      onclosetag(name) {
        visible = false
        if (name === 'si') {
          strings.push(current)
          current = ''
        }
      },
    },
    { xmlMode: true },
  ).end(xml.get('xl/sharedStrings.xml') ?? '')
  xml.delete('xl/sharedStrings.xml')
  let result = ''
  for (const [sheet, content] of xml) {
    let shared = false
    result += '\n' + sheet.split('/').pop() + '\n'
    new Parser(
      {
        onopentag(name, attrs) {
          if (name === 'c') shared = attrs.t === 's'
          visible = name === 'v' || name === 't'
          if (visible) current = ''
        },
        ontext(value) {
          if (visible) current += value
        },
        onclosetag(name) {
          visible = false
          if (result.length > 12_000) return
          if (name === 'v' || name === 't')
            result += (shared ? (strings[Number(current)] ?? '') : current) + '\t'
          if (name === 'row') result += '\n'
        },
      },
      { xmlMode: true },
    ).end(content)
    if (result.length > 12_000) break
  }
  return result.trim()
}
