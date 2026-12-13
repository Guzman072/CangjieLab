import { useEffect, useRef } from 'react'
import { lessons, type Item, type Lesson } from '../curriculum'
import { decompositionFor, decompositionSources, glyphForm } from '../decomposition'
import { GlyphFigure, PartLegend } from '../GlyphFigure'
import { stars } from '../learning'
import {
  frequencyBands,
  lessonNumber,
  lessonUrl,
  numberLabel,
  stageLessons,
  stageName,
  stages,
  type StageStats,
} from './catalog'

const rootNames: Record<string, string> = Object.fromEntries(
  Array.from('abcdefghijklmnopqrstuvwxy', (key, i) => [
    key,
    '日月金木水火土竹戈十大中一弓人心手口尸廿山女田難卜'[i],
  ]),
)

function bestScore(stats: StageStats, id: string) {
  const record = stats[id]
  if (!record) return '尚未練習'
  return stars(record.best) + ' 星 · ' + Math.floor(record.best * 10) / 10 + '%'
}
const practised = (stats: StageStats, list: Lesson[]) => list.filter((l) => stats[l.id]).length

export function Home({ stats }: { stats: StageStats }) {
  const next = lessons.find((lesson) => !stats[lesson.id]) || lessons[0]
  const completed = practised(stats, lessons)
  return (
    <>
      <header className="page-heading">
        <h1>倉頡課程</h1>
        <p>第五代倉頡，依四個階段循序學習；也可自由選課。</p>
      </header>
      {next && (
        <section className="continue-panel" aria-labelledby="continue-title">
          <div className="continue-copy">
            <p className="meta">
              {completed ? '繼續學習' : '從這裡開始'} · {stageName(next.stage)} · 第{' '}
              {numberLabel(lessonNumber(next))} 課
            </p>
            <h2 id="continue-title">{next.title}</h2>
            <p>{next.objective}</p>
          </div>
          <a className="button" href={lessonUrl(next)}>
            進入本課 <span aria-hidden="true">→</span>
          </a>
          <div className="overall-progress">
            <progress max={lessons.length || 1} value={completed} aria-label="已練習課程比例" />
            <span>
              已練習 {completed} / {lessons.length} 課
            </span>
          </div>
        </section>
      )}
      <section className="course-index" aria-labelledby="index-title">
        <h2 id="index-title">課程索引</h2>
        <ol className="stage-index">
          {stages.map((stage) => {
            const list = stageLessons(stage.id)
            return (
              <li key={stage.id}>
                <a className="stage-row" href={'#/courses/' + stage.id}>
                  <strong>{stage.name}</strong>
                  <span className="stage-summary">{stage.description}</span>
                  <span className="stage-done">
                    {practised(stats, list)} / {list.length} 課
                  </span>
                </a>
              </li>
            )
          })}
        </ol>
      </section>
      <nav className="quick-links" aria-label="自主練習">
        <a href="#/articles">文章練習</a>
        <a href="#/articles/custom">自訂文章</a>
        <a href="#/bookmarks">錯題複習</a>
        <a href="#/dictionary">字典查碼</a>
      </nav>
    </>
  )
}

function CourseRow({ lesson, stats }: { lesson: Lesson; stats: StageStats }) {
  return (
    <a className="course-row" href={lessonUrl(lesson)}>
      <span className="row-number">{numberLabel(lessonNumber(lesson))}</span>
      <strong>{lesson.title}</strong>
      <span className="row-tag">{lesson.exam ? '測驗' : '練習'}</span>
      <span className="course-state">{bestScore(stats, lesson.id)}</span>
    </a>
  )
}

function BandList({ list, stats }: { list: Lesson[]; stats: StageStats }) {
  const bands = frequencyBands(list)
  const next = list.find((lesson) => !stats[lesson.id])
  const open = bands.find((b) => next && b.lessons.includes(next))?.band ?? bands[0]?.band
  return (
    <div className="band-list">
      {bands.map((band) => (
        <details key={band.band} className="band" open={band.band === open}>
          <summary>
            <strong>{band.title}</strong>
            <span>{band.range}</span>
            <span className="course-state">
              已練習 {practised(stats, band.lessons)} / {band.lessons.length} 課
            </span>
          </summary>
          <div className="course-list">
            {band.lessons.map((lesson) => (
              <CourseRow key={lesson.id} lesson={lesson} stats={stats} />
            ))}
          </div>
        </details>
      ))}
    </div>
  )
}

export function Courses({ selected, stats }: { selected: number; stats: StageStats }) {
  const groups = selected ? stages.filter((stage) => stage.id === selected) : stages
  return (
    <>
      <header className="page-heading">
        <h1>課程總覽</h1>
        <p>依階段學習，或自由選擇想加強的課程。</p>
      </header>
      <nav className="tabs" aria-label="篩選課程階段">
        <a href="#/courses" aria-current={!selected ? 'page' : undefined}>
          全部階段
        </a>
        {stages.map((stage) => (
          <a
            key={stage.id}
            href={'#/courses/' + stage.id}
            aria-current={selected === stage.id ? 'page' : undefined}
          >
            {stage.name}
          </a>
        ))}
      </nav>
      <div className="course-groups">
        {groups.map((stage) => {
          const list = stageLessons(stage.id)
          return (
            <section key={stage.id} className="course-group" aria-labelledby={'stage-' + stage.id}>
              <header className="group-head">
                <small className="meta">階段 {numberLabel(stage.id)}</small>
                <h2 id={'stage-' + stage.id}>{stage.name}</h2>
                <p>{stage.description}</p>
                <span className="course-state">
                  已練習 {practised(stats, list)} / {list.length} 課
                </span>
              </header>
              {stage.id === 4 ? (
                <BandList list={list} stats={stats} />
              ) : (
                <div className="course-list">
                  {list.map((lesson) => (
                    <CourseRow key={lesson.id} lesson={lesson} stats={stats} />
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

// Keys that a lesson introduces. Stage one counts only keys that no earlier lesson used.
function lessonKeys(lesson: Lesson, samples: Item[]) {
  if (lesson.exam) return []
  const single = (item: Item) => item.codes.every((code) => code.length === 1)
  const shape = /^shape-([a-y])$/.exec(lesson.id)
  if (shape) return [shape[1]]
  const keys = [...new Set(samples.filter(single).map((item) => item.codes[0]))]
  if (lesson.stage !== 1) return keys.sort()
  const earlier = new Set(
    lessons
      .slice(0, lessons.indexOf(lesson))
      .flatMap((l) => l.items.filter(single).map((item) => item.codes[0])),
  )
  return keys.filter((key) => !earlier.has(key))
}

function Example({ item }: { item: Item }) {
  const entry = decompositionFor(item.glyph, item.codes)
  return (
    <li className={entry ? 'has-figure' : undefined}>
      {entry ? (
        <>
          <GlyphFigure entry={entry} size="small" />
          <PartLegend entry={entry} />
        </>
      ) : (
        <span className="sample-glyph">{item.glyph}</span>
      )}
      <kbd>{item.codes.map((code) => code.toUpperCase()).join(' / ')}</kbd>
    </li>
  )
}

export function LessonPage({ lesson, stats }: { lesson: Lesson; stats: StageStats }) {
  const primary = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    primary.current?.focus({ preventScroll: true })
  }, [lesson.id])
  const samples = [...new Map(lesson.items.map((item) => [item.id, item])).values()]
  const sampleNotes = new Set(
    samples.flatMap((item) => (item.note ? [item.note, item.glyph + '　' + item.note] : [])),
  )
  const paragraphs = lesson.exam
    ? lesson.body
    : lesson.body.filter((line) => !sampleNotes.has(line))
  const next = lessons[lessons.indexOf(lesson) + 1]
  const keys = lessonKeys(lesson, samples)
  const examples = lesson.exam ? [] : samples.slice(0, 6)
  const coloured = examples.some((item) => decompositionFor(item.glyph, item.codes))
  return (
    <>
      <nav className="crumb" aria-label="階層導覽">
        <a href="#/courses">課程總覽</a>
        <span>/</span>
        <a href={'#/courses/' + lesson.stage}>{stageName(lesson.stage)}</a>
      </nav>
      <header className="page-heading">
        <span className="meta">
          {stageName(lesson.stage)} · 第 {numberLabel(lessonNumber(lesson))} 課
        </span>
        <h1>{lesson.title}</h1>
        <p>{lesson.objective}</p>
      </header>
      <section className="lesson-start" aria-label="本課入口">
        {keys.length > 0 && (
          <div className="new-keys">
            <h2>{lesson.stage === 1 ? '本課新鍵' : '本課鍵位'}</h2>
            <ul>
              {keys.map((key) => (
                <li key={key}>
                  <kbd>{key.toUpperCase()}</kbd>
                  <span>{rootNames[key]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {examples.length > 0 && (
          <div className="lesson-examples">
            <h2>例字</h2>
            <ul>
              {examples.map((item) => (
                <Example key={item.id} item={item} />
              ))}
            </ul>
          </div>
        )}
        <div className="lesson-go">
          <a
            ref={primary}
            className="button"
            href={lessonUrl(lesson, lesson.exam ? 'exam' : 'practice')}
          >
            {lesson.exam ? '開始測驗' : '開始練習'} <span aria-hidden="true">→</span>
          </a>
          <a
            className="button secondary"
            href={lessonUrl(lesson, lesson.exam ? 'practice' : 'exam')}
          >
            {lesson.exam ? '先行練習' : '進入測驗'}
          </a>
          <dl>
            <div>
              <dt>類型</dt>
              <dd>{lesson.exam ? '階段測驗' : '課程練習'}</dd>
            </div>
            <div>
              <dt>教材項目</dt>
              <dd>{samples.length} 項</dd>
            </div>
            <div>
              <dt>最佳成績</dt>
              <dd>{bestScore(stats, lesson.id)}</dd>
            </div>
          </dl>
        </div>
        {coloured && (
          <p className="figure-source">
            彩色拆字：{glyphForm.name}，同色表示同一個取碼部位，灰色為省略部分。規則出處：
            <a href={decompositionSources['cj5-rules'].url} target="_blank" rel="noreferrer">
              倉頡之友〈倉頡取碼規則及方法〉
            </a>
            ，答案以五代碼表核對。
          </p>
        )}
      </section>
      <section className="lesson-section">
        <h2>學習重點</h2>
        {paragraphs[0] && <p>{paragraphs[0]}</p>}
        {lesson.diagram && !lesson.exam && (
          <figure className="split-diagram">
            <img src={lesson.diagram.src} alt={lesson.diagram.alt} />
            <figcaption>拆字與取碼順序</figcaption>
          </figure>
        )}
        {paragraphs.slice(1).map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </section>
      {!lesson.exam && (
        <section className="lesson-section">
          <h2>本課字形與說明（{samples.length}）</h2>
          <div className="root-samples">
            {samples.map((item) => (
              <div key={item.id}>
                <span className="sample-glyph">{item.glyph}</span>
                {item.prompt && <small>{item.prompt}</small>}
                <kbd>{item.codes.map((code) => code.toUpperCase()).join(' / ')}</kbd>
                {item.note && <small>{item.note}</small>}
              </div>
            ))}
          </div>
        </section>
      )}
      {next && (
        <a className="text-link" href={lessonUrl(next)}>
          下一課 · {next.title} →
        </a>
      )}
    </>
  )
}
