import { lessons, type Lesson } from '../curriculum'

export const stages = [
  {
    id: 1,
    unit: '第一單元',
    name: '基礎字根',
    glyph: '日',
    caption: '主字根',
    description: '哲理、筆畫、人體、字形四類字根，加上「難」字鍵。',
  },
  {
    id: 2,
    unit: '第二單元',
    name: '輔助字形',
    glyph: '氵',
    caption: '水的輔形',
    description: '同一個字根的其他寫法，例如「水」也寫成「氵」。',
  },
  {
    id: 3,
    unit: '第三單元',
    name: '漢字分割',
    glyph: '明',
    caption: '日與月',
    description: '左右、上下、包圍的字怎麼拆，先取哪一碼。',
  },
  {
    id: 4,
    unit: '第四單元',
    name: '中級練習',
    glyph: '學',
    caption: '常用國字',
    description: '教育部常用字 4,808 字，從台灣最常用的字練起。',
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

export const lessonRange = (list: Lesson[]) =>
  '第 ' + lessonNumber(list[0]) + '–' + lessonNumber(list[list.length - 1]) + ' 課'

export type StageStats = Record<string, { best: number; attempts: number }>
export const stageLessons = (stage: number) => lessons.filter((lesson) => lesson.stage === stage)
// Lessons are numbered through the whole course, so stage two starts after stage one.
export const lessonNumber = (lesson: Lesson) => lessons.indexOf(lesson) + 1
export const lessonUrl = (lesson: Lesson, action = 'lesson') =>
  '#/' + action + '/' + encodeURIComponent(lesson.id)
export const stageName = (stage: number) => stages.find((item) => item.id === stage)?.name ?? '練習'

export const ui = {
  'zh-TW': {
    home: '首頁',
    courses: '課程目錄',
    articles: '短文練習',
    dictionary: '查字碼',
    bookmarks: '錯題與收藏',
    stats: '練習紀錄',
    settings: '設定',
    owner: '私人專區',
  },
}

export const labels = ui['zh-TW']
