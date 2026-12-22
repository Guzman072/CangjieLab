import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { dictionary, lessons } from '../curriculum'
import { getCards, type StudyEvent } from '../store'
import { accuracy, getLessonStats } from '../learning'
import { analyze, personalPractice, readExport, readBackup } from './corpus'
import type { Conversation, Deck, Entry } from './corpus'
import { api, decks, ownerStudies, saveDeck, unlock } from './vault'
import type { Status, Vault } from './vault'
import { autoEnabled, setAuto, stopOwnerSync, synchronize, syncMessage } from './sync'
import './owner.css'

function PrivatePractice({ words, onClose }: { words: string[]; onClose: () => void }) {
  const queue = Array.from(words.join('')),
    [answers, setAnswers] = useState<boolean[]>([]),
    [code, setCode] = useState(''),
    [feedback, setFeedback] = useState('')
  const current = queue[answers.length],
    codes = dictionary[current] || []
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    field.current?.focus()
  }, [])
  function submit(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key === ' ' && code && current) {
      e.preventDefault()
      const correct = codes.includes(code)
      setAnswers((a) => [...a, correct])
      setCode('')
      setFeedback(correct ? '答對了' : '「' + current + '」可取 ' + codes.join(' / '))
    }
  }
  return (
    <section aria-label="私人練習">
      <h3>私人練習</h3>
      <p className="owner-practice">
        {queue.map((ch, i) => (
          <span
            key={i}
            className={
              i === answers.length
                ? 'current'
                : answers[i] === true
                  ? 'correct'
                  : answers[i] === false
                    ? 'incorrect'
                    : ''
            }
          >
            {ch}
          </span>
        ))}
      </p>
      {current ? (
        <label>
          英文字碼，空白鍵送出{' '}
          <input
            ref={field}
            value={code}
            autoCapitalize="off"
            autoComplete="off"
            maxLength={12}
            onKeyDown={submit}
            onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z]/g, ''))}
          />
        </label>
      ) : (
        <p>
          已完成，答對 {answers.filter(Boolean).length} / {answers.length} 字。
        </p>
      )}
      <p role="status">{feedback}</p>
      <button onClick={onClose}>返回題庫</button>
    </section>
  )
}

function StudyHistory({ events }: { events: StudyEvent[] }) {
  const [limit, setLimit] = useState(20)
  const sessions = events.filter((e) => e.kind === 'session').reverse()
  const courses = new Map(
    sessions
      .filter((e) => e.payload.mode !== 'article')
      .map((e) => [e.payload.lessonId, e.payload.title]),
  )
  const stats = getLessonStats(events)
  const mistakes = [...getCards(events).values()].filter((c) => c.active || c.manual)
  return (
    <section>
      <h2>跨裝置學習紀錄</h2>
      <p>
        本機與私人 Notion 的已同步紀錄共 {sessions.length} 次練習，{courses.size} 個課程，
        {mistakes.length} 個待加強或收藏項目。
      </p>
      <details>
        <summary>課程進度</summary>
        {courses.size ? (
          <ul>
            {[...courses].slice(0, limit).map(([id, title]) => (
              <li key={id}>
                {title}：{stats[id].attempts} 次，最佳 {Math.round(stats[id].best)}%
              </li>
            ))}
          </ul>
        ) : (
          <p>尚無課程紀錄。</p>
        )}
      </details>
      <details>
        <summary>錯題與收藏</summary>
        {mistakes.length ? (
          <ul>
            {mistakes.slice(0, limit).map((c) => (
              <li key={c.item.id}>
                {c.item.glyph}　{c.item.codes.join(' / ')}　錯 {c.errors} 次
                {c.manual ? '，已收藏' : ''}
              </li>
            ))}
          </ul>
        ) : (
          <p>尚無錯題及收藏。</p>
        )}
      </details>
      <details>
        <summary>練習與文章歷史</summary>
        {sessions.length ? (
          <ul>
            {sessions.slice(0, limit).map((e) => (
              <li key={e.id}>
                {new Date(e.at).toLocaleDateString('zh-TW')}　{e.payload.title}
                {'　'}
                {Math.round(accuracy(e.payload.answers))}%
              </li>
            ))}
          </ul>
        ) : (
          <p>尚無練習紀錄。</p>
        )}
      </details>
      {Math.max(sessions.length, mistakes.length) > limit && (
        <button onClick={() => setLimit(limit + 20)}>顯示更多紀錄</button>
      )}
    </section>
  )
}
function Desk({
  vault,
  syncReady,
  signOut,
}: {
  vault: Vault
  syncReady: boolean
  signOut: () => void
}) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof decks>>>([]),
    [message, setMessage] = useState('')
  const [chats, setChats] = useState<Conversation[]>([]),
    [skip, setSkip] = useState<Set<string>>(new Set())
  const [review, setReview] = useState<Entry[]>([]),
    [selected, setSelected] = useState<Set<number>>(new Set()),
    [share, setShare] = useState(false)
  const [auto, setAutomatic] = useState(autoEnabled),
    [syncStatus, setSyncStatus] = useState(syncMessage)
  const [studyEvents, setStudyEvents] = useState<StudyEvent[]>([])
  const [words, setWords] = useState<string[] | null>(null),
    [deleting, setDeleting] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const refresh = () => decks(vault).then(setRows)
  async function act(fn: () => Promise<void>) {
    try {
      await fn()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '無法完成操作')
    }
  }
  useEffect(() => {
    let alive = true
    const refreshLocal = () => {
      void Promise.all([decks(vault), ownerStudies(vault)])
        .then(([r, events]) => {
          if (alive) {
            setRows(r)
            setStudyEvents(events)
          }
        })
        .catch(() => {
          if (alive) setMessage('無法讀取私人資料庫')
        })
    }
    const update = () => {
      setSyncStatus(syncMessage())
      setAutomatic(autoEnabled())
      refreshLocal()
    }
    refreshLocal()
    window.addEventListener('cangjie:sync-status', update)
    return () => {
      alive = false
      window.removeEventListener('cangjie:sync-status', update)
    }
  }, [vault])
  const visible = rows.filter((r) => !r.record.payload.deleted)
  function discard() {
    setReview([])
    setChats([])
    setSkip(new Set())
    setSelected(new Set())
    setShare(false)
    if (file.current) file.current.value = ''
  }
  async function openFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    discard()
    setMessage('')
    await act(async () => {
      const next: Conversation[] = []
      if (files.reduce((sum, f) => sum + f.size, 0) > 64 * 1024 * 1024)
        throw Error('單次匯入上限為 64 MiB，請分批選取匯出的 JSON 分檔。')
      for (const [i, f] of files.entries()) {
        const raw = JSON.parse(await f.text()),
          restored = readBackup(raw, dictionary)
        if (restored) {
          if (files.length !== 1) throw Error('請單獨選取一份私人備份檔。')
          setReview(restored)
          setMessage('請勾選要還原的私人項目。')
          return
        }
        next.push(...readExport(raw).map((c) => ({ ...c, id: i + '/' + c.id })))
      }
      setChats(next)
    })
  }
  function preview() {
    const next = analyze(chats, skip, dictionary)
    setReview(next)
    setSelected(new Set())
    setShare(false)
    setMessage(next.length ? '請逐項勾選可以保留的內容。' : '選取的對話沒有可練習的內容。')
  }
  async function save() {
    const entries = review.filter((_, index) => selected.has(index))
    if (!entries.length) return
    for (let i = 0; i < entries.length; i += 150) {
      const record: Deck = {
        id: 'deck-' + crypto.randomUUID(),
        kind: 'corpus',
        at: Date.now(),
        payload: { deleted: false, entries: entries.slice(i, i + 150) },
      }
      await saveDeck(vault, record, share)
    }
    discard()
    await refresh()
    setMessage('已儲存所選的 ' + entries.length + ' 個項目。')
    if (share && autoEnabled()) await synchronize()
  }
  async function remove(id: string) {
    const row = rows.find((r) => r.record.id === id)
    if (!row) return
    await saveDeck(
      vault,
      { ...row.record, at: Date.now(), payload: { deleted: true, entries: [] } },
      row.share,
    )
    setDeleting(null)
    await refresh()
    setMessage(
      row.share ? '已刪除本機內容。下次同步時會清除 Notion 題庫內容。' : '已刪除本機內容。',
    )
    if (row.share && autoEnabled()) await synchronize()
  }
  async function practice() {
    const entries = visible.flatMap((d) => d.record.payload.entries)
    const errors = [...getCards(studyEvents).values()]
      .filter((c) => c.active)
      .map((c) => c.item.glyph)
    const general = lessons
      .filter((l) => l.stage === 4)
      .slice(0, 5)
      .flatMap((l) => l.items.map((i) => i.glyph))
    setWords(personalPractice(entries, errors, general, dictionary))
  }
  function backup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, decks: visible.map((r) => r.record) }, null, 2)], {
        type: 'application/json',
      }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'cangjielab-private-derived.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <>
      <div className="owner-tools">
        <button onClick={signOut}>登出</button>
      </div>
      <section>
        <h2>學習紀錄同步</h2>
        <p>
          同步會合併本機課程、收藏、公開文章紀錄，以及你已勾選允許同步的私人題庫。自訂文章留在本機。
        </p>
        {syncReady ? (
          <>
            <button onClick={() => void act(synchronize)}>同意並同步一次</button>{' '}
            <label>
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => {
                  setAutomatic(e.target.checked)
                  setAuto(e.target.checked)
                  if (e.target.checked) void synchronize()
                }}
              />
              同意在這部裝置自動同步
            </label>
          </>
        ) : (
          <p>尚未連接 Notion，可先使用本機私人題庫。</p>
        )}
        <p role="status">{syncStatus}</p>
      </section>
      {words ? (
        <PrivatePractice words={words} onClose={() => setWords(null)} />
      ) : (
        <>
          <StudyHistory events={studyEvents} />
          <section>
            <h2>匯入對話語料</h2>
            <p>
              選取 ChatGPT 匯出壓縮檔內的對話
              JSON。在這部裝置分析本人訊息，預覽後逐項選擇要保存的字、詞、句或段落。
            </p>
            <label>
              對話 JSON（可多選）或單一私人備份{' '}
              <input
                ref={file}
                type="file"
                accept=".json,application/json"
                multiple
                onChange={(e) => void openFiles(e)}
              />
            </label>
            {chats.length > 0 && (
              <>
                <fieldset>
                  <legend>納入分析的對話</legend>
                  <div className="owner-scroll">
                    {chats.map((c) => (
                      <label key={c.id}>
                        <input
                          type="checkbox"
                          checked={!skip.has(c.id)}
                          onChange={() => {
                            const next = new Set(skip)
                            if (next.has(c.id)) next.delete(c.id)
                            else next.add(c.id)
                            setSkip(next)
                            setReview([])
                            setSelected(new Set())
                          }}
                        />
                        {c.title}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <button onClick={preview}>分析並預覽</button>{' '}
                <button onClick={discard}>清除匯入預覽</button>
              </>
            )}
            {review.length > 0 && (
              <>
                <fieldset>
                  <legend>逐項審查（已選 {selected.size}）</legend>
                  <p>自動篩選可能遺漏人名或私人表達。請檢查每一項。</p>
                  <div className="owner-scroll">
                    {review.map((e, i) => (
                      <label key={i}>
                        <input
                          type="checkbox"
                          checked={selected.has(i)}
                          onChange={() => {
                            const next = new Set(selected)
                            if (next.has(i)) next.delete(i)
                            else next.add(i)
                            setSelected(next)
                          }}
                        />
                        {e.type}：{e.text}（{e.count} 次）
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label>
                  <input
                    type="checkbox"
                    checked={share}
                    onChange={(e) => setShare(e.target.checked)}
                  />
                  允許所選項目同步到私人 Notion
                </label>{' '}
                <button disabled={!selected.size} onClick={() => void act(save)}>
                  儲存勾選項目
                </button>
              </>
            )}
          </section>
          <section>
            <h2>我的私人題庫</h2>
            {visible.length === 0 ? (
              <p>目前沒有已審查的題庫。</p>
            ) : (
              <>
                <p>
                  每輪優先抽取五個私人項目、三個常錯字及兩個台灣常用字。某一類數量不足時，以其餘字詞補足。
                </p>
                <button onClick={() => void act(practice)}>開始個人化練習</button>{' '}
                <button onClick={backup}>匯出私人題庫（明文 JSON）</button>
                <ul>
                  {visible.map(({ record, share: shared }) => (
                    <li key={record.id}>
                      {new Date(record.at).toLocaleDateString('zh-TW')}
                      {'　'}
                      {record.payload.entries.length} 項，{shared ? '可同步' : '僅本機'}{' '}
                      {deleting === record.id ? (
                        <>
                          <button onClick={() => void act(() => remove(record.id))}>
                            確認刪除這批題庫
                          </button>{' '}
                          <button onClick={() => setDeleting(null)}>取消</button>
                        </>
                      ) : (
                        <button onClick={() => setDeleting(record.id)}>刪除</button>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </>
      )}
      <p role="status">{message}</p>
    </>
  )
}
export default function Owner() {
  const [state, setState] = useState<Status | null>(null),
    [vault, setVault] = useState<Vault | null>(null),
    [error, setError] = useState(''),
    [refreshId, setRefreshId] = useState(0)
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const clear = () => {
      if (alive) {
        setState({ configured: true, owner: false, syncReady: false })
        setVault(null)
      }
    }
    async function load() {
      try {
        const status = await api<Status>('auth/status')
        const unlocked = status.owner ? await unlock(status) : null
        if (!alive) return
        setState(status)
        setVault(unlocked)
        setError('')
        clearTimeout(timer)
        if (unlocked) timer = setTimeout(clear, Math.max(0, unlocked.expires * 1000 - Date.now()))
      } catch {
        if (alive) {
          clear()
          setError('私人服務目前無法連線。')
        }
      }
    }
    void load()
    const storage = (e: StorageEvent) => {
      if (e.key === 'cangjie-owner-logout') clear()
    }
    window.addEventListener('storage', storage)
    return () => {
      alive = false
      clearTimeout(timer)
      window.removeEventListener('storage', storage)
    }
  }, [refreshId])
  async function signOut() {
    stopOwnerSync()
    try {
      await api('auth/logout', 'POST')
      localStorage.setItem('cangjie-owner-logout', String(Date.now()))
      setVault(null)
      setRefreshId((i) => i + 1)
    } catch {
      setError('登出尚未完成，請確認網路後再試。')
    }
  }
  return (
    <div className="owner-page">
      <h1>私人專區</h1>
      {error && (
        <p role="alert">
          {error} <button onClick={() => setRefreshId((i) => i + 1)}>重試</button>
        </p>
      )}
      {vault && state ? (
        <Desk vault={vault} syncReady={state.syncReady} signOut={() => void signOut()} />
      ) : (
        <section>
          <h2>網站擁有者登入</h2>
          <p>以指定的 Google 帳號使用個人語料和 Notion 同步。公開課程的進度會儲存在目前瀏覽器。</p>
          {!state ? (
            <p>正在確認登入狀態…</p>
          ) : state.configured && !error ? (
            <a href="/api/auth/login">使用 Google 登入</a>
          ) : !error ? (
            <p>此網站尚未設定擁有者登入。</p>
          ) : null}
        </section>
      )}
    </div>
  )
}
