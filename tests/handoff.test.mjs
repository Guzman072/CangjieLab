import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('Codex 與 Claude Code 的接手規範一致，交接入口與工具清單可讀', async () => {
  const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8')
  const [codex, claude] = await Promise.all([read('AGENTS.md'), read('CLAUDE.md')])
  assert.equal(codex.replaceAll('\r\n', '\n'), claude.replaceAll('\r\n', '\n'))
  for (const file of [
    'PROJECT.md',
    'docs/HANDOFF.md',
    'docs/TESTLOG.md',
    'docs/REQUIREMENTS.md',
    'docs/TOOLS.md',
  ]) {
    assert.ok(claude.includes(file), file)
    assert.ok((await read(file)).trim(), file)
  }
})
