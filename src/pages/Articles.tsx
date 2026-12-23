import { useMemo, useState } from 'react'
import { character, dictionary, type Lesson } from '../curriculum'

const articles = [
  {
    id: 'market',
    category: '台灣日常生活',
    title: '早市買菜',
    text: '清早六點多，菜市場已經擠滿人。我跟老闆買了兩把地瓜葉、一條絲瓜，總共七十五元。老闆找完錢，順手塞了一把蔥給我，說下次再來。',
  },
  {
    id: 'rain',
    category: '台灣日常生活',
    title: '等公車遇到大雨',
    text: '下班時突然下大雨，站牌旁邊只有一小塊遮雨棚，大家擠在一起。公車動態寫五分鐘後到，結果等了快二十分鐘。上車以後冷氣很強，褲管又是濕的，一路冷到家。',
  },
  {
    id: 'backup',
    category: '科技',
    title: '備份手機照片',
    text: '手機跳出容量不足的通知，我才發現照片已經有一萬多張。我先刪掉截圖和重複的照片，剩下的接上電腦，複製到外接硬碟。複製完不要馬上刪手機裡的檔案，先打開幾張，看看能不能正常顯示。',
  },
  {
    id: 'sensor',
    category: '科技',
    title: '網路變慢怎麼辦',
    text: '家裡網路變慢，先別急著打電話給電信公司。把數據機和分享器的電源拔掉，等三十秒再插回去，有時候就會恢復。如果只有房間收訊差，可能是分享器離太遠，或中間隔了水泥牆。',
  },
  {
    id: 'memory',
    category: '歷史',
    title: '倉頡輸入法的由來',
    text: '倉頡輸入法是朱邦復在一九七六年發明的，當時叫形意檢字法，後來才改名。最早用了五十二個字母，之後減到二十六個，剛好放進一般的英文鍵盤。一九八二年，他登報放棄專利，現在的電腦大多有內建。',
  },
  {
    id: 'archive',
    category: '歷史',
    title: '台灣早期的鐵路',
    text: '一八八七年，巡撫劉銘傳奏請興建鐵路，工程從台北大稻埕開始。一八九一年，台北到基隆通車，兩年後往南通到新竹。原本還打算蓋到台南，因為經費不夠，沒有再往下蓋。',
  },
  {
    id: 'handover',
    category: '職場',
    title: '請假前的交接',
    text: '明天我請特休，有三件事麻煩你。陳小姐的報價單已經寄出，她回信的話請轉給我。影印機上午會有人來修，請他修完在單子上簽名。倉庫鑰匙放在我抽屜第二格，用完記得放回去。',
  },
  {
    id: 'meeting',
    category: '職場',
    title: '改會議時間',
    text: '各位同事好，原訂星期三下午的會議，因為會議室要施工，改到星期四上午十點，地點在三樓。請先看過附件的預算表，有問題的項目直接用紅字標出來。不能出席的人請在今天下班前跟我說。',
  },
  {
    id: 'window',
    category: '現代白話文',
    title: '陽台的薄荷',
    text: '去年買的薄荷差點被我養死。一開始每天澆水，葉子反而變黃，問了花店才知道是根泡爛了。後來等土乾了再澆，現在長得太多，只好剪下來泡茶，還分了兩盆給樓下鄰居。',
  },
  {
    id: 'letter',
    category: '現代白話文',
    title: '寫給阿明的信',
    text: '阿明，好久不見。上個月我搬到台中了，房子離車站走路十分鐘，就是西曬，夏天很熱。你上次說想換工作，後來怎麼樣？過年我會回去幾天，有空一起吃飯，老地方那家麵店還開著。',
  },
]

const categories = ['全部', ...new Set(articles.map((article) => article.category)), '自訂文章']

export function articleLesson(id: string, title: string, text: string): Lesson {
  const items = Array.from(text).flatMap((glyph) => {
    const codes = dictionary[glyph]
    return codes?.length ? [character(glyph)] : []
  })
  return { id, title, stage: 0, objective: '依原文順序逐字取碼。', body: [text], items }
}

export function findPublicArticle(id: string) {
  const article = articles.find((item) => 'article-' + item.id === id)
  return article && articleLesson(id, article.title, article.text)
}

export default function Articles({
  onStart,
  openCustom = false,
}: {
  onStart: (lesson: Lesson) => void
  openCustom?: boolean
}) {
  const [category, setCategory] = useState(openCustom ? '自訂文章' : '全部')
  const [custom, setCustom] = useState('')
  const [selected, setSelected] = useState(articles[0].id)
  const isCustom = category === '自訂文章'
  const shown = articles.filter((article) => category === '全部' || article.category === category)
  const article = shown.find((item) => item.id === selected) || shown[0]
  const content = isCustom ? custom : article?.text || ''
  const title = isCustom ? '自訂文章' : article?.title || ''
  const lesson = useMemo(
    () => articleLesson(isCustom ? 'custom-draft' : 'article-' + article?.id, title, content),
    [isCustom, article?.id, title, content],
  )
  const skipped = Array.from(content).length - lesson.items.length
  return (
    <>
      <header className="page-heading">
        <h1>文章練習</h1>
        <p>以倉頡碼逐字輸入短文。也可以帶一段自己的文字來練習。</p>
      </header>
      <div className="tabs" aria-label="文章分類">
        {categories.map((name) => (
          <button
            type="button"
            aria-pressed={category === name}
            onClick={() => setCategory(name)}
            key={name}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="article-layout">
        {!isCustom && (
          <section className="article-index">
            <h2>選擇短文</h2>
            {shown.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={article?.id === item.id}
                onClick={() => setSelected(item.id)}
              >
                <span>{item.title}</span>
                <small>{item.category}</small>
              </button>
            ))}
          </section>
        )}
        <section className="reading-pane">
          <h2>{title}</h2>
          {isCustom ? (
            <>
              <label htmlFor="article-text">貼上要練習的文字（最多 5,000 字元）</label>
              <textarea
                id="article-text"
                maxLength={5000}
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
                placeholder="在這裡貼上你的文章…"
              />
            </>
          ) : (
            <p className="prose">{content}</p>
          )}
          <p className="reading-note">
            {!isCustom && (
              <>
                分類：<span className="reading-category">{article?.category}</span>。
              </>
            )}
            可練習 {lesson.items.length} 字，略過 {skipped} 個標點、外文或未收錄字元。
          </p>
          <button
            type="button"
            className="button primary"
            disabled={!lesson.items.length}
            onClick={() =>
              onStart(isCustom ? { ...lesson, id: 'custom-' + crypto.randomUUID() } : lesson)
            }
          >
            開始文章練習
          </button>
        </section>
      </div>
    </>
  )
}
