import { lessons, type Lesson } from '../curriculum'

export const stages = [
  { id: 1, name: '基礎字根', glyph: '日', caption: '主字根', description: '熟悉主字根與英文字鍵，從單鍵開始練習。' },
  { id: 2, name: '輔助字形', glyph: '氵', caption: '水的輔形', description: '觀察字根的變形，辨別部件對應的鍵位。' },
  { id: 3, name: '漢字分割', glyph: '明', caption: '日與月', description: '練習分割字首與字身，掌握取碼順序。' },
  { id: 4, name: '中級常用字', glyph: '學', caption: '常用國字', description: '依序練習台灣常用字，累積完整取碼經驗。' },
]

export type StageStats = Record<string, { best: number; attempts: number }>
export const stageLessons = (stage: number) => lessons.filter(lesson => lesson.stage === stage)
export const lessonNumber = (lesson: Lesson) => stageLessons(lesson.stage).findIndex(item => item.id === lesson.id) + 1
export const lessonUrl = (lesson: Lesson, action = 'lesson') => '#/' + action + '/' + encodeURIComponent(lesson.id)
export const numberLabel = (number: number) => String(number).padStart(2, '0')
export const stageName = (stage: number) => stages.find(item => item.id === stage)?.name ?? '練習'

export const ui = {
  'zh-TW': {
    home: '學習首頁', courses: '課程總覽', articles: '文章練習', dictionary: '字典查碼',
    bookmarks: '收藏', stats: '學習統計', settings: '設定', owner: '私人專區',
  },
}

export const labels = ui['zh-TW']
