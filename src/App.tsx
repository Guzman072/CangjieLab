import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { lessons, type Lesson } from './curriculum'
import { validItem } from './learning'
import Practice from './Practice'
import Records from './Records'
import { getLessonStats, readEvents, type StudyEvent } from './store'
import { startOwnerSync } from './owner/sync'
import Articles, { findPublicArticle } from './pages/Articles'
import Dictionary from './pages/Dictionary'
import { Courses, Home, LessonPage } from './pages/Courses'
import { labels, lessonUrl } from './pages/catalog'

const Owner = lazy(() => import('./owner/Owner'))
const publicLinks = ['home', 'courses', 'articles', 'dictionary', 'bookmarks', 'stats'] as const
const href = (name: string) => '#/' + (name === 'home' ? '' : name)
const currentRoute = () => location.hash.replace(/^#\/?/, '').split('?')[0]
function decode(value = '') {
  try {
    return decodeURIComponent(value)
  } catch {
    return ''
  }
}
const adhocKey = 'cangjielab-tab-exercise'
function recoverExercise(): Lesson | undefined {
  try {
    const raw = sessionStorage.getItem(adhocKey)
    if (!raw) return
    const value = JSON.parse(raw)
    if (
      value &&
      typeof value.id === 'string' &&
      typeof value.title === 'string' &&
      typeof value.stage === 'number' &&
      typeof value.objective === 'string' &&
      Array.isArray(value.items) &&
      value.items.length <= 20000 &&
      value.items.every(validItem) &&
      Array.isArray(value.body) &&
      value.body.every((line: unknown) => typeof line === 'string')
    )
      return value
  } catch {
    /* A disabled tab store still allows an in-memory practice session. */
  }
}

function Brand() {
  return (
    <a className="brand" href="#/" aria-label="倉 CangjieLab 學習首頁">
      <span className="brand-mark" aria-hidden="true">
        倉
      </span>
      <span>
        Cangjie<span className="brand-lab">Lab</span>
      </span>
    </a>
  )
}

export default function App() {
  const [route, setRoute] = useState(currentRoute)
  const [events, setEvents] = useState<StudyEvent[]>([])
  const [storageIssue, setStorageIssue] = useState(false)
  const [menu, setMenu] = useState(false)
  const main = useRef<HTMLElement>(null)
  const [exercise, setExercise] = useState(recoverExercise)
  const [canResume, setCanResume] = useState(!!exercise)
  const [page = '', encoded = ''] = route.split('/')
  const id = decode(encoded)
  const running = page === 'practice' || page === 'exam' || page === 'article' || page === 'review'
  const lesson = useMemo(
    () =>
      lessons.find((value) => value.id === id) ??
      (running && exercise?.id === id
        ? exercise
        : page === 'article'
          ? findPublicArticle(id)
          : undefined),
    [id, running, exercise, page],
  )
  const focus = running && !!lesson
  const active = !page ? 'home' : page === 'lesson' ? 'courses' : page
  const stats = getLessonStats(events)

  useEffect(() => {
    const navigate = () => {
      setRoute(currentRoute())
      setMenu(false)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => startOwnerSync(), [])
  useEffect(() => {
    let alive = true,
      generation = 0
    const refresh = () => {
      const request = ++generation
      void readEvents()
        .then((value) => {
          if (alive && request === generation) {
            setEvents(value)
            setStorageIssue(false)
          }
        })
        .catch(() => {
          if (alive && request === generation) setStorageIssue(true)
        })
    }
    refresh()
    window.addEventListener('cangjie:studied', refresh)
    return () => {
      alive = false
      window.removeEventListener('cangjie:studied', refresh)
    }
  }, [])
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    if (!focus) main.current?.focus({ preventScroll: true })
    const title = lesson?.title || labels[active as keyof typeof labels] || '學習首頁'
    document.title = title + ' · CangjieLab'
  }, [route, focus, lesson, active])

  function startAdHoc(value: Lesson, path: 'article' | 'review') {
    setExercise(value)
    setCanResume(true)
    try {
      sessionStorage.setItem(adhocKey, JSON.stringify(value))
    } catch {
      setStorageIssue(true)
    }
    location.hash = lessonUrl(value, path)
  }
  function exitPractice() {
    if (page === 'article') location.hash = '#/articles'
    else if (page === 'review') location.hash = '#/bookmarks'
    else location.hash = lesson ? lessonUrl(lesson) : '#/courses'
  }
  function nextLesson() {
    if (page === 'article' || page === 'review') {
      try {
        sessionStorage.removeItem(adhocKey)
      } catch {
        /* Cleared when the tab closes. */
      }
      setCanResume(false)
      exitPractice()
      return
    }
    if (!lesson) {
      exitPractice()
      return
    }
    const next = lessons[lessons.indexOf(lesson) + 1]
    location.hash = next ? lessonUrl(next, next.exam ? 'exam' : 'practice') : '#/stats'
  }

  let content
  if (focus && lesson)
    content = (
      <Practice
        key={route}
        lesson={lesson}
        mode={page === 'article' ? 'article' : page === 'exam' ? 'exam' : 'practice'}
        onExit={exitPractice}
        onNext={nextLesson}
      />
    )
  else if (!page) content = <Home stats={stats} />
  else if (page === 'courses')
    content = (
      <Courses selected={[1, 2, 3, 4].includes(Number(id)) ? Number(id) : 0} stats={stats} />
    )
  else if (page === 'lesson' && lesson) content = <LessonPage lesson={lesson} stats={stats} />
  else if (page === 'articles')
    content = (
      <Articles
        key={route}
        openCustom={id === 'custom'}
        onStart={(value) => startAdHoc(value, 'article')}
      />
    )
  else if (page === 'dictionary') content = <Dictionary events={events} />
  else if (page === 'bookmarks' || page === 'stats' || page === 'settings')
    content = <Records key={page} page={page} onReview={(value) => startAdHoc(value, 'review')} />
  else if (page === 'owner')
    content = (
      <Suspense fallback={<p role="status">載入私人專區中…</p>}>
        <Owner />
      </Suspense>
    )
  else
    content = (
      <section className="page-heading">
        <h1>{running ? '請重新選擇練習' : '找不到這個頁面'}</h1>
        <p>{running ? '本次練習的題目已關閉。' : '請由課程目錄選擇要開啟的內容。'}</p>
        <a
          className="button"
          href={page === 'article' ? '#/articles' : page === 'review' ? '#/bookmarks' : '#/courses'}
        >
          返回選單 →
        </a>
      </section>
    )
  return (
    <div className={focus ? 'app-shell focused' : 'app-shell'}>
      <a
        className="skip-link"
        href="#content"
        onClick={(event) => {
          event.preventDefault()
          main.current?.focus()
        }}
      >
        跳到主要內容
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Brand />
          {focus ? (
            <span className="focus-label">專注練習</span>
          ) : (
            <>
              <button
                className="menu-toggle"
                type="button"
                aria-expanded={menu}
                aria-controls="site-nav"
                onClick={() => setMenu(!menu)}
              >
                {menu ? '收合選單' : '開啟選單'} <span aria-hidden="true">☰</span>
              </button>
              <nav
                id="site-nav"
                aria-label="主要導覽"
                className={'site-nav' + (menu ? ' open' : '')}
              >
                {publicLinks.map((name) => (
                  <a
                    key={name}
                    aria-current={active === name ? 'page' : undefined}
                    href={href(name)}
                  >
                    {labels[name]}
                  </a>
                ))}
                <a
                  className="utility-nav"
                  href="#/settings"
                  aria-current={active === 'settings' ? 'page' : undefined}
                >
                  {labels.settings}
                </a>
                <a
                  className="utility-nav"
                  href="#/owner"
                  aria-current={active === 'owner' ? 'page' : undefined}
                >
                  {labels.owner}
                </a>
              </nav>
            </>
          )}
        </div>
      </header>
      <main id="content" className={focus ? 'focus-main' : 'page-main'} tabIndex={-1} ref={main}>
        {storageIssue && <p role="alert">無法讀取瀏覽器的學習紀錄，請檢查本機儲存權限。</p>}
        {content}
        {canResume &&
          exercise &&
          ((page === 'articles' && !exercise.id.startsWith('review-')) ||
            (page === 'bookmarks' && exercise.id.startsWith('review-'))) && (
            <p className="resume-exercise">
              <a
                className="text-link"
                href={lessonUrl(exercise, page === 'articles' ? 'article' : 'review')}
              >
                返回本分頁的練習 · {exercise.title} →
              </a>
            </p>
          )}
      </main>
      {!focus && (
        <footer className="site-footer">
          <span>
            CangjieLab <span aria-hidden="true">/</span> 第五代倉頡學習室
          </span>
          <nav aria-label="頁尾">
            <a href="/NOTICES.txt">資料與授權</a>
            <a href="#/settings">本機資料與設定 →</a>
          </nav>
        </footer>
      )}
    </div>
  )
}
