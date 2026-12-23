import { useMemo, useState } from 'react'
import { character, dictionary, type Lesson } from '../curriculum'

const articles = [
  {
    id: 'market',
    category: '台灣日常生活',
    title: '早市的第一籃菜',
    text: '清早的市場剛開門，菜販把帶著水珠的青菜排在木架上。我挑了兩把地瓜葉，一旁的阿姨提醒我，嫩梗快炒就很好吃。回家的路上，紙袋裡多了一小把蔥。',
  },
  {
    id: 'rain',
    category: '台灣日常生活',
    title: '午後等一班公車',
    text: '雨點打在站牌旁的鐵棚上。我把傘收好，往裡面挪了一步，讓後來的人也能站進來。公車慢慢靠站，司機等大家坐穩，才從積水旁駛過。',
  },
  {
    id: 'backup',
    category: '科技',
    title: '檔案的第二個家',
    text: '整理照片時，我把相同的檔案收進同一個資料夾，再把整份相簿備份到另一個裝置。隔天，我特地打開幾張照片確認，才放心地收起舊硬碟。',
  },
  {
    id: 'sensor',
    category: '科技',
    title: '窗邊的小小觀測站',
    text: '學生把感測器放在窗邊，每隔一段時間記下室內溫度。他們發現，數字忽然升高的時刻，陽光正好照進教室。於是大家換了位置，再觀察一週。',
  },
  {
    id: 'memory',
    category: '歷史',
    title: '老照片裡的渡口',
    text: '地方展覽留下一張渡口的老照片。河面上的木船正在靠岸，岸邊有人牽著腳踏車。今天我們沿著河堤散步，試著從山的輪廓，找出當年拍照的位置。',
  },
  {
    id: 'archive',
    category: '歷史',
    title: '翻開社區的舊簿冊',
    text: '整理地方文史資料時，志工把每本簿冊的日期和來源記在卡片上。有一張收據沒有署名，大家暫時保留疑問，等找到其他紀錄後再補上說明。',
  },
  {
    id: 'handover',
    category: '職場',
    title: '交班前的五分鐘',
    text: '下班前，我把今天完成的事項和還在等待的回覆分開記錄。接手的同事讀過後，又確認了明天開門的時間。我們把這件事寫上行事曆，才各自收拾桌面。',
  },
  {
    id: 'meeting',
    category: '職場',
    title: '會議結束以後',
    text: '散會前，主持人請大家輪流說出接下來要做的事。我負責整理表格，同事負責核對數字。隔天中午前，我們會把兩份結果放在一起，再確認一次。',
  },
  {
    id: 'window',
    category: '現代白話文',
    title: '窗台上的一盆薄荷',
    text: '那盆薄荷原本只有兩片葉子。我總在泡茶時順手看看它，有時加一點水，有時把它移到光線柔和的地方。幾個星期過去，窗台悄悄多了一片綠。',
  },
  {
    id: 'letter',
    category: '現代白話文',
    title: '寫給遠方的朋友',
    text: '很久沒有提筆寫信，我先從今天吃了什麼說起。寫到一半，才想起那間我們常去的小店。原來尋常的一頓飯，也可以成為寄往遠方的消息。',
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
