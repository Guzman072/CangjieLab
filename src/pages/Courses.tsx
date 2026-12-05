import { useEffect, useRef } from 'react'
import { lessons, type Lesson } from '../curriculum'
import { stars } from '../learning'
import { lessonNumber, lessonUrl, numberLabel, stageLessons, stageName, stages, type StageStats } from './catalog'

function SectionHead({ title, href, link }: { title: string; href?: string; link?: string }) {
  return <div className="section-heading"><h2>{title}</h2>{href && <a className="text-link" href={href}>{link} <span aria-hidden="true">→</span></a>}</div>
}

function bestScore(stats: StageStats, id: string) {
  const record = stats[id]
  if (!record) return '尚未練習'
  return stars(record.best) + ' 星 · ' + Math.floor(record.best * 10) / 10 + '%'
}

function StageIndex({ stats }: { stats: StageStats }) {
  return <div className="stage-grid">{stages.map(stage => {
    const list = stageLessons(stage.id)
    const done = list.filter(lesson => stats[lesson.id]).length
    return <a className={'stage-card stage-' + stage.id} href={'#/courses/' + stage.id} key={stage.id}>
      <div className="stage-plate" aria-hidden="true"><span className="plate-index">階段 {numberLabel(stage.id)}</span><span className="copy-grid">{stage.glyph}</span><span className="plate-caption">{stage.caption}</span></div>
      <div className="stage-copy"><h3>{stage.name}</h3><p>{stage.description}</p><div className="stage-count"><span>已練習 {done} / {list.length} 課</span><span aria-hidden="true">↗</span></div></div>
    </a>
  })}</div>
}

export function Home({ stats }: { stats: StageStats }) {
  const next = lessons.find(lesson => !stats[lesson.id]) || lessons[0]
  const completed = lessons.filter(lesson => stats[lesson.id]).length
  const percent = lessons.length ? Math.round(completed * 100 / lessons.length) : 0
  const keys = next ? [...new Map(next.items.map(item => [item.glyph, item])).values()].slice(0, 3) : []
  return <>
    <header className="page-heading"><h1>學習工作臺</h1><p>從字根到文章，接著上次的進度練習。</p></header>
    <div className="dashboard-lead">
      {next && <section className="next-lesson">
        <div className="next-copy"><div className="next-label"><i aria-hidden="true" />{completed ? '接續學習' : '建議起點'}</div>
          <div className="next-meta">{stageName(next.stage)} <span>/</span> 第 {numberLabel(lessonNumber(next))} 課</div>
          <h2>{next.title}</h2><p>{next.objective}</p>
          <a className="button button-light" href={lessonUrl(next)}>進入課程 <span aria-hidden="true">→</span></a>
        </div>
        <div className="specimen" aria-label="本課字形預覽">{keys.map((item, index) =>
          <div key={item.glyph} className={'specimen-key specimen-' + index}><span>{item.glyph}</span><small>{item.codes[0]?.toUpperCase()}</small></div>
        )}</div>
      </section>}
      <section className="progress-panel"><div className="progress-header"><h2>課程進度</h2><a href="#/stats" aria-label="查看學習統計">↗</a></div>
        <div className="progress-number">{percent}<small>%</small></div>
        <progress max={lessons.length || 1} value={completed} aria-label="已練習課程比例" />
        <p>已練習 <strong>{completed}</strong> / {lessons.length} 課</p>
        <div className="progress-foot"><span>目前階段</span><strong>{stageName(next?.stage ?? 1)}</strong></div>
      </section>
    </div>
    <section className="landing-section"><SectionHead title="學習路徑" href="#/courses" link="全部課程" /><StageIndex stats={stats} /></section>
    <section className="landing-section"><SectionHead title="自主練習" /><div className="resource-links">
      <a href="#/articles"><h3>文章練習 <span aria-hidden="true">→</span></h3><p>逐字輸入原創短文，或貼上自己的文章。</p></a>
      <a href="#/dictionary"><h3>字典查碼 <span aria-hidden="true">→</span></h3><p>以漢字或英文字碼查詢第五代倉頡碼。</p></a>
    </div></section>
  </>
}

export function Courses({ selected, stats }: { selected: number; stats: StageStats }) {
  const groups = selected ? stages.filter(stage => stage.id === selected) : stages
  return <>
    <header className="page-heading"><h1>課程總覽</h1><p>依階段學習，或自由選擇想加強的課程。</p></header>
    <nav className="tabs" aria-label="篩選課程階段">
      <a href="#/courses" aria-current={!selected ? 'page' : undefined}>全部階段</a>
      {stages.map(stage => <a key={stage.id} href={'#/courses/' + stage.id} aria-current={selected === stage.id ? 'page' : undefined}>{stage.name}</a>)}
    </nav>
    <div className="course-groups">{groups.map(stage => <section key={stage.id} className="course-group">
      <div className={'group-plate stage-' + stage.id} aria-hidden="true"><span className="copy-grid">{stage.glyph}</span></div>
      <div className="group-body"><small className="meta">階段 {numberLabel(stage.id)}</small><h2>{stage.name}</h2><p>{stage.description}</p>
        <div className="course-list">{stageLessons(stage.id).map((lesson, index) =>
          <a className="course-row" href={lessonUrl(lesson)} key={lesson.id}><span className="row-number">{numberLabel(index + 1)}</span><strong>{lesson.title}</strong><span className="row-tag">{lesson.exam ? '測驗' : '練習'}</span>
            <span className="course-state">{bestScore(stats, lesson.id)}</span><span aria-hidden="true">→</span></a>)}</div>
      </div>
    </section>)}</div>
  </>
}

export function LessonPage({ lesson, stats }: { lesson: Lesson; stats: StageStats }) {
  const primary = useRef<HTMLAnchorElement>(null)
  useEffect(() => { primary.current?.focus({ preventScroll: true }) }, [lesson.id])
  const samples = [...new Map(lesson.items.map(item => [item.id, item])).values()]
  const sampleNotes = new Set(samples.flatMap(item => item.note ? [item.note, item.glyph + '　' + item.note] : []))
  const paragraphs = lesson.exam ? lesson.body : lesson.body.filter(line => !sampleNotes.has(line))
  const next = lessons[lessons.indexOf(lesson) + 1]
  return <>
    <nav className="crumb" aria-label="階層導覽"><a href="#/courses">課程總覽</a><span>/</span><a href={'#/courses/' + lesson.stage}>{stageName(lesson.stage)}</a></nav>
    <header className="page-heading"><span className="meta">第 {numberLabel(lessonNumber(lesson))} 課</span><h1>{lesson.title}</h1><p>{lesson.objective}</p></header>
    <div className="lesson-layout"><div><section className="lesson-section"><h2>學習重點</h2>
      {paragraphs[0] && <p>{paragraphs[0]}</p>}
      {lesson.diagram && !lesson.exam && <figure className="split-diagram"><img src={lesson.diagram.src} alt={lesson.diagram.alt} /><figcaption>拆字與取碼順序</figcaption></figure>}
      {paragraphs.slice(1).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</section>
      {!lesson.exam && <section className="lesson-section"><h2>本課字形</h2><div className="root-samples">{samples.map(item =>
        <div key={item.id}><span className="sample-glyph">{item.glyph}</span>{item.prompt && <small>{item.prompt}</small>}<kbd>{item.codes.map(code => code.toUpperCase()).join(' / ')}</kbd>{item.note && <small>{item.note}</small>}</div>)}</div></section>}
      {next && <a className="text-link" href={lessonUrl(next)}>下一課 · {next.title} →</a>}
    </div><aside className="lesson-actions"><h2>開始本課</h2><dl><div><dt>類型</dt><dd>{lesson.exam ? '階段測驗' : '課程練習'}</dd></div><div><dt>教材項目</dt><dd>{samples.length} 項</dd></div><div><dt>最佳成績</dt><dd>{bestScore(stats, lesson.id)}</dd></div></dl>
      <a ref={primary} className="button" href={lessonUrl(lesson, lesson.exam ? 'exam' : 'practice')}>{lesson.exam ? '開始測驗' : '開始練習'} <span aria-hidden="true">→</span></a>
      <a className="button secondary" href={lessonUrl(lesson, lesson.exam ? 'practice' : 'exam')}>{lesson.exam ? '先行練習' : '進入測驗'}</a></aside></div>
  </>
}
