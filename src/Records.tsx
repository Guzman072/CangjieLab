import { useEffect, useState } from 'react'
import { lessons, type Lesson } from './curriculum'
import { accuracy, stars, validEvent } from './learning'
import {
  getCards,
  getLessonStats,
  mergeEvents,
  preferences,
  readDraftMistakes,
  readEvents,
  savePreferences,
  setBookmark,
  type Preferences,
  type StudyEvent,
} from './store'
import { localTime, t } from './i18n'

type Props = { page: 'stats' | 'bookmarks' | 'settings'; onReview: (lesson: Lesson) => void }
export default function Records({ page, onReview }: Props) {
  const [events, setEvents] = useState<StudyEvent[]>([])
  const [draftMistakes, setDraftMistakes] = useState<StudyEvent[]>([])
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  const [prefs, setPrefs] = useState(preferences)
  const [filter, setFilter] = useState<'active' | 'manual' | 'history'>('active')
  const [limit, setLimit] = useState(30)
  useEffect(() => {
    let live = true
    const load = () => {
      void Promise.all([
        readEvents(),
        page === 'bookmarks' ? readDraftMistakes() : Promise.resolve([]),
      ])
        .then(([v, d]) => {
          if (live) {
            setEvents(v)
            setDraftMistakes(d)
            setReady(true)
          }
        })
        .catch(() => {
          if (live) setMessage('無法讀取 IndexedDB。')
        })
    }
    load()
    window.addEventListener('cangjie:studied', load)
    return () => {
      live = false
      window.removeEventListener('cangjie:studied', load)
    }
  }, [page])
  const sessions = events.filter((e) => e.kind === 'session').reverse()
  const stats = getLessonStats(events)
  const cards = [
    ...getCards([
      ...events,
      ...draftMistakes.filter((d) => !events.some((e) => e.id === d.id)),
    ]).values(),
  ].sort((a, b) => b.errors - a.errors)
  const selected = cards.filter((c) =>
    filter === 'active' ? c.active : filter === 'manual' ? c.manual : c.errors > 0,
  )
  const answers = sessions.flatMap((e) => e.payload.answers)
  function setPref<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    const next = { ...prefs, [key]: value }
    try {
      savePreferences(next)
      setPrefs(next)
      setMessage('設定已儲存。')
    } catch {
      setMessage('無法寫入設定。')
    }
  }
  async function restore(file?: File) {
    if (!file) return
    try {
      if (file.size > 64 * 1024 * 1024) throw Error('備份超過 64 MiB。')
      const json = JSON.parse(await file.text())
      if (
        json.format !== 'cangjielab' ||
        json.version !== 1 ||
        !Array.isArray(json.events) ||
        !json.events.every(validEvent)
      )
        throw Error('備份格式不符。')
      await mergeEvents(json.events)
      setMessage('匯入完成，既有紀錄已保留，相同識別的紀錄只計一次。')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '無法匯入。')
    }
  }
  async function backup() {
    try {
      const data = { format: 'cangjielab', version: 1, events: await readEvents() }
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data)], { type: 'application/json' }),
      )
      const a = document.createElement('a')
      a.href = url
      a.download = 'cangjielab-' + new Date().toISOString().slice(0, 10) + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 3000)
      setMessage('已建立學習備份。')
    } catch {
      setMessage('無法匯出學習紀錄。')
    }
  }
  return (
    <section className="records">
      <h1>{t(page)}</h1>
      {message && <p role="status">{message}</p>}
      {page === 'settings' ? (
        <>
          <section>
            <h2>顯示與練習</h2>
            {(['theme', 'hints', 'keyboard', 'articleInput'] as const).map((key) => (
              <fieldset key={key}>
                <legend>{t(key)}</legend>
                {(key === 'theme'
                  ? (['light', 'dark', 'paper'] as const)
                  : key === 'articleInput'
                    ? (['code', 'ime'] as const)
                    : (['auto', 'on', 'off'] as const)
                ).map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name={key}
                      checked={prefs[key] === value}
                      onChange={() => setPref(key, value as never)}
                    />
                    {t(value)}
                  </label>
                ))}
              </fieldset>
            ))}
            <p className="setting-note">
              中文輸入法模式只用於文章練習：以系統的倉頡輸入法逐字送出，標點與空白會略過。
            </p>
          </section>
          <section>
            <h2>備份與還原</h2>
            <p>備份包含此瀏覽器的課程紀錄、文章逐字作答與收藏。匯入時會合併紀錄。</p>
            <p>
              <button onClick={() => void backup()}>下載學習備份</button>
            </p>
            <label>
              匯入備份檔（JSON）：
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  void restore(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
          </section>
        </>
      ) : !ready ? (
        <p>讀取中…</p>
      ) : page === 'stats' ? (
        <>
          <dl className="stat-strip">
            <div>
              <dt>練習次數</dt>
              <dd>
                <strong>{sessions.length}</strong> 次
              </dd>
            </div>
            <div>
              <dt>整體正確率</dt>
              <dd>
                {answers.length ? <strong>{Math.round(accuracy(answers))}%</strong> : '尚無紀錄'}
              </dd>
            </div>
            <div>
              <dt>練習時間</dt>
              <dd>
                <strong>
                  {Math.round(sessions.reduce((sum, e) => sum + e.payload.elapsedMs, 0) / 60000)}
                </strong>{' '}
                分鐘
              </dd>
            </div>
          </dl>
          <h2>階段進度</h2>
          {[1, 2, 3, 4].map((s, i) => {
            const group = lessons.filter((l) => l.stage === s),
              n = group.filter((l) => stats[l.id]).length
            return (
              <div className="stage-stat" key={s}>
                <b>{['基礎字根', '輔助字形', '漢字分割', '中級練習'][i]}</b>
                <progress aria-label="階段完成課數" value={n} max={group.length || 1} />
                <span>
                  {n} / {group.length} 課
                </span>
              </div>
            )
          })}
          <h2>練習歷史</h2>
          {!sessions.length ? (
            <p>完成第一課後，這裡會顯示正確率、星級與練習時間。</p>
          ) : (
            <ul className="record-list">
              {sessions.slice(0, limit).map((e) => (
                <li key={e.id}>
                  <div>
                    <b>{e.payload.title}</b>
                    <small>
                      {localTime(e.at)}　{t(e.payload.mode)}
                      {'　'}
                      {Math.round(e.payload.elapsedMs / 1000)} 秒
                    </small>
                  </div>
                  <span>
                    {Math.round(accuracy(e.payload.answers))}%{'　'}
                    {'★'.repeat(stars(accuracy(e.payload.answers)))}
                    {'☆'.repeat(3 - stars(accuracy(e.payload.answers)))}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {sessions.length > limit && (
            <button onClick={() => setLimit(limit + 30)}>更多紀錄</button>
          )}
        </>
      ) : (
        <>
          <div className="record-tabs">
            {(['active', 'manual', 'history'] as const).map((f, i) => (
              <button
                key={f}
                aria-pressed={f === filter}
                onClick={() => {
                  setFilter(f)
                  setLimit(30)
                }}
              >
                {['待加強', '手動收藏', '歷史錯題'][i]}
              </button>
            ))}
          </div>
          <p>同一題在三次不同練習都答對後，會移出待加強清單。</p>
          {selected.length > 0 ? (
            <>
              <button
                className="practice-primary"
                onClick={() =>
                  onReview({
                    id: 'review-' + filter,
                    stage: 0,
                    title: '收藏複習',
                    objective: '複習這一組收藏與錯題。',
                    body: [],
                    items: selected.slice(0, 30).map((c) => c.item),
                  })
                }
              >
                練習這 {Math.min(selected.length, 30)} 題
              </button>
              <ul className="record-list">
                {selected.slice(0, limit).map((c) => (
                  <li key={c.item.id}>
                    <div>
                      <b>
                        {c.item.glyph}　{c.item.codes.join(' / ').toUpperCase()}
                      </b>
                      {c.item.prompt && <small>{c.item.prompt}</small>}
                      <small>
                        累計錯 {c.errors} 次，已連續答對 {c.streak} 次
                      </small>
                    </div>
                    <button
                      onClick={() =>
                        void setBookmark(c.item, !c.manual).catch(() =>
                          setMessage('無法更新收藏。'),
                        )
                      }
                    >
                      {c.manual ? '取消手動收藏' : '加入手動收藏'}
                    </button>
                  </li>
                ))}
              </ul>
              {selected.length > limit && (
                <button onClick={() => setLimit(limit + 30)}>更多收藏</button>
              )}
            </>
          ) : (
            <p>目前沒有符合的題目。</p>
          )}
        </>
      )}
    </section>
  )
}
