# 交接 · 2026-12-19（Claude Code，修正錯誤倉頡字碼）

- 分支 `claude/project-thread-n9r90v`。使用者回報「賺」顯示 BCCMC / BCHHC / BCTXC，正確只有 BCTXC。
- 原因：上游 Cangjie5_TC.txt 另列「兼」的替代部件拼法（cmxc、hhtc 等）造成的多餘字碼，轉換時全部保留。核心字有 438 個含不被 Rime 碼表認可的字碼（的、沒、真、開、所、機、差、幾⋯）。
- 修正：`scripts/data-convert.py` 只保留 Rime 碼表也列出的字碼（兩者無交集時退回上游），重生 `data/dictionary.json`、`coverage.json`（核心多碼 656→258）及指紋。「毋」的輔形例字由 Wj 改為 Wjh（Rime 與上游皆有此碼）。
- 本容器無法連 language.moe.gov.tw，無法完整重跑 data:rebuild；dictionary.json 以相同過濾邏輯對現有檔案套用。完整重跑待有網路時確認輸出一致。
- 下一步：使用者再測，如仍有錯字碼請提供字；Rime 單碼與教材不同時（如「的」Rime 另有 x）需查教材來源。

# 交接 · 2026-12-15（Claude Code，介面改為早期教學網風格）

- 使用者在四種風格比較（練習簿、早期教學網、習字帖、黑板）中選定 B「早期教學網」。只改 `src/app.css`：主題色票改寫，並在檔尾加一段元件規則。
  - 深藍導覽列加橘色細條、新細明體（Windows）並退回 Noto Sans TC、藍色底線連結、灰框表格與斑馬列、直角外凸按鈕、黃底當前字。
  - 三種主題都保留：淺色是白底深藍，護眼是米色配深棕，深色是深藍黑。色彩集中在 `--portal-*` 變數。
- 驗證：lint、build、Playwright 29/29 全過，含 axe 對比檢查；截圖已更新。
- 練習改為每題都按空白鍵才送出：使用者回報單鍵字根（如「日」）按下字母就跳題。已移除 `Practice.tsx` 的單鍵立即作答，並新增 e2e「單鍵字根也要按空白鍵才送出」。
- 下一步：使用者確認後合併 PR 1；Windows 實機看新細明體的實際字形。

# 交接 · 2026-12-13（Claude Code，課程對齊練習簿）

- 分支 `claude/project-thread-q140su`，基於 `feat/visual-refresh` 03f9a47。已推送並開 PR，尚未合併。
- 課程依使用者決定完整對齊倉頡練習簿骨架，內容改用台灣用字：
  - 字根 31 課：每課兩鍵，搭配已學字根組成的台灣常用字；分組複習與跨類考試位置照練習簿。
  - 輔形 133 課：依維基教科書〈倉頡輸入法/輔助字形〉表格每列一課（`data/aux-groups.json`，只留五代碼表內含該鍵、且優先教育部常用字的例字），每鍵一測，另加 6 課易混淆筆形與 1 測。原 90 個手冊定位題分配到各鍵課內。
  - 分割 30 課：字首字身 11、次字首字身 4、整體字 7、取碼原則 8。例字全碼由 `testedCode` 對五代碼表核對；拆分標籤為本專案撰寫，尚無教師複核。
  - 中級 110 課：台灣字頻前 1,000 字，每十字一課、每百字一測；1,001 字以後為 39 課延伸（每課 100 字，練習時隨機抽 40 題）。
- 練習回合不足 20 題時重複本課題目；舊課號（shape-*、part-*、common-<頻段>-*）已移除，舊進度紀錄的課號不會對到新課，題號（root:、char:、aux:）不變。
- 下一步：使用者看預覽確認方向；請教師或使用者複核分割與取碼原則各課的拆分標籤；Windows 重跑 e2e 與 audit。

# 雙向交接 · 2026-12-06（Claude Code）

交接者 Claude Code，接手者 Codex 或 Claude Code。先讀根目錄 CLAUDE.md / AGENTS.md、PROJECT.md、TESTLOG.md 及完整需求，再以 `git status --short --branch`、`git log -5 --oneline` 核對本紀錄。

## 已完成

- 需求基線位於 main 的 91f7067；開發分支為 develop。遠端 origin 為 Guzman072/CangjieLab，尚未推送。
- Codex 完成 Phase 0～12 的本機部分（產品基線 9ad2eba）；Claude Code 於 e3895df 補上文章中文輸入法模式。
- 6681055 介面改版與彩色拆字首版：
  - 首頁改為課程索引（繼續學習、四階段與進度、文章／自訂文章／錯題複習／查碼入口），移除大型展示區與裝飾鍵帽。課程頁改緊湊清單，中級依 31 個頻段加綜合測驗收合。教學頁先列本課新鍵、最多六個例字與開始按鈕。首頁「自訂文章」以 `#/articles/custom` 直達。
  - 練習頁：整排題目下方為取碼區（彩色拆字圖、①② 取碼格、輸入碼）；上一題固定在「上一題」列，與本題提示分開。結果頁為正確率、星級、答對、作答速度、用時、錯題與下一步（繼續、再練一次、返回）。
  - 彩色拆字：`data/decompositions.json`（CangjieLab 單線字形 1.0，原創 SVG 筆畫）。已校對昌、明、休、困、語、臼；埂待校對，降級為單色字與文字提示。`src/decomposition.ts` 只回傳通過校對的條目，提示高亮只跟隨教學碼。拆字資料不進入學習事件、備份或同步。「昌」加入漢字分割「上下分割」課首例。
  - 提示沿用既有 `hintRecommended` 熟練度規則與 `?` 手動切換；考試隱藏拆字、字根與答案。進度、備份格式與三主題不變。
- 開工時工作樹中 src/Practice.tsx 的未提交縮排調整已保留並併入 6681055。
- 本機驗收：data:check、Node 25/25、lint、build、Playwright 29/29（Chrome、本機 Wrangler）、deploy dry run、security、audit 全部通過，詳見 TESTLOG 最後一節。

## 目前節點

- 分支 develop。產品提交 6681055，其後為本次文件交接提交；以 `git log -3 --oneline` 確認。
- 未提交檔案：無。`*.bak_before_*` 備份由 .gitignore 排除，只在本機。
- 交接時沒有執行中的建置、伺服器或外部同步。

## 下一步

1. 請使用者複核 [拆字審閱截圖](../artifacts/screenshots/decomposition-review.png) 的七個字。若同意，在 DATA_SOURCES 記錄複核人與日期；若有異議，修改 `data/decompositions.json` 後執行 `npm run data:check`、`npm test`，再以 `node scripts/decomposition-sheet.mjs` 重產截圖。
2. 擴充拆字前先找可靠圖示或教材說明（例如更的「中／田」分界），再把對應條目由 pending 改為 verified。不得以筆順或碼表字母推測。
3. 待使用者決定：第三階段新學者目前依既有規則不自動顯示彩色拆字（答錯後才自動出現，可按 `?`）。若希望分割課預設顯示，需調整 `hintRecommended` 的階段門檻並更新測試。
4. 重驗指令：`npm run data:check`、`npm test`、`npm run lint`、`npm run build`、`CANGJIE_BROWSER_CHANNEL=chrome npm run e2e`、`npm run deploy:check`、`npm run security`、`npm run audit`。預期 25/25、29/29。
5. 獨立工作節點（需使用者在場）：同意公開 push 後確認可快轉再推送 main 與 develop，禁止強制推送，並查看 GitHub Actions「Verify CangjieLab」在 ubuntu-26.04 與 windows-2025 的結果；Google Web OAuth、私人 Notion 五個 data source、Cloudflare Secrets 與正式部署依 DEPLOYMENT.md 進行。憑證不得進入日誌、檔案或提交。

## 已知限制及外部狀態

拆字著色由 Claude Code 依規則頁與碼表核對，尚無教師或使用者複核。新字連練三次依本輪指示暫不實作。本機模擬無法證明正式 Google、Notion 或 Cloudflare 配置。核心字「偺、綞、鄹」在字頻語料中沒有觀測值。中文輸入法模式尚未在實體輸入法上操作；人工讀屏、Ubuntu 實測與遠端 CI 未執行。

## 交接索引

本機預覽：先執行 `npm run build`，再執行 `npm run worker`，開啟 http://127.0.0.1:8787/ 。測試會自行在 4180 埠啟動 Worker。

## 2026-12-06 · 視覺改版 Checkpoint B（Claude Code，feat/visual-refresh）

- 分支 `feat/visual-refresh` 從 develop 3e7f611 建立。尚無改版程式變更，也未 commit，未 push。
- 既有 12 個未提交檔案（拆字、首頁課程索引等）原封保留在工作樹；改動前已備份為 `*.bak_before_visual_20261206`（gitignore 排除）。
- 改版前基準截圖 90 張：`artifacts/screenshots/redesign/before/`，腳本 `artifacts/screenshots/redesign/capture.sh`。
- 兩組設計 token 預覽（首頁與練習頁，淺色與深色）：
  - 方向 A「精準」：`artifacts/screenshots/redesign/directions/precise.css`，截圖 `precise-{light,dark}-{home,practice}.png`。冷中性底、石墨文字、青綠單一強調色、無襯線、圓角 2px。
  - 方向 B「溫暖遊戲感」：`artifacts/screenshots/redesign/directions/warm-game.css`，截圖 `warm-game-{light,dark}-{home,practice}.png`。暖中性底、深棕黑文字、琥珀強調色、圓角 8px、字根區放大。
- 兩組 token 的主要文字對比均達 AA。
- **等待使用者選定方向**，之後才進行全站實作（Stage C）。

下一步：使用者選 A 或 B（或混合）→ 全站實作 → 每頁截圖自檢 → 更新 DESIGN.md 禁用清單 → 全套驗收 → 本機 commit。

## 2026-12-06 · 方向預覽 v2（Claude Code）

- 分支仍為 `feat/visual-refresh`，尚未 commit、未 push。應用程式原始碼未改動，預覽以注入 CSS 完成。
- 上方「未提交檔案：無」來自 3e7f611 的交接紀錄，與實際不符。目前 `git status` 有 12 個既有未提交檔案（見下），另有 `docs/HANDOFF.md`、`docs/TESTLOG.md`、`docs/STATE.md` 與 `artifacts/screenshots/redesign/` 為本輪新增或修改。
- 12 個未提交檔案的性質：不是換行符號（index 與工作樹皆為 LF）。其中多數是格式重排（Prettier 式換行、尾逗號、多行物件），另有實質內容變更：`src/curriculum.ts` 以及 `src/pages/Courses.tsx`、`src/App.tsx`、`src/Practice.tsx`、`src/pages/Articles.tsx`、`src/pages/catalog.ts`、`src/decomposition.ts`、`src/GlyphFigure.tsx`，還有 `tests/` 下 4 個檔案。忽略空白後仍有約 1,139 行新增與 246 行刪除。未逐段分類，留待確認來源。
- 方向預覽 v2：`artifacts/screenshots/redesign/directions-v2/`
  - 檔案：`tokens-precise.css`、`tokens-warm.css`（各含淺色、深色、護眼三套色）、`structure.css`（兩方向共用結構）、`feel-precise.css`、`feel-warm.css`、`preview.js`（DOM 小修：去中點小標、去「→」）。
  - 重算：`contrast.mjs` 與 `contrast-report.txt`。部位色對三種表面全數 ≥ 4.5:1。
  - 截圖：`render.sh` 產出 precise／warm 各 light、dark 的首頁、練習（昌）、結果，共 12 張，1366×650。
  - 方向 A「精準」：冷中性底、石墨文字、青綠強調色、無襯線、2px 圓角、當前字以底線標示。
  - 方向 B「溫暖、帶遊戲感」：中性灰白底（不用米白、奶油、磚紅、棕橘）、近黑文字、黃金強調色（只作填色）、8px 圓角、當前字黃金色塊、連對膠囊（預覽假資料）。
- 結構調整已在兩方向預覽中套用：去中點小標、去「→」、數字等寬、首頁卡片去框、頂部黑線移除、鍵帽聚焦或滑過才出現、題目字 96px、拆字圖 132px、鍵盤固定下方、提示與鍵盤與上一題同列。
- 未完成：`?` 面板；課程索引標題底線；結果頁「錯題」區塊仍有外框；B 的連對數為假資料。

下一步：等待使用者選定 A、B 或混合。選定後才開始全站實作。

## 2026-12-15 · 新產品概念「倉頡拆字台」（Claude Code，claude/project-thread-hu12ha）

- 分支 `claude/project-thread-hu12ha`，從 `feat/visual-refresh` 03f9a47 建立。應用程式原始碼未改動。
- 已完成：
  - 研究報告：`docs/research/research-taiwan-users.md`（台灣使用習慣、微軟倉頡痛點）、`research-interaction.md`（打字練習互動與學習科學）。
  - 設計評審：`design-critique-current.md`（舊版各風格評分，style-b 14／30）、`design-review-prototype.md`（原型 20／30）、`a11y-review-prototype.md`（WCAG 2.2 AA，28 項）。
  - 獨立互動原型：`artifacts/concept/index.html`。資料以 `python3 -I scripts/concept-data.py . artifacts/concept/data.js` 由 data/ 產生（data.js 已 gitignore）。
  - 概念文件與線上原型見專案討論串（Claude Doc「倉頡拆字台產品概念」）。
- 已依二審修正：獨立答對死結、淺深色對比、部件色與錯誤色衝突、錯鍵紅框、提示階梯分系統／自選、按鈕上 Space/Enter 不攔截、朗讀題目字、示範動畫停止、題數補足、Esc 保留題序。
- 未做：練習鍵盤事件仍掛在 window（WCAG 2.1.4，正式版需改成練習區焦點）；720px 版面；僅 6 字有逐筆上色；未做使用者訪談。
- 下一步：等使用者決定是否依概念改正式練習頁。建議順序見概念文件「併入 CangjieLab 的建議」：鍵盤與錯鍵說明 → 五階提示 → 首頁今日任務。每步跑 data:check、npm test、e2e。

## 2026-12-15 · 正式練習頁第一步與首頁（Claude Code，claude/project-thread-hu12ha）

- 使用者同意依「倉頡拆字台」方向改正式頁面並推送。PR 1 已併入 feat/visual-refresh，本分支已合併。
- 已完成：練習模式按錯鍵時，取碼格標出錯的那一格（data-phase=wrong），鍵盤標出錯鍵（.missed），提示列說明「第 N 碼按了 Z…，要找的是 A「日」，按 Backspace 修正」；測驗完全不顯示。系統中文輸入法組字或大寫鎖定時，上一題列顯示一行提醒。首頁加一句心智模型與「明＝日 A＋月 B」，主按鈕改為「開始今天的練習」，進度改為本階段。既有的緩衝輸入、空白鍵送出與計分規則不變。
- 未做（需使用者決定）：五階提示階梯與「獨立答對」會改動 `?` 的切換契約、計分與備份格式，另行確認。第 1 課仍含「骨」（PR 1 對齊練習簿的課程骨架）。

## 2026-12-15 · 五階提示階梯（Claude Code，claude/project-thread-hu12ha，PR 2）

- 使用者在決策卡選「照原型改成五階」。
- 提示分五階：只看字、碼長、部件、鍵位、完整拆解。系統起點由 `hintLevel` 決定（新字或錯多於對為 4，答對一次為 3，之後為 2，熟練後為 0）。`?` 每按一次升一階，到底再按回到 0；自選的階只作用於當前題。
- 每題答案記錄 `hint`（顯示過的最高階）與 `raised`（是否自己加提示），`validEvent` 接受兩欄並檢查範圍，舊紀錄與舊備份照常可用。結果頁新增「獨立答對」（沒自己加提示且不超過部件）。正確率、星級與解鎖仍依答對計算，避免初學者因系統預設提示而拿不到星。
- 測驗模式固定為 0 階，不記錄提示欄位。

## 2026-12-15 · 清理（Claude Code）

- 依使用者要求「保留正式版本，多餘的暫存、測試都刪掉」，移除已被正式實作取代的檔案：`artifacts/screenshots/redesign/`（風格方向預覽與基準截圖）、`artifacts/concept/`（獨立原型）、`scripts/concept-data.py`。上方紀錄提到的這些路徑可在 c9ae8f7 取回。線上原型仍保留在 Claude 的 Artifact。
- 保留：所有自動測試、測試產生的驗收截圖、`docs/research/` 研究與評審報告。


### 2026-12-15 · 文章復原測試修正

- 已完成：找出 CI 失敗原因（Esc 後立即 reload 中止尚未提交的 IndexedDB 寫入），測試改為等答案寫入後才 reload。詳見 TESTLOG。
- 下一步：確認 PR 2 的 CI 轉綠；依使用者選擇處理 repo 外暫存檔。

## 2026-12-19 至 12-21 · 簡化練習頁，對齊倉頡練習簿（Claude Code，claude/project-thread-60jzzh）

- 已完成：字碼提示預設關閉；移除可見的輸入碼文字列；初階（stage ≤ 2）練習自動顯示鍵盤；鍵盤加大並改為灰底板、白色圓角鍵、字母在上字根在下、退格鍵；待答字各有圓角框；輸入格顯示字根。
- 已完成：課程頁的彩色例字平常只有字形，滑鼠移上或聚焦才以氣泡顯示字根與字母。目前只有已校對拆字的字（昌明休困語臼）有彩色字形，其他例字仍直接列出字碼。
- 已知限制：瀏覽器已存過設定者保留原本的提示選項。`artifacts/screenshots` 未重產，仍是舊介面。
- 下一步：使用者以實際瀏覽器確認外觀。字碼修正（`claude/project-thread-n9r90v`，8389ae4）已於 12-22 併入本分支，合併後 lint、build、Playwright 等全數重跑通過；以 PR 併回 `feat/visual-refresh` 需使用者同意。

## 2026-12-22 · 去除 AI 味（Claude Code，claude/project-thread-8httwb）

- 使用者要求以 impeccable 技能檢查網頁並修正。分支從 PR 3（`claude/project-thread-60jzzh`，fd03da2）建立。
- 已完成：首頁卡片改課程表、移除各頁標題上方小標與單側色條、課程頁去外框、統計與結果改表格、統一按鈕與字級、清掉裝飾用「→」「·」、修正與實際操作不符的「單鍵即判」說明。`app.css` 原本疊在檔尾的覆寫規則已併回各段。規則記於 DESIGN.md「避免的樣式」。
- 練習頁保留使用者選定的倉頡練習簿式鍵盤與圓角字格；低高度視窗的按鍵加高。
- 未做：10 篇練習短文的文字未改寫。技能只在暫存目錄使用，未加入專案。
- 下一步：使用者看線上預覽確認；PR 3 先合併，再合併本分支的 PR。

## 2026-12-23 · 重寫 10 篇練習短文（Claude Code，claude/project-thread-8httwb）

- 使用者要求重寫文筆偏 AI 的短文。PR 3、PR 4 已併入 `feat/visual-refresh`（5d3ef88），本分支由此重開。
- 已完成：10 篇的標題與內文全部改寫，題號與分類不變，既有草稿與紀錄照常讀取；未完成的舊草稿會先接續舊文。文筆規則記於 DESIGN.md「避免的樣式」。
- 歷史兩篇改寫史實，來源見 DATA_SOURCES.md。
- 下一步：使用者看線上預覽確認文字，並決定是否合併。

## 2026-12-25 · 改為練習簿樣式（Claude Code，claude/project-thread-45x25k）

- 使用者否決 12-15 選定的深藍導覽列與 12-22 的課程表格首頁。分支從 `feat/visual-refresh` a2b6ca0 建立。
- 已完成：重寫 `app.css`；首頁改為「本課習字格＋目次」；課程目錄改清單；成績與統計改為一行；導覽與各頁文案改寫（課程目錄、短文練習、查字碼、錯題與收藏、練習紀錄）；新增自託管 Noto Serif TC。
- 沒有改動：課程內容（`curriculum.ts`，漢字分割課的說明另由教師審查處理）、題號、計分、備份格式、練習頁鍵盤與字格。
- 下一步：使用者看線上預覽確認，再合併 PR。正式部署由另一項工作處理。

### 2026-12-25 · 逐頁補齊練習簿樣式（同分支、PR 6）

- 已完成：錯題與收藏改成習字格清單；教學頁「逐字說明」改成分欄清單，不再重複例字方格；沒有新鍵的課不顯示鍵位圖例；拆字圖恢復原尺寸並改白底；短文輸入方式與鍵盤切換改用粗體底線；設定頁手機排版與檔案按鈕。
- 文案：改寫第一、二、四單元的說明句與私人專區文字。中級課名拿掉「第一課：」，避免和全課程課號重複（課程 id、題號不變）。漢字分割 30 課的文字沒有動，由教師審查處理。
- 下一步：使用者看預覽；教師審查與彩色拆字兩個分支合併時，`Courses.tsx`、`curriculum.ts` 可能要解衝突。

## 2026-12-25 · 倉頡教師審查代理與 30 課審查（Claude Code，claude/project-thread-yeh3p5）

- 已完成：審查代理 `.claude/agents/cangjie-teacher-reviewer.md`、碼差檢查 `scripts/lesson-audit.mjs`，以及漢字分割 30 課的 [審查報告](audits/2026-12-25-decomposition.md)。通過 9 課、需修改 6 課、不通過 15 課；114 題次的全碼都正確，錯在部件標籤與原則說明。
- 教材內容（`src/curriculum.ts`）沒有改動，使用者只要求標出問題。
- 用法：在 Claude Code 請 `cangjie-teacher-reviewer` 審查指定課號；Codex 可直接讀該檔照做。Rime 碼表為 GPL，只放在專案外或 `.cache/`。
- 未驗證：教育部標準字體圖檔、倉頡練習簿鎖住的課、真人教師複核。
- 下一步：使用者同意後，依報告先改 15 課不通過的內容，再改 6 課，改完重跑審查。

## 2026-12-25 · 漢字分割 30 課依審查修正（Claude Code，claude/project-thread-yeh3p5）

- 使用者同意修正並重審。30 課已全部通過審查代理，經過見 [複審結果](audits/2026-12-25-decomposition-recheck.md)。上一節「教材沒有改動」為修正前的狀態。
- 拆法資料移到 `src/splits.ts`：每個例字為 `[字, 部件, 各部件的碼, 註解]`，彩色拆字可直接讀取。改動後先跑 `scripts/lesson-audit.mjs`，再請審查代理複審。
- 未驗證：真人教師、教育部字形圖檔。
- 下一步：合併 PR 7；彩色拆字依 `src/splits.ts` 擴充。

## 2026-12-25 · 彩色拆字擴充至 924 字（Claude Code，claude/project-thread-bvvtom）

- 已完成：部件庫、拆分式與 `src/compose.ts`；漢字分割 30 課例字全部著色，字頻前 1,000 字涵蓋 878 字。分支已合入 PR 7 與練習簿樣式（PR 6）。
- 新增字：在 `data/decomposition-splits.json` 加一行拆分式，缺部件時先補 `data/decomposition-parts.json`，再跑 `npm run data:check` 與 `npm test`，並看過圖面。
- 沒有做：前 1,000 字中 122 字沒有把握，維持文字提示；沒有部署正式站，也沒有更新線上預覽。
- 未驗證：真人教師複核、Windows 實機。
- 下一步：先合併 PR 7，再合併本分支。
