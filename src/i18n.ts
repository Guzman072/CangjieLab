const zhTW = {
  stats: '練習紀錄',
  bookmarks: '錯題與收藏',
  settings: '設定',
  practice: '練習',
  exam: '測驗',
  article: '短文練習',
  theme: '底色',
  hints: '字碼提示',
  keyboard: '螢幕鍵盤',
  light: '淺色',
  dark: '深色',
  paper: '護眼',
  auto: '自動',
  on: '顯示',
  off: '隱藏',
  articleInput: '短文輸入方式',
  code: '字母取碼',
  ime: '中文輸入法',
}
export const locales = { 'zh-TW': zhTW }
export type Locale = keyof typeof locales
export const defaultLocale: Locale = 'zh-TW'
export function t(key: keyof typeof zhTW, locale: Locale = defaultLocale) {
  return locales[locale][key]
}
export function localTime(at: number, locale: Locale = defaultLocale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(at)
}
