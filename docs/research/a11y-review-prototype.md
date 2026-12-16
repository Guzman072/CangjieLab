# 倉頡拆字台原型：WCAG 2.2 AA 無障礙審查

審查對象：`/home/user/work/proto/index.html`（含 `data.js`）。日期：2026-12-15。

## 方法與限制（請先讀）

- 本次執行環境沒有 shell，無法執行 Playwright，所以沒有實機量測。結論來自逐行靜態閱讀 CSS 與 JS。
- 對比值以 WCAG 相對亮度公式手算，誤差約 ±0.05。標記為「需實機確認」的項目（焦點遮蔽、320px 回流、螢幕閱讀器實際朗讀）尚未驗證。
- 重現用的對比計算腳本放在 `/home/user/work/a11y/contrast.js`，尚未執行，請先跑一次核對下表。
- 未修改原型。

## 一、色彩對比計算

淺色／深色皆由 `--*` 自訂屬性算出。門檻：文字 4.5:1（大字 3:1）、非文字元件 3:1。

| 組合 | 淺色 | 深色 | 判定 |
|---|---|---|---|
| `--ink` / `--bg` | 18.5 | 16.6 | 通過 |
| `--soft` / `--bg`；`--panel` | 6.24；5.72 | 8.08；7.45 | 通過 |
| `--faint` / `--bg`；`--panel` | **2.63；2.41** | **3.26；3.00** | 淺色連 3:1 都不過；深色作小字不過 |
| `--ok` / `--bg`；`--panel` | **4.36；4.0** | 9.8 | 淺色文字不過 |
| `--bad` / `--bg`；`--panel` | 5.24；4.81 | 6.8；6.3 | 通過 |
| `#fff` 在 `--ok` 底（`.space.ready`） | **4.36** | **1.93** | 深色嚴重不過 |
| `#fff` 在 `--bad` 底（`.warn`、`.kc.bad`） | 5.24 | **2.78** | 深色不過 |
| `--p1` / bg；panel | 5.81；5.33 | 7.84；7.23 | 通過 |
| `--p2` / bg；panel | 5.49；5.03 | 7.85；7.24 | 通過（兼作焦點框、連結色） |
| `--p3` / bg；panel | 4.78；**4.38** | 10.2；9.4 | 淺色 panel 上小字略不足；目前只用於大字／筆畫，可接受 |
| `--p4` / bg；panel | 6.30；5.77 | 8.6；7.9 | 通過 |
| `--p5` / bg；panel | 5.47；5.02 | 8.86；8.17 | 通過 |
| `--nowink` / `--now`（黃） | 13.1 | 13.1 | 通過 |
| `#3a3a2a` / `--now`（`.n`、`.s`、`.kc.next .l`） | 8.2 | 8.2 | 通過 |
| `--now` / `--bg`（非文字） | **1.41** | 13.4 | 淺色不過 1.4.11 |
| `#c9a800`（`.kc.next` 邊框）/ `--bg` | **2.31** | 約 8 | 淺色不過 |
| `--keyline` / `--bg`（輸入框、鍵帽、空槽邊框） | **1.41** | **1.51** | 兩主題皆不過 1.4.11 |
| `.kc.lock`（opacity .32）文字／邊框 | 約 1.6 | 約 1.8 | 見 A-13 |
| `.kc.fade .r`（opacity .15） | 約 1.4 | 約 1.3 | 刻意近乎隱形，見 A-13 |

`--g1`..`--g5` 與 `--p` 色相近，淺色皆 ≥4.3。`--g2` 同 `--ok`，為 4.36。`.kc .d` 色條再乘 opacity .75 後約 2.8，屬裝飾可接受。

## 二、問題清單

嚴重度：嚴重＝阻擋任務；高＝多數輔助科技／低視力使用者受影響；中＝部分情境；低＝改善項。

| # | 嚴重度 | WCAG SC | 元素 | 問題與精確修法 |
|---|---|---|---|---|
| A-1 | 嚴重 | 4.1.3、1.1.1、2.4.3 | `#coach`（aria-live）、`#glyph` | 換字時朗讀的只有教練語（例如「憑記憶打打看」），沒有說出要拆哪一個字。`.glyph` 不是 live，SVG 只有 `aria-label` 單字，且每次按鍵都被 `innerHTML` 重建。螢幕閱讀器使用者不知道題目。修法：`render()` 在 `it` 改變時把「請拆「${it.c}」」寫進 coach 最前面；或把 `#glyph` 改成 `role="status"`，內含視覺隱藏文字 `第 ${S.i+1} 字：${it.c}`。 |
| A-2 | 嚴重 | 2.1.4 字元鍵快捷 | `addEventListener('keydown')`（window） | 練習頁在整個視窗攔截 a-y、Space、`?`、`/`、Backspace、Esc，且無關閉或重新對應機制，也不是只在元件取得焦點時才作用。語音輸入使用者會誤觸，瀏覽器 `/` 快速尋找被吃掉。NVDA／JAWS 瀏覽模式會先攔截字母，網頁收不到。修法：新增 `<div id="typer" role="application" tabindex="0" aria-label="練習輸入區：直接輸入字母，空白送出，問號給提示，Esc 重來">`，鍵盤處理改掛在它身上（`#typer.addEventListener`）。進入練習頁與換題後 `typer.focus()`。另在設定提供「停用單鍵操作」。 |
| A-3 | 高 | 2.1.1、4.1.2 | keydown 處理中 `e.key===' '`；`.modes button`；結果頁按鈕 | 目標在按鈕、連結時仍攔截。(a) 焦點在「全碼／速成兩碼／日常句子」按下 Space 會被 `preventDefault` 並執行 `submit()`，按鈕無法用 Space 啟動。(b) 結果頁焦點在「再練一次」時按 Enter，因為 `S.done&&Enter&&S.canNext` 會 `preventDefault` 並開下一站，行為與按鈕不符。修法：處理函式開頭加 `if(e.target.closest('button,a,[role=button]')&&e.target.id!=='typer')return;`（結果頁與模式鈕交還瀏覽器預設行為）。 |
| A-4 | 高 | 1.4.3、1.4.11 | `.glyph svg path` 未亮筆畫 `stroke:var(--faint)`（render 第 391 行）；`#demoSvg` | 題目字本體在 hint 0 時全部以 `--faint` 繪製，淺色對比 2.63（bg）／2.41（panel）。低視力使用者看不清要拆的字。修法：未亮筆畫改 `stroke:var(--soft)`，亮的部件維持 `pc(pi)`，並加 `stroke-width` 差異（未亮 6、已亮 8）避免僅靠色相。 |
| A-5 | 高 | 1.4.3 | `.ladder li`（14px）、`.strip span`、`.strip .pun`、`.slot.hid .r`、`#demoEq` 關閉態（`color:var(--faint)`） | `--faint` 淺色 2.63／2.41、深色 3.26／3.0，均不到小字 4.5:1。修法：`--faint` 淺色改 `#6b717b`（對 bg 約 4.9，對 panel 約 4.5），深色改 `#8a919c`（對 bg 約 6）。若要保留更淡的「已達成」層次，另設 `--faint-deco` 僅用於裝飾。 |
| A-6 | 高 | 1.4.3 | `.coach .okc`、`.slot .ok`（13px）、`.path li.done .s`（13px）、`.space.ready` 文字 | `--ok` 淺色 4.36（panel 上 4.0），不到 4.5。修法：`--ok` 淺色改 `#0a7a54`（約 5.3）。 |
| A-7 | 高 | 1.4.3 | `.space.ready{color:#fff}`、`.warn{color:#fff}`、`.kc.bad{color:#fff}` | 深色主題 `#fff` 在 `--ok`（1.93）與 `--bad`（2.78）底上不過。修法：`.space.ready,.warn,.kc.bad` 的 `color` 改為 `light-dark(#fff,#0f1115)`（深色對 `--ok` 約 9.8、對 `--bad` 約 6.8）。 |
| A-8 | 高 | 2.2.2 暫停、停止、隱藏 | `#demoSvg` / `#demoEq` 的 `setInterval(…,1100)` | 動畫無限循環，超過 5 秒且沒有暫停控制。僅在載入時用 `matchMedia` 判斷一次，之後改系統設定不會更新。修法：加 `<button aria-pressed="false">暫停示範</button>` 控制 `clearInterval`；監聽 `matchMedia(...).addEventListener('change')`；示範區 hover／focus 時暫停。 |
| A-9 | 高 | 4.1.3 | `#ime`（role=status）、`#warn`（role=alert） | 每次 keydown 都呼叫 `ime(...)`／`warn(...)`，即使文字未變也重寫 `textContent`。Caps Lock 開著時每個字母都會重複朗讀警告。修法：`const ime=(s,t)=>{if($('#imeT').textContent===t)return;…}`；`warn` 同樣先比對 `w.textContent===t` 再寫入。 |
| A-10 | 高 | 1.1.1、4.1.2、1.3.1 | `.slots`、`.slot`（render 第 394–398 行） | 欄位是無語意的 div。朗讀結果只有「？」「✓」「日」「A」零散文字，不知道第幾碼、是否完成、是否目前欄位。修法：`.slots` 加 `role="list" aria-label="拆字欄位"`；每個 `.slot` 加 `role="listitem"` 與 `aria-label="第${i+1}碼，${filled?'已完成：'+KEYS[tgt[i]]+' '+tgt[i].toUpperCase():nx?'目前這一碼':'尚未輸入'}"`；`aria-current="step"` 加在 `.next`；裝飾性 `✓` 設 `aria-hidden="true"`。**測驗模式不可在 label 洩漏答案，只有 `showR/showL` 為真時才輸出字根與字母。** |
| A-11 | 高 | 1.1.1、1.3.1 | `.glyph svg[role=img]` | `aria-label` 只有字本身，沒有拆解資訊。修法：`aria-label="${it.c}，已拆出 ${n} 個部件，共 ${d.parts.length} 個"`，若 `S.hint>=2` 再附上已亮部件名稱（例：「日，A」）。同樣要遵守不洩漏答案。 |
| A-12 | 中 | 4.1.2 | `.demo[aria-label=…]` | `aria-label` 掛在無角色的 div 上，ARIA 規定被忽略，示範說明不會被朗讀。修法：改為 `role="group"` 或 `role="img"`，並把 `#demoEq` 設為 `aria-hidden="true"` 或改為靜態文字「明 ＝ 日（A）＋ 月（B）」。 |
| A-13 | 中 | 1.4.3、1.4.11、4.1.2 | `.kc.lock`、`.kc.fade` | `lock`（opacity .32）只是視覺變淡：按鍵仍可點擊（`press` 沒擋），AT 不知道是停用狀態，因此不能套用「停用元件」例外。`fade .r{opacity:.15}` 的字根實際上看不見，但 `aria-label="A 日"` 仍朗讀答案，造成視覺與 AT 不對等。修法：`lock` 時同步 `aria-disabled="true"` 並在 `press` 的 click 路徑擋掉；`fade` 時 `aria-label` 只留字母，並提供「顯示鍵盤字根」切換（預設保持現狀）。 |
| A-14 | 中 | 1.4.1、1.4.11、4.1.2 | `.path li.now button`、`.kc.next`、`.strip span.cur` | 「目前站／下一鍵／目前字」只靠黃底，淺色黃對白底 1.41、邊框 2.31，且無程式化狀態。修法：`li.now button` 加 `aria-current="step"` 並在 `.n` 文字後附「（目前）」；`.kc.next`、`.strip .cur` 加 `outline:2px solid var(--nowink)` 或 `box-shadow:inset 0 0 0 2px var(--nowink)`；`.kc.next` 同步 `aria-current="true"`。 |
| A-15 | 中 | 1.4.11 | `.lk input`（`border:2px solid var(--keyline)`）、`.kc`、`.space`、`.slot` 空槽 | `--keyline` 對背景僅 1.41／1.51。修法：`--keyline` 淺色改 `#8a909a`（約 3.3），深色改 `#5d6470`（約 3.2）。鍵帽與空槽若要維持淡色，至少把輸入框邊框改用 `--soft`。 |
| A-16 | 中 | 4.1.3 | `#result[aria-live]`、`#lres` | `#result` 由 `display:none` 轉為 block 且內容先寫入，live region 常不會朗讀，且 `.stage`、`.kb` 隱藏後焦點仍在 body。查碼結果 `#lres` 完全不是 live，送出後沒有任何回饋。修法：`finish()` 末端 `$('#result h2').setAttribute('tabindex','-1');$('#result h2').focus()`。`#lres` 加 `role="status"`，`lookup()` 結尾輸出一行「找到 N 個字」（無結果時用既有的「查不到」文字）。 |
| A-17 | 中 | 2.4.11 焦點不被遮蔽、2.4.7 | `header{position:sticky;height:56px}`、`:focus-visible` | 焦點框本身合格（3px `--p2`，淺色 5.49、深色 7.85），但 sticky 標頭可能遮住被 Tab 捲入視窗上緣的元素（需實機確認）。修法：`html{scroll-padding-top:72px}`。 |
| A-18 | 中 | 1.4.1、1.3.1 | `.ime b` 圓點；`@media(max-width:600px){.ime span{display:none}}` | ≤600px 時狀態文字被 `display:none`，連同 `role=status` 內容一起從無障礙樹移除，只剩圓點色彩。修法：改用視覺隱藏類別（`position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)`），並維持文字存在。 |
| A-19 | 中 | 1.1.1、1.4.1 | `.grp li em`（熟練度色條） | 熟練度僅由色條寬度表示，無文字替代，軌道 `--line` 對底只有 1.25。修法：`<em role="meter" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${s?Math.min(3,s.streak):0}" aria-label="熟練度">`，並在旁加 `<span class="sr-only">${streak}/3</span>`。 |
| A-20 | 中 | 1.4.1 | `.strip span.miss`、`.slot.bad`、`.slot.next` | 答對／答錯／未作答只靠 ink、bad、faint 顏色（ink 與 bad 亮度比僅約 3.5）。`.slot.bad` 與 `.slot.next` 皆為 3px 實線，僅色別不同。修法：`.strip .miss{text-decoration:underline wavy}`，`.slot.bad` 加 `<span class="ok" aria-hidden="true">✕</span>`；coach 的文字回饋已存在，保留。 |
| A-21 | 中 | 2.4.3、3.2.2 | `.modes button` 的 `b.blur()` | 點擊後強制 blur，鍵盤與螢幕閱讀器焦點掉到 body，焦點指示消失。修法：移除 `b.blur()`；改由 A-2 的 `#typer` 範圍化處理，不再需要靠 blur 把鍵交給全域監聽。 |
| A-22 | 中 | 2.5.8、1.4.10 | `.kc{width:clamp(30px,5.2vw,62px)}` 於 390px | 390px 下鍵帽 30×46 CSS px，通過 2.5.8（≥24）但低於建議 44。每列 10 鍵合計約 327px，符合 358px 容器。320px（400% 縮放）時總寬超出，雖然 `*{min-width:0}` 會讓鍵縮到約 26px，邊緣仍臨界（需實機確認；`body{overflow-x:clip}` 會讓溢出內容無法捲動）。修法：≤600px 時 `.kc{width:auto;flex:1 1 0;min-height:48px}`，`.kr{width:100%}`，`.kb{padding-inline:0}`。 |
| A-23 | 低 | 2.4.1 | 缺少略過連結 | 有 `nav` 與 `main` 地標，技術上可略過區塊。修法：`body` 開頭加 `<a class="skip" href="#main">跳到主要內容</a>`，`main` 加 `id="main" tabindex="-1"`，焦點時才顯示。 |
| A-24 | 低 | 2.4.2、2.4.3 | `route()` | 切換視圖只改 hash，不更新 `document.title`，也不移動焦點，AT 使用者不知道頁面已換。練習頁沒有 h1。修法：`route()` 內 `document.title=…+' | 倉頡拆字台'`，並把該區第一個標題 `focus()`（設 `tabindex="-1"`）。 |
| A-25 | 低 | 3.3.4 | Esc 直接 `startStep(S.step)` | 按 Esc 立刻放棄整回合，進度條與本回合紀錄清空，無確認。修法：進度超過 3 字時，第一次 Esc 在 coach 顯示「再按一次 Esc 重新開始」，3 秒內再按才重來。 |
| A-26 | 低 | 1.3.1 | `.tb` 表格；`#lkF` | `th` 未設 `scope="col"`，表格無 `caption`；查碼表單缺 `role="search"`。修法：`<th scope="col">`、`<caption class="sr-only">台灣常用標點輸入方式</caption>`、`<form role="search" …>`。 |
| A-27 | 低 | 1.4.12 | `.kc`、`.slot`、`.strip span` 固定高度 | 文字間距放大時可能被裁切（需實機確認）。修法：`height` 改 `min-height`。 |
| A-28 | 低 | 2.3.1（觀察） | `.kc.hit` 90ms、`.kc.bad` 220ms 閃爍 | 面積小，快速連打也不太可能超過每秒 3 次的一般閃光門檻，判定合格。90ms 對低視力使用者過短，狀態已由欄位與 coach 補足。 |

## 三、已做對的部分

- `lang="zh-TW"`、`nav aria-label`、`main` 地標。
- 全域 `:focus-visible` 3px 外框、offset 2，淺深色對比皆 >5。
- `prefers-reduced-motion` 以 CSS 包住所有過渡與淡入，示範動畫載入時尊重設定。
- `.modes` 使用 `aria-pressed`；導覽用 `aria-current="page"`。
- 螢幕鍵盤按鈕的可見文字「A」包含在 `aria-label="A 日"` 內，符合 2.5.3。
- 390px 下 nav 連結 min-height 40、`.btn` 48、路線按鈕 84，皆超過 24×24。
- 色彩之外還有文字回饋（coach）說明答對與答錯。

## 四、優先修復順序

1. A-1 與 A-2：螢幕閱讀器使用者目前無法完成練習。
2. A-3、A-9：鍵盤處理與 live region 重複朗讀。
3. A-4、A-5、A-6、A-7：色彩 token 調整（改幾個變數即可涵蓋多處）。
4. A-8、A-10、A-11、A-14。
5. 其餘中低項。

## 五、待實機驗證

跑 Playwright 時請確認：(1) 390px 與 320px 下 `.kb` 是否有水平裁切；(2) Tab 到畫面底部元素時是否被 sticky 標頭遮住；(3) NVDA／VoiceOver 進入練習頁後字母鍵是否到得了頁面；(4) `/home/user/work/a11y/contrast.js` 輸出是否與上表一致。
