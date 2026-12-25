import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const notices = [
  await readFile('data/NOTICES.txt', 'utf8'),
  await readFile('public/font-notice.txt', 'utf8'),
]
for (const name of [
  'react',
  'react-dom',
  'scheduler',
  '@fontsource-variable/noto-sans-tc',
  '@fontsource-variable/noto-serif-tc',
])
  notices.push(name + '\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8')))
await writeFile('dist/NOTICES.txt', notices.join('\n\n'))
// The serif text face is 6 MB in total. Leave it to the HTTP cache; offline pages fall back to
// the local Ming face or the cached Noto Sans TC.
const files = (await readdir('dist', { recursive: true, withFileTypes: true })).filter(
  (x) =>
    x.isFile() &&
    !['sw.js', '_headers', '_redirects'].includes(x.name) &&
    !x.name.startsWith('noto-serif-tc-'),
)
const paths = files
  .map((f) =>
    ('/' + f.parentPath.replaceAll('\\', '/').replace(/^dist\/?/, '') + '/' + f.name).replace(
      /\/+/g,
      '/',
    ),
  )
  .sort()
const urls = paths.map((path) => (path === '/index.html' ? '/' : path))
const hash = createHash('sha256')
  .update(JSON.stringify(urls))
  .update(await readFile(new URL(import.meta.url)))
for (const path of paths) hash.update(await readFile('dist' + path))
const version = 'cangjielab-' + hash.digest('hex').slice(0, 16)
await writeFile(
  'dist/sw.js',
  `
const cacheName=${JSON.stringify(version)}, paths=${JSON.stringify(urls)}
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(paths))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cangjielab-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==location.origin||u.search) return
 const path=u.pathname
 if(!paths.includes(path)) return
 e.respondWith(caches.open(cacheName).then(async c=>(await c.match(path))||fetch(e.request)))
})
`,
)
console.log('Offline public assets:', paths.length, version)
