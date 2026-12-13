import { bandSize, commonFrequency, lessons, type Lesson } from '../curriculum'

export const stages = [
  {
    id: 1,
    name: '基礎字根',
    glyph: '日',
    caption: '主字根',
    description: '認識主字根與鍵位，從單鍵開始練習。',
  },
  {
    id: 2,
    name: '輔助字形',
    glyph: '氵',
    caption: '水的輔形',
    description: '辨認常見變形及所在鍵。',
  },
  {
    id: 3,
    name: '漢字分割',
    glyph: '明',
    caption: '日與月',
    description: '學習字首、字身、取碼順序與省略。',
  },
  {
    id: 4,
    name: '中級常用字',
    glyph: '學',
    caption: '常用國字',
    description: '依字頻頻段練習台灣常用字。',
  },
]

// Stage four lessons are generated per frequency band; the id carries the band number.
export function frequencyBands(list: Lesson[]) {
  const groups = new Map<number, Lesson[]>()
  for (const lesson of list) {
    const band = Number(/^common-(?:exam-)?(\d+)/.exec(lesson.id)?.[1] ?? 0)
    groups.set(band, [...(groups.get(band) ?? []), lesson])
  }
  return [...groups].map(([band, members]) => ({
    band,
    title: band ? '第 ' + band + ' 頻段' : '綜合測驗',
    range: band
      ? '常用字第 ' +
        ((band - 1) * bandSize + 1) +
        '～' +
        Math.min(band * bandSize, commonFrequency.size) +
        ' 位'
      : '各頻段等距取樣',
    lessons: members,
  }))
}

export type StageStats = Record<string, { best: number; attempts: number }>
export const stageLessons = (stage: number) => lessons.filter((lesson) => lesson.stage === stage)
export const lessonNumber = (lesson: Lesson) =>
  stageLessons(lesson.stage).findIndex((item) => item.id === lesson.id) + 1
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
