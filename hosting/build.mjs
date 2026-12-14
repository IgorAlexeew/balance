import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, cpSync } from 'node:fs'
import { resolve, dirname, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const apiRequire = createRequire(resolve(root, 'apps/api/package.json'))
// Resolve the pinned esbuild already installed by the monorepo's TypeScript runner.
const { build } = createRequire(apiRequire.resolve('tsx'))('esbuild')
const dist = resolve(root, 'apps/web/dist')
const out = resolve(process.argv[2] || resolve(root, 'hosting/dist'))
const assets = {}
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}
for (const name of readdirSync(dist, { recursive: true })) {
  const ext = extname(name)
  if (!mime[ext]) continue
  const encoded = ['.woff2', '.webp', '.png'].includes(ext)
  const file = readFileSync(resolve(dist, name), encoded ? 'base64' : 'utf8')
  assets['/' + name.replaceAll('\\', '/')] = [mime[ext], file, encoded]
}
if (!assets['/index.html'] || !assets['/notebook/nunito.woff2'])
  throw new Error('Сначала выполните pnpm build')
mkdirSync(resolve(out, 'server'), { recursive: true })
writeFileSync(resolve(out, 'server/package.json'), '{"type":"module"}')
await build({
  entryPoints: [resolve(root, 'hosting/worker.mjs')],
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  outfile: resolve(out, 'server/index.js'),
  bundle: true,
  minify: true,
  legalComments: 'inline',
  alias: {
    '@balance/contracts': resolve(root, 'packages/contracts/src/index.ts'),
    'date-fns-tz': apiRequire.resolve('date-fns-tz'),
  },
  plugins: [
    {
      name: 'balance',
      setup(builder) {
        builder.onResolve({ filter: /^virtual:assets$/ }, () => ({ namespace: 'virtual', path: 'assets' }))
        builder.onLoad({ filter: /.*/, namespace: 'virtual' }, () => ({
          contents: JSON.stringify(assets),
          loader: 'json',
        }))
      },
    },
  ],
})
if (existsSync(resolve(root, '.openai/hosting.json'))) {
  mkdirSync(resolve(out, '.openai'), { recursive: true })
  cpSync(resolve(root, '.openai/hosting.json'), resolve(out, '.openai/hosting.json'))
  cpSync(resolve(root, 'hosting/drizzle'), resolve(out, '.openai/drizzle'), { recursive: true })
}
console.log('Готово', Object.keys(assets).length, 'файлов')
