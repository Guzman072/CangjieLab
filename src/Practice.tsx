import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Item, Lesson } from './curriculum'
import { dictionary, lessons } from './curriculum'
import {
  accuracy,
  mastery,
  hintLevel,
  hintLevels,
  independent,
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
import { decompositionFor, hintState } from './decomposition'
import { GlyphFigure, partNumber } from './GlyphFigure'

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
const keyName = (k: string) => k.toUpperCase() + '「' + (labels[k] ?? '五代不用的鍵') + '」'
// Index of the first typed letter that no accepted code continues with, or -1.
export function wrongAt(codes: string[], buffer: string) {
  for (let i = 1; i <= buffer.length; i++)
    if (!codes.some((code) => code.startsWith(buffer.slice(0, i)))) return i - 1
  return -1
}
// Practice explains a wrong key in words at once; exams pass coach=false and stay silent.
function keyCoach(item: Item, buffer: string, teach: string, hint: boolean) {
  const bad = wrongAt(item.codes, buffer)
  if (bad < 0) return null
  const good = buffer.slice(0, bad)
  const code = [teach, ...item.codes].find((c) => c.startsWith(good))
  const want = code?.[bad]
  return (
    '第 ' +
    (bad + 1) +
    ' 碼按了 ' +
    keyName(buffer[bad]) +
    '，這一碼不是它。' +
    (hint && want ? '要找的是 ' + keyName(want) + '。' : '') +
    '按 Backspace 修正。'
  )
}
const formatTime = (ms: number) =>
  Math.floor(ms / 60000) + ' 分 ' + (Math.floor(ms / 1000) % 60) + ' 秒'
function AnswerHistory({
  answers,
  reveal,
  title = '已答題目',
}: {
  answers: Answer[]
  reveal: boolean
  title?: string
}) {
  const mistakes = answers.filter((a) => !a.correct)
  const [errorsOnly, setErrorsOnly] = useState(reveal && mistakes.length > 0)
  const [limit, setLimit] = useState(30)
  const list = errorsOnly ? mistakes : answers
  if (!answers.length) return null
  return (
    <section className="answer-history">
      <h3>{title}</h3>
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
// The code cells sit under the character row. With a reviewed decomposition each cell shares
// its part colour with the glyph; otherwise the cells only echo the typed letters and the
// original text hint is shown. Exams pass hint=false, so neither the parts nor codes appear.
// level follows the hint ladder: 1 shows the code length, 2 the parts, 3 the next key and
// 4 the whole code. Exams always pass level 0.
function CodePanel({
  item,
  buffer,
  level,
  coach,
}: {
  item: Item
  buffer: string
  level: number
  coach: boolean
}) {
  const hint = level >= 3
  const entry = level >= 2 ? decompositionFor(item.glyph, item.codes) : undefined
  const state = entry && hintState(entry, buffer, item.codes)
  const typed = buffer.toUpperCase()
  const bad = coach ? wrongAt(item.codes, buffer) : -1
  const teach =
    [decompositionFor(item.glyph, item.codes)?.code ?? '', ...item.codes].find(
      (c) => c && c.startsWith(buffer),
    ) ?? ''
  const told = coach
    ? keyCoach(item, buffer, decompositionFor(item.glyph, item.codes)?.code ?? item.codes[0], hint)
    : null
  let status = bad >= 0 ? '第 ' + (bad + 1) + ' 碼不符' : '目前第 ' + (buffer.length + 1) + ' 碼'
  if (state?.kind === 'complete') status = '已完成 ' + entry!.parts.length + ' 碼，按空白鍵送出'
  let note: React.ReactNode = null
  if (state?.kind === 'variant')
    note = '這是另一組可接受碼的開頭；彩色提示只標示教學碼 ' + entry!.code.toUpperCase() + '。'
  else if (state?.kind === 'mismatch')
    note = told ?? '「' + typed + '」與本題拆法不符，按 Backspace 修正。'
  else if (!entry && level >= 4)
    note = (
      <>
        提示 <b>{item.codes[0].toUpperCase()}</b>
        {told && '　' + told}
      </>
    )
  else if (told) note = told
  const hintState_ = state?.kind ?? (told ? 'mismatch' : note ? 'text' : 'none')
  const phase = (i: number) => {
    if (state?.kind === 'mismatch' && i === bad) return 'wrong'
    if (!state || state.kind === 'variant' || state.kind === 'mismatch') return 'waiting'
    if (state.kind === 'complete' || i < state.index) return 'done'
    return i === state.index ? 'active' : 'waiting'
  }
  return (
    <div className={'code-panel' + (entry ? ' has-figure' : '')}>
      {entry && <GlyphFigure entry={entry} state={state} />}
      <div className="answer-bar">
        <output className="sr-only">{'輸入碼 ' + (typed || '尚未輸入') + '，' + status}</output>
        {entry ? (
          <ol className="code-cells" aria-label={'取碼格：' + entry.structure}>
            {entry.parts.map((part, i) => (
              <li key={i} className={'code-cell part-' + (i + 1)} data-phase={phase(i)}>
                <i>{partNumber(i)}</i> {part.label}{' '}
                <b>
                  {level >= 4 || phase(i) === 'done' || (level >= 3 && phase(i) === 'active')
                    ? part.key.toUpperCase()
                    : '？'}
                </b>
              </li>
            ))}
          </ol>
        ) : (
          <ol className="code-cells plain" aria-hidden="true">
            {Array.from(typed, (ch, i) => (
              <li key={i} className="code-cell" data-phase={i === bad ? 'wrong' : 'done'}>
                <b>{labels[ch.toLowerCase()] ?? '＊'}</b>
              </li>
            ))}
            {bad < 0 && level >= 1
              ? Array.from(teach.slice(buffer.length), (ch, i) => (
                  <li key={'w' + i} className="code-cell" data-phase={i ? 'waiting' : 'active'}>
                    <b>{(i === 0 && level >= 3) || level >= 4 ? ch.toUpperCase() : '＿'}</b>
                  </li>
                ))
              : bad < 0 && (
                  <li className="code-cell" data-phase="active">
                    <b>＿</b>
                  </li>
                )}
          </ol>
        )}
        <p className="code-hint" data-state={hintState_}>
          {note ?? (entry ? entry.structure + '，同色對應字形與取碼格' : '')}
        </p>
      </div>
    </div>
  )
}

export default function Practice({ lesson, mode, onExit, onNext }: Props) {
  const draftKey = mode + '|' + lesson.id
  const [round, setRound] = useState<Round | null>(null)
  const [phase, setPhase] = useState<'ready' | 'active' | 'paused' | 'result'>('ready')
  const [events, setEvents] = useState<StudyEvent[]>([])
  const [error, setError] = useState('')
  // A rung the learner picks with ? applies to the current question only.
  const [picked, setPicked] = useState<{ index: number; level: number } | null>(null)
  const asked = useRef({ index: -1, max: 0, raised: false })
  const [keysOverride, setKeys] = useState<boolean | null>(null)
  const [saved, setSaved] = useState(false)
  const [generation, setGeneration] = useState(0)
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
  }, [lesson, mode, draftKey, generation])
  // A finished round is already stored, so "practise again" only needs a fresh queue that
  // includes the mistakes just made.
  function restart() {
    if (!saved) return
    setSaved(false)
    setRound(null)
    latest.current = null
    setGeneration((g) => g + 1)
  }
  const index = round?.answers.length ?? 0
  const item = round?.queue[index]
  const counts = useMemo(() => mastery(events), [events])
  const auto = item ? hintLevel(lesson.stage, item, counts) : 0
  const suggested = auto > 0
  const level =
    mode === 'exam'
      ? 0
      : picked?.index === index
        ? picked.level
        : prefs.hints === 'auto'
          ? auto
          : prefs.hints === 'on'
            ? 4
            : 0
  useEffect(() => {
    const seen = asked.current
    if (seen.index !== index) asked.current = { index, max: level, raised: false }
    else seen.max = Math.max(seen.max, level)
  }, [index, level])
  function climb() {
    const next = (level + 1) % 5
    setPicked({ index, level: next })
    if (next > level) {
      if (asked.current.index !== index) asked.current = { index, max: next, raised: true }
      asked.current.raised = true
      asked.current.max = Math.max(asked.current.max, next)
    }
  }
  const keys =
    keysOverride ??
    (prefs.keyboard === 'auto'
      ? mode !== 'exam' && (lesson.stage <= 2 || suggested)
      : prefs.keyboard === 'on')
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
    const seen = asked.current.index === r.answers.length ? asked.current : null
    const extra =
      mode === 'exam' ? {} : { hint: Math.max(seen?.max ?? 0, level), raised: !!seen?.raised }
    commit(r, [{ item: target, input, correct: target.codes.includes(input), ...extra }])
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
    if (r.buffer.length < 12) {
      const next = { ...tick(r), buffer: r.buffer + k }
      update(next)
      save(next)
    }
  }
  function backspace() {
    const r = latest.current
    if (phase !== 'active' || !r) return
    const next = { ...tick(r), buffer: r.buffer.slice(0, -1) }
    update(next)
    save(next)
  }
  const compose = useRef(false)
  // The system IME or Caps Lock can swallow or change letters; say so instead of looking broken.
  const [inputWarn, setInputWarn] = useState<'' | 'ime' | 'caps'>('')
  function keydown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!ime && phase === 'active') {
      const next =
        e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229 || compose.current
          ? 'ime'
          : e.getModifierState?.('CapsLock') && /^[a-z]$/i.test(e.key)
            ? 'caps'
            : /^[a-z]$/i.test(e.key)
              ? ''
              : inputWarn
      if (next !== inputWarn) setInputWarn(next)
    }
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
        climb()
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
  const percent = accuracy(round?.answers ?? [])
  const starCount = stars(percent)
  const mistakes = round?.answers.filter((a) => !a.correct).length ?? 0
  // The suggested key follows the reviewed teaching code and stops at a wrong prefix.
  const buffer = round?.buffer ?? ''
  const teach = item ? (decompositionFor(item.glyph, item.codes)?.code ?? item.codes[0]) : ''
  const nextKey = level >= 3 && teach.startsWith(buffer) ? teach[buffer.length] : undefined
  const badAt = item && mode !== 'exam' ? wrongAt(item.codes, buffer) : -1
  const missKey = badAt >= 0 ? buffer[badAt] : undefined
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
        if (!ime && phase === 'active') setInputWarn('ime')
      }}
      onCompositionEnd={() => {
        compose.current = false
      }}
    >
      <header className="practice-heading">
        <div>
          <h1>{lesson.title}</h1>
        </div>
        {phase === 'active' ? (
          <button onClick={pause}>
            暫停 <kbd>Esc</kbd>
          </button>
        ) : (
          <button onClick={onExit}>{mode === 'article' ? '返回文章' : '返回教材'}</button>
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
          <dl className="result-numbers">
            <div>
              <dt>正確率</dt>
              <dd>
                <strong>{Math.round(percent * 10) / 10}%</strong>
              </dd>
            </div>
            <div>
              <dt>星級</dt>
              <dd className="result-stars" aria-label={starCount + ' 星'}>
                {'★'.repeat(starCount)}
                {'☆'.repeat(3 - starCount)}
              </dd>
            </div>
            <div>
              <dt>答對</dt>
              <dd>
                {count - mistakes} / {count} 題
              </dd>
            </div>
            {mode !== 'exam' && !ime && (
              <div>
                <dt>獨立答對</dt>
                <dd title="沒有自己按 ? 加提示，且提示不超過「部件」">
                  {round.answers.filter(independent).length} / {count} 題
                </dd>
              </div>
            )}
            <div>
              <dt>作答速度</dt>
              <dd title="以作答數除以實際作答時間計算">
                {Math.round((count * 60000) / Math.max(1000, round.elapsedMs))}{' '}
                {mode === 'article' ? '字' : '題'}／分
              </dd>
            </div>
            <div>
              <dt>用時</dt>
              <dd>{formatTime(round.elapsedMs)}</dd>
            </div>
          </dl>
          <div className="result-body">
            {mistakes ? (
              <AnswerHistory answers={round.answers} reveal title={'錯題（' + mistakes + '）'} />
            ) : (
              <section className="answer-history">
                <h3>錯題（0）</h3>
                <p>本次全部答對。</p>
              </section>
            )}
            <section className="result-next">
              <h3>下一步</h3>
              <p aria-live="polite">
                {saved ? '已儲存本次紀錄。' : error ? '等待重新儲存。' : '正在儲存…'}
              </p>
              {mistakes > 0 && <p>錯題已自動收藏，之後的課程會穿插複習。</p>}
              <button className="practice-primary" disabled={!saved} onClick={onNext}>
                繼續 <kbd>Enter</kbd>
              </button>
              <button disabled={!saved} onClick={restart}>
                再練一次
              </button>
              <button onClick={onExit}>{mode === 'article' ? '返回文章' : '返回教材'}</button>
              {error && <button onClick={() => void finish(round)}>重新儲存</button>}
            </section>
          </div>
        </section>
      )}
      {round && phase !== 'result' && (
        <>
          <div className="progress-line">
            <span>
              {index} / {count} 題
            </span>
            <progress aria-label="本次完成題數" max={count || 1} value={index} />
            {index > 0 && <span>正確率 {Math.round(accuracy(round.answers))}%</span>}
          </div>
          {phase !== 'active' ? (
            <section className="practice-intro">
              <h2>{phase === 'paused' ? '練習已暫停' : '準備開始'}</h2>
              <p>{lesson.objective}</p>
              <p>
                {ime
                  ? '以系統的中文輸入法逐字送出，標點、數字與空白會略過。'
                  : '每題輸入字碼後，按空白鍵送出。'}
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
                        if ((e.nativeEvent as InputEvent).isComposing || imeComposing.current)
                          return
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
                  <span>以系統倉頡輸入法逐字送出，標點略過</span>
                </div>
              ) : (
                item && (
                  <section className="code-area" aria-label="本題取碼">
                    <p className="code-kind">
                      本題
                      {item.id.startsWith('part:')
                        ? '只取' + item.id.split(':').at(-1)
                        : item.id.startsWith('aux:')
                          ? '部件所屬鍵'
                          : item.id.startsWith('root:')
                            ? '字根鍵位'
                            : '整字取碼'}
                      {!keys && '，按空白鍵送出，Backspace 修正'}
                    </p>
                    <CodePanel
                      item={item}
                      buffer={round.buffer}
                      level={level}
                      coach={mode !== 'exam'}
                    />
                  </section>
                )
              )}
              <div className="practice-feedback" role="status">
                <span className="feedback-label">上一題</span>
                {last ? (
                  <span className={last.correct ? 'feedback-right' : 'feedback-wrong'}>
                    {last.item.glyph}　{last.correct ? '✓ 答對' : '× 答錯'}
                    {!last.correct && last.typed ? '（輸入「' + last.typed + '」）' : ''}
                    {!last.correct && !last.typed && mode !== 'exam'
                      ? '（輸入 ' + last.input.toUpperCase() + '）'
                      : ''}
                    {!last.correct && mode !== 'exam' && (
                      <>
                        　正確碼 <b>{last.item.codes.join(' / ').toUpperCase()}</b>
                      </>
                    )}
                  </span>
                ) : (
                  <span className="feedback-none">尚未作答</span>
                )}
                {inputWarn && !ime && (
                  <span className="feedback-wrong input-warning">
                    {inputWarn === 'ime'
                      ? '系統中文輸入法正在組字，這次按鍵不算。請切到英數模式（微軟倉頡按一下 Shift）。'
                      : '大寫鎖定開著；這裡照常判定，到別處打字前記得關掉。'}
                  </span>
                )}
                {ime && latin && (
                  <span className="feedback-wrong">偵測到英文字母，請切換為中文輸入法。</span>
                )}
                {ime && level >= 3 && item && (
                  <span className="code-hint">
                    本題提示 <b>{item.codes[0].toUpperCase()}</b>
                  </span>
                )}
              </div>
              <div className="practice-tools">
                {mode !== 'exam' && (
                  <button
                    aria-pressed={level > 0}
                    aria-describedby="hint-level"
                    onClick={() => {
                      climb()
                      if (ime) imeField.current?.focus({ preventScroll: true })
                      else focus()
                    }}
                  >
                    提示 <kbd>?</kbd>
                  </button>
                )}
                {mode !== 'exam' && !ime && (
                  <span id="hint-level" className="hint-level" aria-live="polite">
                    {hintLevels.map((name, i) => (
                      <i key={name} data-on={i <= level ? 'true' : undefined}>
                        {name}
                      </i>
                    ))}
                  </span>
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
                          className={nextKey === k ? 'suggested' : missKey === k ? 'missed' : ''}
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
                      {row === 'zxcvbnm' && (
                        <button
                          tabIndex={-1}
                          className="backspace"
                          aria-label="退格"
                          onClick={() => {
                            backspace()
                            focus()
                          }}
                        >
                          <svg viewBox="0 0 28 20" aria-hidden="true">
                            <path d="M9 2h17v16H9L2 10zM13 6.5l7 7M20 6.5l-7 7" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  {item && (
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
