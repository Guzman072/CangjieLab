import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Item, Lesson } from './curriculum'
import { dictionary, lessons } from './curriculum'
import {
  accuracy,
  mastery,
  hintRecommended,
  makeQueue,
  stars,
  typedAnswer,
  type Answer,
  type Mode,
  type StudyEvent,
} from './learning'
import {
  finishDraft,
  preferences,
  readDraft,
  readDraftMistakes,
  readEvents,
  saveDraft,
  savePreferences,
} from './store'

type Props = { lesson: Lesson; mode: Mode; onExit: () => void; onNext: () => void }
type Round = { id: string; queue: Item[]; answers: Answer[]; elapsedMs: number; buffer: string }
const keyboard = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
const labels: Record<string, string> = Object.fromEntries(
  Array.from('abcdefghijklmnopqrstuvwxy').map((k, i) => [
    k,
    Array.from('日月金木水火土竹戈十大中一弓人心手口尸廿山女田難卜')[i],
  ]),
)
const modeName = { practice: '練習', exam: '測驗', article: '文章練習' }
const formatTime = (ms: number) =>
  Math.floor(ms / 60000) + ' 分 ' + (Math.floor(ms / 1000) % 60) + ' 秒'
function AnswerHistory({ answers, reveal }: { answers: Answer[]; reveal: boolean }) {
  const mistakes = answers.filter((a) => !a.correct)
  const [errorsOnly, setErrorsOnly] = useState(reveal && mistakes.length > 0)
  const [limit, setLimit] = useState(30)
  const list = errorsOnly ? mistakes : answers
  if (!answers.length) return null
  return (
    <section className="answer-history">
      <h3>已答題目</h3>
      <label>
        <input
          type="checkbox"
          checked={errorsOnly}
          onChange={(e) => {
            setErrorsOnly(e.target.checked)
            setLimit(30)
          }}
        />{' '}
        只看錯題（{mistakes.length}）
      </label>
      <ol>
        {list.slice(0, limit).map((a, i) => (
          <li key={i}>
            <b>{a.item.glyph}</b>　
            <span className={a.correct ? 'feedback-right' : 'feedback-wrong'}>
              {a.correct ? '✓ 答對' : '× 答錯'}
            </span>
            {a.item.prompt && <span>　{a.item.prompt}</span>}
            {reveal && (
              <span>
                　輸入 {a.typed ?? a.input.toUpperCase()}　正確碼{' '}
                {a.item.codes.join(' / ').toUpperCase()}
              </span>
            )}
          </li>
        ))}
      </ol>
      {limit < list.length && (
        <button onClick={() => setLimit(limit + 30)}>顯示更多已答題目</button>
      )}
    </section>
  )
}
export default function Practice({ lesson, mode, onExit, onNext }: Props) {
  const draftKey = mode + '|' + lesson.id
  const [round, setRound] = useState<Round | null>(null)
  const [phase, setPhase] = useState<'ready' | 'active' | 'paused' | 'result'>('ready')
  const [events, setEvents] = useState<StudyEvent[]>([])
  const [error, setError] = useState('')
  const [hintOverride, setHint] = useState<boolean | null>(null)
  const [keysOverride, setKeys] = useState<boolean | null>(null)
  const [saved, setSaved] = useState(false)
  const area = useRef<HTMLDivElement>(null)
  const latest = useRef<Round | null>(null)
  const since = useRef(0)
  const [prefs] = useState(preferences)
  // Article practice can also accept characters committed by the learner's own system IME.
  const [ime, setIme] = useState(mode === 'article' && prefs.articleInput === 'ime')
  const [latin, setLatin] = useState(false)
  const imeField = useRef<HTMLInputElement>(null)
  const imeComposing = useRef(false)
  const focus = () => area.current?.focus({ preventScroll: true })
  useEffect(() => {
    if (phase === 'active' && ime) imeField.current?.focus({ preventScroll: true })
  }, [phase, ime])
  function chooseInput(next: boolean) {
    setIme(next)
    setLatin(false)
    try {
      savePreferences({ ...preferences(), articleInput: next ? 'ime' : 'code' })
    } catch {
      /* The choice still applies to this session when storage is unavailable. */
    }
    focus()
  }
  const save = useCallback(
    (r: Round) => {
      void saveDraft(draftKey, r).catch(() => setError('瀏覽器無法儲存進度，請檢查剩餘空間。'))
    },
    [draftKey],
  )
  useEffect(() => {
    let live = true
    Promise.all([readEvents(), readDraft(draftKey), readDraftMistakes(draftKey)])
      .then(([history, draft, pending]) => {
        if (!live) return
        const r =
          draft?.queue?.length && draft.answers.length < draft.queue.length
            ? draft
            : {
                id: crypto.randomUUID(),
                queue: makeQueue(lesson, mode, [...history, ...pending], lessons),
                answers: [],
                elapsedMs: 0,
                buffer: '',
              }
        setEvents(history)
        latest.current = r
        setRound(r)
        setPhase(draft ? 'paused' : 'ready')
        focus()
      })
      .catch(() => {
        if (live) setError('無法開啟本機學習紀錄。請允許瀏覽器使用 IndexedDB 後重新載入。')
      })
    return () => {
      live = false
    }
  }, [lesson, mode, draftKey])
  const index = round?.answers.length ?? 0
  const item = round?.queue[index]
  const counts = useMemo(() => mastery(events), [events])
  const suggested = item ? hintRecommended(lesson.stage, item, counts) : false
  const hint =
    mode !== 'exam' && (hintOverride ?? (prefs.hints === 'auto' ? suggested : prefs.hints === 'on'))
  const keys =
    keysOverride ??
    (prefs.keyboard === 'auto' ? suggested && mode !== 'exam' : prefs.keyboard === 'on')
  const immediate = (i: Item) =>
    mode !== 'article' &&
    (i.id.startsWith('root:') || i.id.startsWith('aux:')) &&
    i.codes.every((c) => c.length === 1)
  function start() {
    if (!round?.queue.length) return
    since.current = performance.now()
    setPhase('active')
    focus()
  }
  function tick(r: Round) {
    const now = performance.now()
    const elapsedMs =
      r.elapsedMs + (since.current ? Math.max(0, Math.round(now - since.current)) : 0)
    since.current = now
    return { ...r, elapsedMs }
  }
  function update(r: Round) {
    latest.current = r
    setRound(r)
  }
  function pause() {
    if (phase !== 'active' || !latest.current) return
    const r = tick(latest.current)
    since.current = 0
    update(r)
    save(r)
    setPhase('paused')
    focus()
  }
  useEffect(() => {
    if (phase !== 'active') return
    const hide = () => {
      if (document.hidden) pause()
    }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  })
  async function finish(r: Round) {
    try {
      await finishDraft(draftKey, {
        kind: 'session',
        id: r.id,
        at: Date.now(),
        payload: {
          lessonId: lesson.id,
          title: lesson.title,
          mode,
          answers: r.answers,
          elapsedMs: r.elapsedMs,
        },
      })
      setSaved(true)
      setError('')
    } catch {
      setError('本次結果尚未儲存。請釋出瀏覽器空間後重試。')
    }
  }
  function commit(r: Round, added: Answer[]) {
    const next = { ...tick(r), buffer: '', answers: [...r.answers, ...added] }
    update(next)
    if (next.answers.length === next.queue.length) {
      since.current = 0
      setPhase('result')
      void finish(next)
      focus()
      return
    }
    // The draft store appends the last answer per write, so a committed IME phrase is saved one answer at a time.
    for (let n = r.answers.length + 1; n <= next.answers.length; n++)
      save({ ...next, answers: next.answers.slice(0, n) })
  }
  function submit(input: string) {
    const r = latest.current
    if (!r || !input) return
    const target = r.queue[r.answers.length]
    if (!target) return
    commit(r, [{ item: target, input, correct: target.codes.includes(input) }])
  }
  function typeCharacters(text: string) {
    const r = latest.current
    if (phase !== 'active' || !r || !text) return
    const added: Answer[] = []
    let sawLatin = false
    for (const ch of Array.from(text)) {
      const target = r.queue[r.answers.length + added.length]
      if (!target) break
      if (/[A-Za-z]/.test(ch)) sawLatin = true
      // Punctuation, digits and spaces are not part of the article queue, matching letter mode.
      else if (dictionary[ch]?.length || /\p{Script=Han}/u.test(ch))
        added.push(typedAnswer(target, ch))
    }
    setLatin(sawLatin)
    if (added.length) commit(r, added)
  }
  function takeField(field: HTMLInputElement) {
    const value = field.value
    field.value = ''
    typeCharacters(value)
  }
  function letter(k: string) {
    const r = latest.current
    if (phase !== 'active' || !r) return
    const target = r.queue[r.answers.length]
    if (!target) return
    if (immediate(target)) {
      submit(k)
      return
    }
    if (r.buffer.length < 12) {
      const next = { ...tick(r), buffer: r.buffer + k }
      update(next)
      save(next)
    }
  }
  const compose = useRef(false)
  function keydown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (
      e.defaultPrevented ||
      e.nativeEvent.isComposing ||
      e.nativeEvent.keyCode === 229 ||
      compose.current ||
      e.repeat ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey
    )
      return
    const el = e.target as HTMLElement
    if (el.closest('input,textarea,select,[contenteditable="true"]') || e.key === 'Tab') return
    if (el.closest('button,a') && ['Enter', ' '].includes(e.key)) return
    const k = e.key.toLowerCase()
    if (k === 'enter' && phase !== 'active') {
      e.preventDefault()
      if (phase === 'result') {
        if (saved) onNext()
      } else start()
    } else if (k === 'escape') {
      e.preventDefault()
      if (phase === 'active') pause()
      else if (phase === 'paused') start()
      else onExit()
    } else if (phase === 'active') {
      if (k === '?' && mode !== 'exam') {
        e.preventDefault()
        setHint(!hint)
      } else if (k === '[') {
        e.preventDefault()
        setKeys(!keys)
      } else if (/^[a-z]$/.test(k)) {
        e.preventDefault()
        letter(k)
      } else if (k === ' ') {
        e.preventDefault()
        submit(latest.current?.buffer ?? '')
      } else if (k === 'backspace' && latest.current) {
        e.preventDefault()
        const r = { ...tick(latest.current), buffer: latest.current.buffer.slice(0, -1) }
        update(r)
        save(r)
      }
    }
  }
  const count = round?.queue.length ?? 0
  const last = round?.answers.at(-1)
  const startIndex = Math.floor(index / 10) * 10
  return (
    <div
      ref={area}
      tabIndex={-1}
      className="practice-area"
      aria-label="鍵盤練習區"
      onKeyDown={keydown}
      onCompositionStart={() => {
        compose.current = true
      }}
      onCompositionEnd={() => {
        compose.current = false
      }}
    >
      <header className="practice-heading">
        <div>
          <small>{modeName[mode]}</small>
          <h1>{lesson.title}</h1>
        </div>
        {phase === 'active' ? (
          <button onClick={pause}>
            暫停 <kbd>Esc</kbd>
          </button>
        ) : (
          <button onClick={onExit}>返回教材</button>
        )}
      </header>
      {error && (
        <p role="alert" className="feedback-wrong">
          {error}
        </p>
      )}
      {!round && !error && <p role="status">載入本機進度…</p>}
      {round && phase === 'result' && (
        <section className="practice-results">
          <h2>本次{modeName[mode]}結果</h2>
          <div className="result-numbers">
            <strong>{Math.round(accuracy(round.answers) * 10) / 10}%</strong>
            <span aria-label={stars(accuracy(round.answers)) + ' 星'}>
              {'★'.repeat(stars(accuracy(round.answers)))}
              {'☆'.repeat(3 - stars(accuracy(round.answers)))}
            </span>
          </div>
          <p>
            答對 {round.answers.filter((a) => a.correct).length} / {count} 題　·　
            {formatTime(round.elapsedMs)}　·　每分鐘{' '}
            {Math.round((count * 60000) / Math.max(1000, round.elapsedMs))} 字
          </p>
          <p aria-live="polite">
            {saved ? '已儲存本次紀錄。' : error ? '等待重新儲存。' : '正在儲存…'}
          </p>
          <button className="practice-primary" disabled={!saved} onClick={onNext}>
            繼續 <kbd>Enter</kbd>
          </button>
          {error && <button onClick={() => void finish(round)}>重新儲存</button>}
          <AnswerHistory answers={round.answers} reveal />
        </section>
      )}
      {round && phase !== 'result' && (
        <>
          <div className="progress-line">
            <span>
              {index} / {count} 題
            </span>
            <progress aria-label="本次完成題數" max={count || 1} value={index} />
            <span>{index ? Math.round(accuracy(round.answers)) + '%' : '待作答'}</span>
          </div>
          {phase !== 'active' ? (
            <section className="practice-intro">
              <h2>{phase === 'paused' ? '練習已暫停' : '準備開始'}</h2>
              <p>{lesson.objective}</p>
              <p>
                {ime
                  ? '以系統的中文輸入法逐字送出，標點、數字與空白會略過。'
                  : '字根單鍵即判。漢字輸入字碼後按空白鍵送出。'}
              </p>
              {mode === 'article' && (
                <fieldset className="input-mode">
                  <legend>輸入方式</legend>
                  <button type="button" aria-pressed={!ime} onClick={() => chooseInput(false)}>
                    字母取碼
                  </button>
                  <button type="button" aria-pressed={ime} onClick={() => chooseInput(true)}>
                    中文輸入法
                  </button>
                </fieldset>
              )}
              <button className="practice-primary" onClick={start} disabled={!count}>
                {phase === 'paused' ? '接續上次進度' : '開始' + modeName[mode]} <kbd>Enter</kbd>
              </button>
              {phase === 'paused' && (
                <AnswerHistory answers={round.answers} reveal={mode !== 'exam'} />
              )}
            </section>
          ) : (
            <>
              <div className="character-row" aria-label="練習題目">
                {round.queue.slice(startIndex, startIndex + 10).map((q, i) => {
                  const pos = startIndex + i
                  const a = round.answers[pos]
                  return (
                    <span
                      key={pos}
                      aria-current={pos === index ? 'step' : undefined}
                      className={
                        pos === index ? 'current' : a ? (a.correct ? 'right' : 'wrong') : ''
                      }
                    >
                      {q.glyph}
                      {a && (
                        <small aria-label={a.correct ? '答對' : '答錯'}>
                          {a.correct ? '✓' : '×'}
                        </small>
                      )}
                    </span>
                  )
                })}
              </div>
              {item?.prompt && <p className="question-prompt">{item.prompt}</p>}
              {ime ? (
                <div className="answer-bar ime-bar">
                  <label>
                    <small>中文輸入</small>{' '}
                    <input
                      ref={imeField}
                      className="ime-input"
                      lang="zh-Hant-TW"
                      autoComplete="off"
                      spellCheck={false}
                      aria-label="以中文輸入法輸入目前的字"
                      onCompositionStart={() => {
                        imeComposing.current = true
                      }}
                      onCompositionEnd={(e) => {
                        imeComposing.current = false
                        takeField(e.currentTarget)
                      }}
                      onInput={(e) => {
                        if ((e.nativeEvent as InputEvent).isComposing || imeComposing.current) return
                        takeField(e.currentTarget)
                      }}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing || imeComposing.current) return
                        if (e.key === 'Escape') {
                          e.preventDefault()
                          pause()
                        } else if (e.key === 'Enter') e.preventDefault()
                      }}
                    />
                  </label>
                  <span>以系統倉頡輸入法逐字送出　·　標點略過　·　Esc 暫停</span>
                </div>
              ) : (
              <div className="answer-bar">
                <div>
                  <small>輸入碼</small> <output>{round.buffer.toUpperCase() || '＿'}</output>
                </div>
                <span>
                  {item?.id.startsWith('part:')
                    ? '只取' + item.id.split(':').at(-1)
                    : item?.id.startsWith('aux:')
                      ? '部件所屬鍵'
                      : item?.id.startsWith('root:')
                        ? '字根鍵位'
                        : '整字取碼'}
                  　·　{item && immediate(item) ? '按字母鍵即送出' : '空白鍵送出'}　·　退格修正
                </span>
              </div>
              )}
              <div className="practice-feedback" role="status">
                {last ? (
                  <span className={last.correct ? 'feedback-right' : 'feedback-wrong'}>
                    {last.item.glyph} {last.correct ? '答對' : '答錯'}
                    {!last.correct && last.typed ? '（輸入「' + last.typed + '」）' : ''}
                    {!last.correct && mode !== 'exam'
                      ? '　正確碼 ' + last.item.codes.join(' / ').toUpperCase()
                      : ''}
                  </span>
                ) : (
                  <span>第 1 題，請輸入{ime ? '文字' : '字碼'}。</span>
                )}
                {ime && latin && (
                  <span className="feedback-wrong">偵測到英文字母，請切換為中文輸入法。</span>
                )}
                {hint && item && (
                  <span>
                    提示　<b>{item.codes[0].toUpperCase()}</b>
                  </span>
                )}
              </div>
              <div className="practice-tools">
                {mode !== 'exam' && (
                  <button
                    aria-pressed={hint}
                    onClick={() => {
                      setHint(!hint)
                      if (ime) imeField.current?.focus({ preventScroll: true })
                      else focus()
                    }}
                  >
                    提示 <kbd>?</kbd>
                  </button>
                )}
                {!ime && (
                  <button
                    aria-pressed={keys}
                    onClick={() => {
                      setKeys(!keys)
                      focus()
                    }}
                  >
                    鍵盤 <kbd>[</kbd>
                  </button>
                )}
              </div>
              {keys && !ime && (
                <div className="root-keyboard" aria-label="倉頡鍵盤">
                  {keyboard.map((row) => (
                    <div key={row}>
                      {Array.from(row, (k) => (
                        <button
                          tabIndex={-1}
                          key={k}
                          className={
                            hint && item?.codes[0][round.buffer.length] === k ? 'suggested' : ''
                          }
                          onClick={() => {
                            letter(k)
                            focus()
                          }}
                          aria-label={mode === 'exam' ? k : k + ' ' + (labels[k] ?? '特殊鍵')}
                        >
                          <small>{k.toUpperCase()}</small>
                          {mode === 'exam' ? '' : (labels[k] ?? '＊')}
                        </button>
                      ))}
                    </div>
                  ))}
                  {item && !immediate(item) && (
                    <button
                      className="space"
                      onClick={() => {
                        submit(round.buffer)
                        focus()
                      }}
                    >
                      空白鍵送出
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
