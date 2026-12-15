import { lessons, type Lesson } from '../curriculum'

export const stages = [
  {
    id: 1,
    name: '基礎字根',
    glyph: '日',
    caption: '主字根',
    description: '學習 24 個倉頡字根與難字鍵的鍵位。',
  },
  {
    id: 2,
    name: '輔助字形',
    glyph: '氵',
    caption: '水的輔形',
    description: '逐鍵認識字根的各種變形。',
  },
  {
    id: 3,
    name: '漢字分割',
    glyph: '明',
    caption: '日與月',
    description: '學習取碼原則，學會拆解任何字。',
  },
  {
    id: 4,
    name: '中級練習',
    glyph: '學',
    caption: '常用國字',
    description: '依台灣字頻，每十字一課練習常用字。',
  },
]

// Lessons keep the section heading they were created under, in course order.
export function sectionsOf(list: Lesson[]) {
  const groups = new Map<string, Lesson[]>()
  for (const lesson of list) {
    const key = lesson.section ?? ''
    groups.set(key, [...(groups.get(key) ?? []), lesson])
  }
  return [...groups].map(([title, members]) => ({ title, lessons: members }))
}

export type StageStats = Record<string, { best: number; attempts: number }>
export const stageLessons = (stage: number) => lessons.filter((lesson) => lesson.stage === stage)
// Lessons are numbered through the whole course, so stage two starts after stage one.
export const lessonNumber = (lesson: Lesson) => lessons.indexOf(lesson) + 1
export const lessonUrl = (lesson: Lesson, action = 'lesson') =>
  '#/' + action + '/' + encodeURIComponent(lesson.id)
export const numberLabel = (number: number) => String(number).padStart(2, '0')
export const stageName = (stage: number) => stages.find((item) => item.id === stage)?.name ?? '練習'

export const ui = {
  'zh-TW': {
    home: '學習首頁',
    courses: '課程總覽',
    articles: '文章練習',
    dictionary: '字典查碼',
    bookmarks: '收藏',
    stats: '學習統計',
    settings: '設定',
    owner: '私人專區',
  },
}

export const labels = ui['zh-TW']
