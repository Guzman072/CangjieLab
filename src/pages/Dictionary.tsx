import { useMemo, useState } from 'react'
import { character, dictionary } from '../curriculum'
import { getCards, setBookmark, type StudyEvent } from '../store'

const all = Object.entries(dictionary)
const keyRoots = Array.from('日月金木水火土竹戈十大中一弓人心手口尸廿山女田難卜')
const rootNames = (code: string) =>
  Array.from(code, (letter) => keyRoots[letter.charCodeAt(0) - 97] || letter.toUpperCase()).join(
    ' ',
  )
const pageSize = 30

function lookup(query: string) {
  if (!query) return []
  if (/^[a-z]{1,5}$/i.test(query)) {
    const normalized = query.toLowerCase()
    return all.filter(([, codes]) => codes.includes(normalized))
  }
  return [...new Set(Array.from(query))]
    .filter((glyph) => !!dictionary[glyph])
    .map((glyph) => [glyph, dictionary[glyph]] as [string, string[]])
}

export default function Dictionary({ events }: { events: StudyEvent[] }) {
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(pageSize)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)
  const found = useMemo(() => lookup(query.trim()), [query])
  const cards = useMemo(() => getCards(events), [events])
  function change(value: string) {
    setQuery(value)
    setLimit(pageSize)
    setNotice('')
  }
  async function bookmark(glyph: string, active: boolean) {
    setPending(true)
    try {
      await setBookmark(character(glyph), active)
      setNotice(active ? '已加入收藏。' : '已取消手動收藏。')
    } catch {
      setNotice('無法儲存收藏，請確認瀏覽器允許本機儲存。')
    } finally {
      setPending(false)
    }
  }
  return (
    <>
      <header className="page-heading">
        <h1>字典查碼</h1>
        <p>輸入漢字查看第五代倉頡碼，或用完整英文字碼反查漢字。</p>
      </header>
      <section className="lookup">
        <label htmlFor="lookup">漢字或倉頡碼</label>
        <input
          id="lookup"
          type="search"
          maxLength={100}
          autoComplete="off"
          value={query}
          onChange={(event) => change(event.target.value)}
          placeholder="例如：明、學、AB"
        />
        {!query && (
          <div className="examples">
            <span>試著查詢</span>
            {['明', '學', '水', 'AB'].map((value) => (
              <button key={value} onClick={() => change(value)}>
                {value}
              </button>
            ))}
          </div>
        )}
      </section>
      <p className="reading-note" role="status">
        {notice ||
          (query.trim()
            ? '找到 ' + found.length + ' 個字'
            : '共收錄 ' + all.length.toLocaleString('zh-TW') + ' 個字形')}
      </p>
      {found.length > 0 && (
        <div className="dictionary-results">
          {found.slice(0, limit).map(([glyph, codes]) => {
            const saved = cards.get('char:' + glyph)?.manual ?? false
            return (
              <article key={glyph} className="dictionary-row">
                <h2 className="copy-grid">{glyph}</h2>
                <div className="code-list">
                  {codes.map((code) => (
                    <div key={code}>
                      <kbd>{code.toUpperCase()}</kbd>
                      <span>{rootNames(code)}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="button secondary"
                  disabled={pending}
                  aria-pressed={saved}
                  onClick={() => void bookmark(glyph, !saved)}
                >
                  {saved ? '取消收藏' : '收藏字形'}
                </button>
              </article>
            )
          })}
          {found.length > limit && (
            <button className="button secondary" onClick={() => setLimit(limit + pageSize)}>
              顯示更多結果
            </button>
          )}
        </div>
      )}
    </>
  )
}
