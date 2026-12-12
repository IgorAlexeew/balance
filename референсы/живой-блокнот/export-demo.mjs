// Bundle the published demo without writing to its sources. Default to the user's #today route.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const read = (file, encoding = 'utf8') => readFileSync(new URL('./demo/' + file, import.meta.url), encoding)
const types = { ttf: 'font/ttf', png: 'image/png', webp: 'image/webp' }
let html = read('index.html').replace(
  '</title>',
  '</title>\n  <script>if (!location.hash) location.replace("#today")</script>',
)
for (const filename of ['demo.css', 'task-detail.css']) {
  const css = read(filename).replace(/url\("([^"]+)"\)/g, (_, file) => {
    const mime = types[file.split('.').pop()]
    if (!mime) throw new Error('Проверьте тип ресурса ' + file)
    return 'url("data:' + mime + ';base64,' + read(file, 'base64') + '")'
  })
  html = html.replace('<link rel="stylesheet" href="' + filename + '">', () => '<style>' + css + '</style>')
}
for (const filename of ['drawn-outline.js', 'demo.js']) {
  html = html.replace('src="' + filename + '"', 'src="data:text/javascript;charset=utf-8;base64,' + read(filename, 'base64') + '"')
}
if (/<link rel="stylesheet"|<script src="(?!data:)/.test(html)) throw new Error('В HTML остались внешние зависимости')
const output = resolve(process.argv[2] || 'balance-demo-v7.html')
writeFileSync(output, html.replace('</head>', () => '<!-- ' + read('nunito-OFL.txt').replaceAll('--', '—') + ' -->\n</head>'))
console.log(output)
