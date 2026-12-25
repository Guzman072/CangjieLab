import { useEffect, useRef } from 'react'
import { dictionary, lessons, type Item, type Lesson } from '../curriculum'
import { decompositionFor, decompositionSources } from '../decomposition'
import { GlyphFigure, PartTip, rootNames } from '../GlyphFigure'
import { stars } from '../learning'
import { articles } from './Articles'
import {
  lessonNumber,
  lessonRange,
  lessonUrl,
  sectionsOf,
  stageLessons,
  stageName,
  stages,
  type StageStats,
} from './catalog'

// Codes beginning with X are compatibility forms; show them only when nothing else exists.
const shown = (codes: string[]) => {
  const plain = codes.filter((code) => !code.startsWith('x'))
  return (plain.length ? plain : codes).map((code) => code.toUpperCase()).join(' / ')
}

function bestScore(stats: StageStats, id: string) {
  const record = stats[id]
  if (!record) return '尚未練習'
  return stars(record.best) + ' 星（' + Math.floor(record.best * 10) / 10 + '%）'
}
const practised = (stats: StageStats, list: Lesson[]) => list.filter((l) => stats[l.id]).length

// The home page opens at the learner's next lesson, beside the table of contents.
export function Home({ stats }: { stats: StageStats }) {
  const next = lessons.find((lesson) => !stats[lesson.id]) || lessons[0]
  const started = practised(stats, lessons) > 0
  const samples = next.exam
    ? []
    : [...new Map(next.items.map((item) => [item.glyph, item])).values()].slice(0, 8)
  return (
    <div className="home">
      <section className="today" aria-labelledby="today-title">
        <h1 id="today-title">
          第 {lessonNumber(next)} 課　{next.title}
        </h1>
        {samples.length > 0 ? (
          <ul className="char-sheet" aria-label="本課的字">
            {samples.map((item) => (
              <li key={item.id}>
                <span className="copy-grid">{item.glyph}</span>
                <kbd>{shown(item.codes.slice(0, 1))}</kbd>
              </li>
            ))}
          </ul>
        ) : (
          <p>{next.objective}</p>
        )}
        <a className="button primary" href={lessonUrl(next)}>
          {started ? '接著上' : '上'}第 {lessonNumber(next)} 課
        </a>
      </section>
      <section className="toc" aria-labelledby="toc-title">
        <h2 id="toc-title">目次</h2>
        <ol>
          {stages.map((stage) => {
            const list = stageLessons(stage.id)
            const done = practised(stats, list)
            return (
              <li key={stage.id} className="stage-row">
                <div className="toc-line">
                  <a href={'#/courses/' + stage.id}>
                    <span className="toc-unit">{stage.unit}</span>
                    {stage.name}
                  </a>
                  <i aria-hidden="true" />
                  <span>{lessonRange(list)}</span>
                </div>
                <p>
                  {stage.description}
                  {done > 0 && <span className="toc-done">已練 {done} 課。</span>}
                </p>
              </li>
            )
          })}
        </ol>
        <h3>附錄</h3>
        <ul>
          {[
            ['articles', '短文練習', articles.length + ' 篇'],
            ['articles/custom', '自訂文章', '貼上自己的文字'],
            ['bookmarks', '錯題複習', '答錯的字會留在這裡'],
            [
              'dictionary',
              '查字碼',
              Object.keys(dictionary).length.toLocaleString('zh-TW') + ' 字',
            ],
          ].map(([route, name, note]) => (
            <li key={route} className="toc-line">
              <a href={'#/' + route}>{name}</a>
              <i aria-hidden="true" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function LessonLine({ lesson, stats }: { lesson: Lesson; stats: StageStats }) {
  const record = stats[lesson.id]
  return (
    <li>
      <a className="lesson-line" href={lessonUrl(lesson)}>
        <span className="lesson-number">{lessonNumber(lesson)}</span>
        <span className="lesson-name">{lesson.title}</span>
        {record && (
          <span className="lesson-stars" role="img" aria-label={bestScore(stats, lesson.id)}>
            {'★'.repeat(stars(record.best)) + '☆'.repeat(3 - stars(record.best))}
          </span>
        )}
      </a>
    </li>
  )
}

function SectionList({ list, stats }: { list: Lesson[]; stats: StageStats }) {
  const sections = sectionsOf(list)
  const next = list.find((lesson) => !stats[lesson.id])
  const open = sections.find((s) => next && s.lessons.includes(next))?.title ?? sections[0]?.title
  return (
    <div className="section-list">
      {sections.map((group) => {
        const done = practised(stats, group.lessons)
        return (
          <details key={group.title} className="lesson-section-group" open={group.title === open}>
            <summary>
              <span className="section-name">{group.title}</span>
              <span className="course-state">
                {done > 0 && '已練 ' + done + ' 課，'}
                {lessonRange(group.lessons)}
              </span>
            </summary>
            <ol className="lesson-lines">
              {group.lessons.map((lesson) => (
                <LessonLine key={lesson.id} lesson={lesson} stats={stats} />
              ))}
            </ol>
          </details>
        )
      })}
    </div>
  )
}

export function Courses({ selected, stats }: { selected: number; stats: StageStats }) {
  const groups = selected ? stages.filter((stage) => stage.id === selected) : stages
  return (
    <>
      <header className="page-heading">
        <h1>課程目錄</h1>
      </header>
      <nav className="tabs" aria-label="選擇單元">
        <a href="#/courses" aria-current={!selected ? 'page' : undefined}>
          全部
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
        {groups.map((stage) => (
          <section key={stage.id} className="course-group" aria-labelledby={'stage-' + stage.id}>
            <header className="group-head">
              <h2 id={'stage-' + stage.id}>
                {stage.unit}　{stage.name}
              </h2>
              <p>{stage.description}</p>
            </header>
            <SectionList list={stageLessons(stage.id)} stats={stats} />
          </section>
        ))}
      </div>
    </>
  )
}

// Keys that a lesson introduces. Stage one counts only keys that no earlier lesson used.
function lessonKeys(lesson: Lesson, samples: Item[]) {
  if (lesson.exam) return []
  const single = (item: Item) => item.codes.every((code) => code.length === 1)
  const shape = /^aux-([a-y])-\d+$/.exec(lesson.id)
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

const keyboardRows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
// Keys taught up to and including this lesson. Stage one adds keys lesson by lesson; later
// stages assume all 25 keys.
function learnedKeys(lesson: Lesson) {
  if (lesson.stage > 1) return new Set('abcdefghijklmnopqrstuvwxy')
  return new Set(
    lessons
      .slice(0, lessons.indexOf(lesson) + 1)
      .filter((l) => l.stage === 1)
      .flatMap((l) => l.items.filter((i) => i.id.startsWith('root:')).map((i) => i.codes[0])),
  )
}

function KeyboardMap({ lesson, focus }: { lesson: Lesson; focus: string[] }) {
  const learned = learnedKeys(lesson)
  return (
    <div className="keyboard-map">
      <h2>鍵位</h2>
      <div
        className="keymap"
        role="img"
        aria-label={'學過的字根鍵：' + [...learned].map((k) => rootNames[k]).join('')}
      >
        {keyboardRows.map((row) => (
          <div key={row} className="keymap-row">
            {[...row].map((key) => {
              const state = focus.includes(key)
                ? 'new'
                : learned.has(key)
                  ? 'learned'
                  : key === 'z'
                    ? 'off'
                    : 'todo'
              return (
                <span key={key} className={'keycap ' + state}>
                  <b>{key.toUpperCase()}</b>
                  <span>{key === 'z' ? '重' : rootNames[key]}</span>
                </span>
              )
            })}
          </div>
        ))}
      </div>
      {focus.length > 0 && (
        <p className="keymap-legend">
          <span className="keycap new" aria-hidden="true" /> 這課的鍵
          <span className="keycap learned" aria-hidden="true" /> 學過
          <span className="keycap todo" aria-hidden="true" /> 還沒學
        </p>
      )}
    </div>
  )
}

function Example({ item }: { item: Item }) {
  const entry = decompositionFor(item.glyph, item.codes)
  if (entry)
    return (
      <li className="has-figure" tabIndex={0}>
        <GlyphFigure entry={entry} size="small" />
        <PartTip entry={entry} />
      </li>
    )
  return (
    <li>
      <span className="sample-glyph">{item.glyph}</span>
      <kbd>{shown(item.codes)}</kbd>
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
  const examples = lesson.exam ? [] : samples.slice(0, 8)
  const coloured = examples.some((item) => decompositionFor(item.glyph, item.codes))
  return (
    <>
      <nav className="crumb" aria-label="階層導覽">
        <a href="#/courses">課程目錄</a>
        <span aria-hidden="true">&gt;</span>
        <a href={'#/courses/' + lesson.stage}>{stageName(lesson.stage)}</a>
        <span aria-hidden="true">&gt;</span>
        <span>第 {lessonNumber(lesson)} 課</span>
      </nav>
      <header className="page-heading">
        <h1>{lesson.title}</h1>
        <p>{lesson.objective}</p>
      </header>
      <section className="lesson-start" aria-label="本課入口">
        <KeyboardMap lesson={lesson} focus={lesson.stage <= 2 ? keys : []} />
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
            className="button primary"
            href={lessonUrl(lesson, lesson.exam ? 'exam' : 'practice')}
          >
            {lesson.exam ? '開始測驗' : '開始練習'}
          </a>
          <a
            className="button secondary"
            href={lessonUrl(lesson, lesson.exam ? 'practice' : 'exam')}
          >
            {lesson.exam ? '先練習' : '直接測驗'}
          </a>
          <p>
            共 {samples.length} 個字。
            {stats[lesson.id] && '最佳成績 ' + bestScore(stats, lesson.id) + '。'}
          </p>
        </div>
        {coloured && (
          <p className="figure-source">
            同一個顏色是同一碼，灰色的筆畫不用打。滑鼠移到字上看字根和字母。拆法依據
            <a href={decompositionSources['cj5-rules'].url} target="_blank" rel="noreferrer">
              倉頡之友〈倉頡取碼規則及方法〉
            </a>
            ，字碼與五代碼表核對過。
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
          <h2>逐字說明</h2>
          <div className="root-samples">
            {samples.map((item) => (
              <div key={item.id}>
                <span className="sample-glyph">{item.glyph}</span>
                <p>
                  <kbd>{shown(item.codes)}</kbd>
                  {item.prompt && <small>{item.prompt}</small>}
                  {item.note && <small>{item.note}</small>}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
      {next && <a href={lessonUrl(next)}>下一課：{next.title}</a>}
    </>
  )
}
