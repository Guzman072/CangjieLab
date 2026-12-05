export type Entry = { type: '字' | '詞' | '句' | '段'; text: string; count: number }
export type Conversation = { id: string; title: string; messages: string[] }
export type Deck = {
  id: string
  at: number
  kind: 'corpus'
  payload: { deleted: boolean; entries: Entry[] }
}
type ChatNode = {
  parent?: string
  message?: { author?: { role?: string }; content?: { content_type?: string; parts?: unknown[] } }
}
type Chat = {
  id?: string
  title?: string
  mapping?: Record<string, ChatNode>
  current_node?: string
}

export function readBackup(raw: unknown, dictionary: Record<string, string[]>): Entry[] | null {
  const backup = raw as { version?: number; decks?: Deck[] } | null
  if (backup?.version !== 1 || !Array.isArray(backup.decks)) return null
  const entries = backup.decks.flatMap((d) =>
    d?.kind === 'corpus' && d.payload?.deleted === false && Array.isArray(d.payload.entries)
      ? d.payload.entries
      : [],
  )
  if (
    !entries.length ||
    entries.some(
      (e) =>
        !e ||
        !['字', '詞', '句', '段'].includes(e.type) ||
        typeof e.text !== 'string' ||
        !/^[\p{Script=Han}]{1,80}$/u.test(e.text) ||
        [...e.text].some((c) => !Object.hasOwn(dictionary, c)) ||
        !Number.isSafeInteger(e.count) ||
        e.count < 1,
    )
  )
    throw Error('私人備份內容格式不符或有未收錄字。')
  return entries.map(({ type, text, count }) => ({ type, text, count }))
}

export function readExport(raw: unknown): Conversation[] {
  const list = Array.isArray(raw) ? raw : (raw as { conversations?: unknown[] })?.conversations
  if (!Array.isArray(list))
    throw Error('請選取解壓縮後的 conversations.json 或 conversations-*.json。')
  const result: Conversation[] = []
  for (const [index, value] of list.entries()) {
    const chat = value as Chat
    if (!chat?.mapping || typeof chat.mapping !== 'object' || Array.isArray(chat.mapping)) continue
    let nodes: ChatNode[]
    if (chat.current_node && Object.hasOwn(chat.mapping, chat.current_node)) {
      const path: ChatNode[] = [],
        seen = new Set<string>()
      let id: string | undefined = chat.current_node
      while (id && Object.hasOwn(chat.mapping, id) && !seen.has(id)) {
        seen.add(id)
        const node: ChatNode = chat.mapping[id]
        path.push(node)
        id = node.parent
      }
      nodes = path.reverse()
    } else nodes = Object.values(chat.mapping)
    const messages = nodes
      .filter(
        (n) =>
          n?.message?.author?.role === 'user' &&
          ['text', 'multimodal_text'].includes(n.message.content?.content_type || ''),
      )
      .flatMap((n) => n.message?.content?.parts || [])
      .filter((s): s is string => typeof s === 'string')
    result.push({
      id: String(index) + '-' + (chat.id || ''),
      title: typeof chat.title === 'string' ? chat.title.slice(0, 100) : '未命名對話',
      messages,
    })
  }
  if (!result.length)
    throw Error('找不到支援的對話結構。檔案需包含 mapping 與 message.author.role。')
  return result
}
const sensitive =
  /電子?[郵信]箱|密碼|密鑰|金鑰|憑證|身分證|電話|住址|地址|卡號|帳號|聯絡人|姓名|機密|token|password|secret|api.?key|bearer|BEGIN .*PRIVATE KEY|@|https?:\/\/|www\.|[A-Za-z0-9_-]{20,}|\d{6,}|\b(?:function|class|import|return|console|const|let)\b|[{}<>]/i
function cleanLines(message: string) {
  return message
    .replace(/\x60\x60\x60[\s\S]*?(?:\x60\x60\x60|$)|~~~[\s\S]*?(?:~~~|$)/g, '\n')
    .split(/\r?\n/)
    .filter((line) => !sensitive.test(line))
    .map((line) => line.replace(/\x60[^\x60]*\x60/g, ' '))
}
export function analyze(
  chats: Conversation[],
  skipped: Set<string>,
  dictionary: Record<string, string[]>,
): Entry[] {
  const byType = new Map<Entry['type'], Map<string, number>>()
  const count = (type: Entry['type'], text: string) => {
    if (!text || [...text].some((ch) => !Object.hasOwn(dictionary, ch))) return
    const group = byType.get(type) || new Map<string, number>()
    group.set(text, (group.get(text) || 0) + 1)
    byType.set(type, group)
  }
  const words = new Intl.Segmenter('zh-TW', { granularity: 'word' })
  for (const chat of chats)
    if (!skipped.has(chat.id))
      for (const msg of chat.messages)
        for (const line of cleanLines(msg)) {
          const spans = line.match(/[\p{Script=Han}]+/gu) || []
          for (const span of spans) {
            for (const ch of span) count('字', ch)
            for (const { segment, isWordLike } of words.segment(span))
              if (isWordLike && [...segment].length >= 2) count('詞', segment)
            if ([...span].length >= 4 && [...span].length <= 32) count('句', span)
          }
          const paragraph = spans.join('')
          if (spans.length > 1 && [...paragraph].length >= 8 && [...paragraph].length <= 80)
            count('段', paragraph)
        }
  const result: Entry[] = []
  for (const [type, limit] of [
    ['字', 60],
    ['詞', 45],
    ['句', 30],
    ['段', 15],
  ] as const) {
    const sorted = Array.from(byType.get(type) || []).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-TW'),
    )
    result.push(...sorted.slice(0, limit).map(([text, count]) => ({ type, text, count })))
  }
  return result
}
export function personalPractice(
  entries: Entry[],
  errors: string[],
  general: string[],
  dictionary: Record<string, string[]>,
): string[] {
  function sample(pool: Entry[], n: number) {
    const result: string[] = []
    for (let i = 0; i < n && pool.length; i++) {
      const total = pool.reduce((sum, e) => sum + e.count, 0)
      let point = Math.random() * total
      const index = pool.findIndex((e) => (point -= e.count) < 0)
      result.push(pool.splice(Math.max(0, index), 1)[0].text)
    }
    return result
  }
  const toPool = (characters: string[]) =>
    [...new Set(characters)]
      .filter((ch) => dictionary[ch])
      .map((text) => ({ type: '字' as const, text, count: 1 }))
  const personal = [...entries],
    generalPool = toPool(general)
  const selection = [
    ...sample(personal, 5),
    ...sample(toPool(errors), 3),
    ...sample(generalPool, 2),
  ]
  selection.push(...sample(personal, 10 - selection.length))
  selection.push(...sample(generalPool, 10 - selection.length))
  for (let i = selection.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[selection[i], selection[j]] = [selection[j], selection[i]]
  }
  return selection
}
