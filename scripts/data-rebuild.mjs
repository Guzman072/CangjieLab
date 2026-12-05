import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const project = fileURLToPath(new URL('../', import.meta.url))
const folder = path.join(project, '.local/data')
const manifest = JSON.parse(await readFile(path.join(project, 'data/sources.json'), 'utf8'))
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
await mkdir(folder, { recursive: true })
for (const [name, source] of Object.entries(manifest)) {
  const target = path.join(folder, name)
  const cached = await readFile(target).catch(() => null)
  if (cached && hash(cached) === source.sha256) continue
  const response = await fetch(source.url, {
    headers: { 'Accept-Encoding': 'identity' },
    signal: AbortSignal.timeout(120_000),
  })
  if (!response.ok) throw new Error(name + ': HTTP ' + response.status)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (hash(bytes) !== source.sha256) throw new Error(name + ' 來源指紋有異，請檢視上游更新。')
  await writeFile(target, bytes)
}
const windows = process.platform === 'win32'
const result = spawnSync(windows ? 'py' : 'python3', [...(windows ? ['-3'] : []), 'scripts/data-convert.py'], {
  cwd: project, stdio: 'inherit',
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
