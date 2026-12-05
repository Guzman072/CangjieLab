import { execFileSync } from 'node:child_process'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
  encoding: 'utf8',
})
  .split('\0')
  .filter(Boolean)
const dist = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name))
const forbidden =
  /(^|\/)(\.dev\.vars($|\.)|\.env$|conversations(?:[-_]\d+)?\.json$|credentials\.json$)|\.(?:pem|p12|key)$/i
const secret = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /AIza[0-9A-Za-z_-]{35}/,
  /(?:ntn_|secret_)[A-Za-z0-9]{32,}/,
  /github_pat_[a-zA-Z0-9_]{60,}/,
]
const failures = []
for (const file of new Set([...tracked, ...dist])) {
  if (forbidden.test(file)) {
    failures.push(file)
    continue
  }
  if (/\.(png|webp|jpg|woff2?)$/i.test(file)) continue
  const bytes = await readFile(file, 'utf8')
  if (secret.some((rx) => rx.test(bytes))) failures.push(file)
  if (
    dist.includes(file) &&
    /(?:GOOGLE_CLIENT_SECRET|NOTION_TOKEN|SESSION_SECRET|SYNTHETIC_PRIVATE_SENTINEL)/.test(bytes)
  )
    failures.push(file)
}
if (failures.length) {
  console.error('需要檢查的檔案：', failures)
  process.exitCode = 1
} else
  console.log(
    'Scanned',
    tracked.length,
    'repository paths and',
    dist.length,
    'built assets; no matching credentials, private fixture markers, or server secret bindings.',
  )
