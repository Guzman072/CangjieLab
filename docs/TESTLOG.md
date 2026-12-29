# 驗證紀錄

環境盤點：Windows PowerShell、Node.js 24.22.1、npm 11.19.1、Git 2.43.0.windows.1。工作樹原為空目錄。git ls-remote 回傳成功且無 refs。

## 2026-12-15 · 雲端 Linux 容器（Claude Code）· 早期教學網風格

- 實跑：`npm run lint`、`npm run build`、Playwright 29/29（本機 Chromium，`executablePath` 用暫時設定檔，跑完已刪），含 axe WCAG 2.1 AA 對比。
- 修正：課程分頁目前項目一度被全域連結色蓋過、對比 1.16，改用 `:where()` 降低權重後通過。
- 取消單鍵立即作答之後：`npm test` 25/25，lint，build，Playwright 30/30（新增一項單鍵等空白鍵測試）。
- 未執行：Windows 實機（新細明體字形）、`npm run audit`、`deploy:check`（workers.cloudflare.com 被網路政策擋）。

## 2026-12-05 · 本機 Windows 驗收

|命令／項目|實際結果|
|---|---|
|npm run data:rebuild、npm run data:check|重建與查核成功；387 課、90/90 手冊輔形、4,982 種題號、4,808/4,808 核心字有碼，656 字有異碼。|
|npm test|17 項 Node 測試通過，含教案序列化、星等、複習、提示、正式簽章驗證邏輯與虛構的 Google / Notion 回應。|
|npm run lint、npm run build|ESLint、TypeScript 與 Vite 產出成功；公開靜態檔與授權由建置程序列入離線快取。|
|npm run e2e|Windows、Chrome 157.0.8103.78、實際本機 Wrangler Static Assets，21/21 通過。Playwright 設定自行啟動 4180；CANGJIE_BROWSER_CHANNEL 使用 chrome。|
|鍵盤與版面|100% 縮放下的 1920×1080、1600×900、1366×650、1280×600 均通過題目、操作、鍵盤可見性及無溢出斷言。另測三主題、手機統計與導覽。|
|離線及資料|公開課程重整復原、斷網答完、備份冪等、識別衝突時整批回滾、私人來源對公開統計與匯出之隔離皆通過。|
|Playwright CLI|另以 open、resize、press、screenshot、console 實際操作本機 Worker；該次 console error 0。|
|自動無障礙|axe-core 檢查十個頁面的 WCAG 2/2.1 A、AA 自動規則通過；鍵盤焦點另以 Playwright 操作。尚未執行人工讀屏測試。|
|逐鍵反應|5,000 字自訂文章、60 次事件、0 個私人 API 請求。捕捉 keydown 到輸入 DOM 更新的 最終 p95 為 1.0 ms；非端到端螢幕繪製延遲。|

[瀏覽器截圖目錄](../artifacts/screenshots/) · [逐鍵量測 JSON](../artifacts/keyboard-latency.json)

製作過程修正了考試鍵盤字根提示、品牌連結的可見文字與名稱、少見輔形缺字、字型內嵌與正式 CSP 不相容，以及 Cloudflare 將 /index.html 轉址後無法離線重新載入。最新完整矩陣針對修正後的部署產物執行。

## 模擬與待驗

- Google 使用本機產生的 RSA 測試金鑰與模擬 Google 端點。Notion 測試涵蓋限流、游標、去重、重試、衝突與刪除判定。瀏覽器以虛構帳號驗證同意後同步與私人 IndexedDB 密文。
- 實際本機 Worker 對訪客的私人 API 回傳 401 與 no-store。正式 Google 登入、Notion 工作區寫入、Cloudflare 正式部署、Ubuntu 26.04 與遠端 CI 尚未執行。沒有使用真實對話或真實憑證。

## 雙向交接與本機提交節點

node --test tests/handoff.test.mjs 實測通過 1 項，確認根目錄兩份指引內容相同，且兩個代理均能讀取規劃、交接、實測、需求與工具清單。上述 17 項產品測試外，目前 Node 測試共 18 項。

## 最終驗收節點

- 在專案忽略的 .cache/install-check 空目錄僅放 package.json、鎖檔與 .npmrc，實際執行 npm ci --ignore-scripts 安裝 203 個套件，npm ls --depth=0 與鎖定的頂層版本相符。
- 再跑 data:rebuild、data:check 後，git diff --exit-code -- data 成功。TypeScript、ESLint、18/18 Node 測試與最終 21/21 瀏覽器測試全數通過。最終瀏覽器套件涵蓋暫停回看已答題目及測驗中立部位提示。
- npm run deploy:check 成功。Wrangler 可辨識 ASSETS 與 SYNC 綁定，Worker dry run 顯示 gzip 7.31 KiB。本次僅在本機執行。
- npm run security 掃描候選提交檔及 dist，未命中所列金鑰格式、伺服器機密名稱或測試私密標記。第一次最終網路稽核遇 DNS/端點錯誤，重試 npm audit --audit-level=moderate 成功，回報 0 vulnerabilities。git ls-remote origin 重試成功且無 refs。
- 已保留 12 張以公開或虛構內容產生的截圖。四個指定桌面尺寸與最小高度的辨形測驗均通過。最後獨立 CLI 操作在 8787 本機 Worker 實測 console 0 errors、0 warnings。

可追溯產品基線為 9ad2eba，之後的交接提交僅更新文件。

## 2026-12-05 · Claude Code 接手核對與文章中文輸入法模式

接手時 develop 位於 ef3d626，工作樹乾淨，與 Codex 交接紀錄相符。平台同為 Windows 11、Node 24.22.1、npm 11.19.1、Chrome 157.0.8103.78。

|命令／項目|實際結果|
|---|---|
|npm ls --depth=0|16 個頂層套件與鎖定版本相符。|
|npm run data:check|387 課、4 階段 13/36/15/323、4,982 題號、90 輔形、4,808/4,808 核心字有碼、656 字異碼；無頻率字仍為偺、綞、鄹。|
|npm test（接手時）|18/18 通過。|
|npm run e2e（未設瀏覽器通道）|20 失敗、1 通過。原因是 Playwright 自帶 chromium_headless_shell-1255 未下載，非程式錯誤。|
|CANGJIE_BROWSER_CHANNEL=chrome npm run e2e（接手時）|21/21 通過，Codex 的瀏覽器驗收屬實。|
|需求核對|REQUIREMENTS 第 8 節「文章練習可另外支援實際中文輸入法模式」原本沒有實作，於 e3895df 補上。|
|npm test（e3895df 後）|19/19 通過，新增中文輸入法作答驗證正反例：只限 article、input 為空、typed 單一字元、正誤一致。|
|npm run lint、tsc --noEmit、npm run build|通過。|
|CANGJIE_BROWSER_CHANNEL=chrome npm run e2e（e3895df 後）|22/22 通過。新測試以 CDP Input.imeSetComposition 與 Input.insertText 模擬組字及送出：組字中不判定、一次送出「明天」兩字、全形標點略過、英文字母提示、Esc 暫停、重整後接續、75% 結果儲存、設定頁同步切換，pageerror 0。|
|逐鍵反應|5,000 字自訂文章、60 次事件、私人 API 請求 0，p95 1.3 ms（keydown 到輸入 DOM 更新）。|
|npm run deploy:check|Wrangler dry run 成功，gzip 7.36 KiB，ASSETS 與 SYNC 綁定可辨識。僅本機。|
|npm run security、npm run audit|未命中金鑰或私密標記；0 vulnerabilities。|

新增截圖 [article-ime-1366x650.png](../artifacts/screenshots/article-ime-1366x650.png)。CDP 模擬能驗證瀏覽器組字事件流程，但不等同在實體倉頡輸入法上手動操作；Windows 微軟倉頡、macOS 與 Linux 的 fcitx/ibus 實機輸入尚未測試。Ubuntu、遠端 CI 與正式雲端整合仍未執行。

## 2026-12-06 · 介面改版與彩色拆字首版（Claude Code）

平台：Windows 11、Node 24.22.1、npm 11.19.1、Chrome 157.0.8103.78。產品提交 6681055（develop）。全部為實跑，未使用模擬替代。

|命令／項目|實際結果|
|---|---|
|npm run data:check|通過。387 課、4,982 題號、90 輔形、4,808/4,808 核心字；彩色拆字 reviewed 昌明休困語臼、pending 埂。|
|npm test|25/25 通過，新增 6 項：資料校對規則、昌 AA 兩碼與退格、錯誤前綴不移動、困 XWD 異碼前綴、語的省略筆畫、拆字欄位不得進入題目事件。|
|npm run lint、npm run build|通過（含 tsc --noEmit）。|
|CANGJIE_BROWSER_CHANNEL=chrome npm run e2e|29/29 通過。Playwright 自行啟動本機 Wrangler（4180），完整套件在 Worker 上執行，不需前端替代驗證。|
|新瀏覽器測試|昌：① ② 與上下日同色、輸入 A 後第二碼加框、Backspace 回第一碼、Z 前綴無任何部位或鍵盤高亮、AA 仍等空白鍵送出。困輸入 X 標為異碼。埂與林降級為單色字與「提示 GMLK／DD」。上一題列與本題提示分開。Esc 暫停、Enter 續作。結果頁 80%、1 星、作答速度、錯題（1）、下一步與再練一次。考試：六題皆無拆字、取碼格標籤與提示，按 ? 無效，鍵盤無字根且無建議鍵。練習：第三階段新學者預設不顯示，? 可開關。|
|四種尺寸 100% 縮放|1920×1080、1600×900、1366×650、1280×600：題目列、拆字圖、取碼格、上一題列與虛擬鍵盤同時完整在視窗內，無水平溢出，scrollHeight 不超過視窗高度，visualViewport.scale = 1，console error 0。1366×650 另驗深色、護眼主題的部位色仍可區分且圖格同色。|
|既有測試調整|首頁斷言改為新課程索引（繼續學習與四列階段在首屏、中級 32 個頻段組只展開一組、自訂文章入口直達）；多碼測試改讀 .code-hint 的文字提示。舊首頁的「氵」字型探測隨展示區移除，罕用字形補字仍由原「停用本機中文字型」測試涵蓋。|
|自動無障礙|axe-core 十個頁面 WCAG 2/2.1 A、AA 自動規則通過（含新首頁、課程與練習）。|
|逐鍵反應|5,000 字自訂文章 60 次事件，p95 1.2 ms，私人 API 請求 0。|
|npm run deploy:check|Wrangler dry run 成功，gzip 7.36 KiB，ASSETS 與 SYNC 綁定可辨識。僅本機。|
|npm run security、npm run audit|掃描 135 個儲存庫路徑與 124 個建置資產無命中；0 vulnerabilities。|

截圖：[首頁](../artifacts/screenshots/home.png)、[中級頻段](../artifacts/screenshots/courses-bands.png)、[分割教學頁](../artifacts/screenshots/lesson-division.png)、[昌第二碼](../artifacts/screenshots/decomposition-chang-second.png)、[練習 1280×600](../artifacts/screenshots/practice-decomposition-1280x600.png)、[1366×650](../artifacts/screenshots/practice-decomposition-1366x650.png)、[1600×900](../artifacts/screenshots/practice-decomposition-1600x900.png)、[1920×1080](../artifacts/screenshots/practice-decomposition-1920x1080.png)、[深色](../artifacts/screenshots/practice-decomposition-dark.png)、[護眼](../artifacts/screenshots/practice-decomposition-paper.png)、[結果頁](../artifacts/screenshots/results-1366x650.png)、[拆字審閱](../artifacts/screenshots/decomposition-review.png)。

未驗證：拆字著色尚無教師或使用者人工複核；埂未著色；人工讀屏、實體倉頡輸入法、Ubuntu、遠端 CI、正式 Google／Notion／Cloudflare 仍未執行。

## 2026-12-06 · 視覺改版 Checkpoint B（feat/visual-refresh）

|命令／項目|實際結果|
|---|---|
|npm run build（改版前基準）|成功，離線快取 122 項。|
|基準截圖（playwright-cli，`artifacts/screenshots/redesign/capture.sh before`）|實跑。6 頁（首頁、課程、教學、練習、結果、設定）× 3 主題（淺色、深色、護眼）× 5 尺寸（1280×600、1366×650、1600×900、1920×1080、390×844），共 90 張；練習頁完成 root-1-1 取得結果頁。|
|兩組設計 token 預覽（僅首頁與練習頁，1366×650，淺色與深色）|實跑。以 `adoptedStyleSheets` 注入（Worker CSP 擋住 inline style），computed 色值已核對。未接入應用程式原始碼。|
|WCAG 對比（token 計算）|內文、次要文字、成功、錯誤、部位色均達 AA 4.5:1（部位色於淺色表面 4.6:1 以上）。part-omit 約 2.5–2.9:1，僅作中性省略筆畫，必須配文字標示。|
|單元、Lint、瀏覽器全套|未執行（本節點只做截圖與預覽，尚無程式變更）。|
|截圖路徑|`artifacts/screenshots/redesign/before/`（90 張）；`artifacts/screenshots/redesign/directions/`（precise、warm-game 的淺色與深色首頁、練習，共 8 張，另有兩份 CSS token）。|

## 2026-12-06 · 視覺改版方向預覽 v2（feat/visual-refresh）

更正：上一節「部位色均達 AA 4.5:1」為錯誤紀錄。前一輪只核對文字對比，部位色未在表面上實算；B 淺色 `#9a6b00` 實為 4.24:1，另有數色未達標。以下為本輪修正後的結果。

|命令／項目|實際結果|
|---|---|
|node artifacts/screenshots/redesign/directions-v2/contrast.mjs|實跑，讀取 tokens-precise.css、tokens-warm.css 的實際色值。淺色、深色、護眼三主題；部位色對 bg、surface、soft 三種表面全數 ≥ 4.5:1，並列於 contrast-report.txt。|
|強調色與部位色色相差|精準：最小 31°～39°；溫暖：最小 20°～23°。|
|文字對比|內文、次要文字、成功、錯誤、強調色上的文字，六組主題全部 ≥ 4.5:1。|
|warm 強調色 `#f7c600` 對白底|約 1.6:1。強調色只作為填色搭配深色字（10:1 以上），不作為淺色底上的線或文字。當前字以黃金底色塊標示，非文字對比以填色本身區分。|
|bash render.sh（以 adoptedStyleSheets 注入 tokens、structure、feel）|實跑，兩方向 × 淺色、深色 × 首頁、練習（昌）、結果，共 12 張，1366×650。|
|1366×650 練習頁版面|實測：內容底緣 502 px，鍵盤上緣 512 px，scrollHeight 650，無捲軸。|
|題目字大小|computed 96px。上一輪 `--size-glyph` 未生效的原因：`.character-row > span` 以 `font` 簡寫自行設定 clamp(1.7rem, 3.3vw, 3rem)，覆寫了父層 `.character-row` 的 font-size。v2 改為直接對 `.character-row > span` 設定。|
|拆字圖大小|66px → 132px（2 倍）；與 ①② 取碼格同列，上緣較「輸入碼」列高約 8 px，未完全對齊。|
|首頁|首頁去框、去黑線、去「→」與中點小標、鍵帽平常隱藏。課程索引標題底線仍為粗線，未處理。|
|tabular-nums|CSS 已設定 font-variant-numeric: tabular-nums 並改用內文字型；Noto Sans TC 是否實際提供 tnum 未驗證。|
|連對數（warm）|預覽假資料，由 preview.js 插入 `連對 4`，應用程式目前沒有連對計數。|
|未實作|`?` 快捷鍵說明面板；未實際操作 `?`，也未驗證其他快捷鍵行為。|
|未執行|npm run lint、npm test、Playwright 全套。本輪只改預覽 CSS，未改應用程式原始碼。|

截圖：`artifacts/screenshots/redesign/directions-v2/`（precise-*、warm-* 各 light／dark 的 home、practice-decomposition、result）。

## 2026-12-13 · 課程骨架對齊練習簿（Claude Code，雲端 Linux）

分支 `claude/project-thread-q140su`，基於 `feat/visual-refresh` 03f9a47。Node 22.23.5（低於 .nvmrc 的 24，Windows 未重測）。

|命令|實際結果|
|---|---|
|npm run data:check|通過。343 課：31／133／30／149（中級 110＋延伸 39），4,808 字覆蓋，90 個手冊輔形題全數保留。|
|npm test|25/25 通過。|
|npm run lint、npx tsc --noEmit|通過。|
|npm run build|通過。|
|npx playwright test（Chromium 1243，以 executablePath 指向預裝瀏覽器，本機 Wrangler 4180 埠）|29/29 通過；易變的三項（handbook、decomposition、privacy）連跑三次皆過。|
|npm run security|通過。|
|未執行|npm run audit、deploy:check（雲端網路擋 workers.cloudflare.com）、Windows 與實體輸入法實測。|
## 2026-12-15 · 概念原型（Claude Code，Linux 雲端容器）

|類別|內容|
|---|---|
|實跑|Playwright Chromium（容器內建）1366×650 與 390×844：首頁、練習（正確、錯鍵、Space 送出）、結果、字根地圖、查碼、指南截圖，無 console／page error。自動連打三回合全對：獨立答對 6→12，首頁顯示已會 2／24，第 2 站解鎖。深色模式截圖。|
|代理評審|設計師代理以 Playwright 實操淺色、深色、720px；無障礙代理以手算對比（±0.05），未實機跑讀屏。|
|未執行|npm run data:check、npm test、lint、e2e：應用程式原始碼與 data/ 未改。Windows、Safari、實體輸入法、螢幕閱讀器未測。|

## 2026-12-15 · 練習頁錯鍵說明與首頁（Claude Code，Linux 雲端容器，Node 22.23.5，Chromium 1243）

|類別|內容|
|---|---|
|實跑|data:check 通過；npm test 25/25；tsc、eslint 通過；npm run build 通過；Playwright 32 項中 31 通過（含新增 2 項：錯鍵說明與測驗隔離、中文輸入法提醒）。|
|失敗|navigation「文章分類、混合字元與自訂文章中斷後復原」在未改動的基線同樣失敗（找不到「練習已暫停」），與本次變更無關，待查。|
|備註|容器的 Node 為 22（.nvmrc 要求 24）；Playwright 以暫時設定指定 /opt/pw-browsers 的 Chromium，未提交。Windows、實體輸入法未測。|

## 2026-12-15 · 五階提示階梯（Claude Code，Linux 雲端容器，Node 22.23.5，Chromium 1243）

|類別|內容|
|---|---|
|實跑|tsc、eslint 通過；npm test 27/27（新增提示階層與紀錄驗證 2 項）；build 通過；Playwright 32/32 全數通過（前一輪失敗的文章復原測試本輪通過，未改動相關程式，原因未查明）。截圖已依新介面重產。|
|未執行|Windows 本機、實體輸入法、螢幕閱讀器。Ubuntu／Windows 以 PR 的 GitHub Actions 為準。|

## 2026-12-15 · 文章復原測試時好時壞的原因（Claude Code，Linux 雲端容器，Node 22.23.5，Chromium 1243）

|類別|內容|
|---|---|
|原因|PR 2 的 Ubuntu CI 在「文章分類、混合字元與自訂文章中斷後復原」失敗。畫面先更新、答案稍後才寫入 IndexedDB；測試按 Esc 後立刻 reload，未提交的寫入交易被中止，重開後回到第 1 字「明」。基線同樣會發生，與本 PR 的功能變更無關。|
|修正|測試在 reload 前先確認「練習已暫停」出現，並等 IndexedDB responses 存到 1 筆答案。應用程式未改。|
|實跑|修正前：全套連跑 3 次有 1 次失敗、單項連跑 12 次 4–5 次失敗。修正後：Playwright 全套 32 項連跑 4 次共 128/128 通過；npm test 27/27；eslint 通過。|
|未執行|Windows 本機、實體輸入法。Ubuntu 以 PR 的 GitHub Actions 為準。|

## 2026-12-19 · 簡化練習頁提示與加大鍵盤（Claude Code，Linux 雲端容器，Chromium 1243，分支 claude/project-thread-60jzzh）

|類別|內容|
|---|---|
|變更|字碼提示預設改為關閉（`hints: off`）；移除「輸入碼／目前第 N 碼」顯示（改為螢幕閱讀器專用）；初階（stage ≤ 2）或需加強的題目自動顯示鍵盤；鍵盤依容器寬度與視窗高度加大且不超出；介紹頁彩色字根只在滑鼠移上或鍵盤聚焦時顯示中文與英文碼。|
|實跑|tsc、eslint、npm test 通過；Playwright 32/32 通過（測試改用 localStorage 開啟 auto 提示來驗證提示階梯）。1366×650、1280×600、390×800 截圖目視確認鍵盤完整在視窗內。|
|未執行|Windows 本機、Ubuntu CI、實體輸入法。截圖 artifacts 未重產。|

## 2026-12-21 · 練習簿外觀與彩色例字氣泡（Claude Code，Linux 雲端容器，Chromium 1243，分支 claude/project-thread-60jzzh）

|類別|內容|
|---|---|
|實跑|build（含 tsc）、eslint、npm test 27/27、data:check、security、npm audit 通過；Playwright 32/32（課程頁新增氣泡隱藏與顯示的檢查）。1920×1080、1366×650、1280×600、390×800 量測鍵盤皆在視窗內。|
|過程失敗|淺藍底白字的空白鍵未通過對比檢查，改用 #1f5fae；加大鍵盤曾讓 1280×600 超出畫面，縮小按鍵高度後通過。|
|未執行|deploy:check 的 wrangler dry run、Windows 本機、實體輸入法、GitHub Actions。|

## 2026-12-19 · 修正多餘倉頡字碼（Claude Code，Linux 雲端容器，Node 22.23.5）

|類別|內容|
|---|---|
|實跑|`npm run data:check` 通過；`npm test` 27/27；`npx tsc --noEmit` 無錯誤。賺=bctxc、兼=txc、的=hapi。|
|模擬|dictionary.json 由現有檔案套用與 data-convert.py 相同的過濾，非完整重建。|
|未執行|data:rebuild（MOE 網域被容器網路擋下）、Playwright e2e、lint、build。|

## 2026-12-22 · 合併練習頁與字碼修正（Claude Code，Linux 雲端容器，Chromium 1243）

|類別|內容|
|---|---|
|實跑|合併後 build、eslint、npm test 27/27、data:check（核心多碼 258）、security、Playwright 32/32 通過。合併前 1ff880e 的 GitHub Actions 在 Ubuntu 與 Windows 皆通過。|
|未執行|data:rebuild 完整重建（MOE 網域未開放）、實體輸入法。|

## 2026-12-22 · 輸入格字根顯示修正（Claude Code，Linux 雲端容器，Chromium 1243）

|類別|內容|
|---|---|
|原因|輸入格以大寫字母查字根對照表（小寫鍵），一律顯示「＊」。先前測試只檢查螢幕閱讀器文字，未涵蓋。|
|實跑|修正並補測試後 build、eslint、npm test 27/27、Playwright 32/32 通過。線上預覽以 `vite build --base ./` 重建，在本機子路徑檢查課程、練習、查碼三頁。|

## 2026-12-22 · 去除 AI 味（Claude Code，Linux 雲端容器，Node 22.24）

|類別|內容|
|---|---|
|檢查|impeccable detect 掃描 src 與七個頁面（1366×768）為 0 項；問題由技能審查清單配合逐頁截圖人工找出。|
|實跑|build、eslint、npm test 27/27、data:check、security、Playwright 32/32 通過（含 axe 與四種視窗尺寸；以暫時設定檔指定容器內 Chromium，跑完已刪）。驗收截圖已重產。|
|測試調整|首頁入口文字、階段表連結、文章分類位置與私人專區分隔符號隨介面更新；首頁不再有進度條，移除該項斷言。|
|未執行|Windows 實機新細明體、`npm run audit`、`deploy:check`。|

## 2026-12-23 · 重寫練習短文（Claude Code，Linux 雲端容器）

|類別|內容|
|---|---|
|字碼|10 篇共 704 個漢字逐一比對 `data/dictionary.json`，全部有碼。|
|實跑|build、eslint、npm test 27/27、data:check、security、Playwright 32/32 通過。|
|未執行|Windows 實機、`npm run audit`、`deploy:check`。|

## 2026-12-25 · 練習簿樣式（Claude Code，Linux 雲端容器，Node 22.24）

|類別|內容|
|---|---|
|實跑|build、eslint、npm test 27/27、data:check、security 通過。Playwright 全套 32 項中 31 項通過；失敗的私人專區測試是文案比對，更新後單獨重跑通過（含 axe 與四種視窗尺寸；以暫時設定檔指定容器內 Chromium）。驗收截圖已重產。|
|人工檢視|1366×768 逐頁截圖，首頁另看 390×844、深色與護眼。|
|測試調整|首頁、課程清單、導覽與按鈕名稱的斷言隨介面更新。|
|未執行|Windows 實機、`npm run audit`、`deploy:check`。|

GitHub Actions 首跑時，Windows 的 1280×600 易混淆字形測驗高出 3px（603 > 600）。矮視窗的練習區改為 15px、行高 1.5 後，鍵盤底邊由 597px 降到 577px，Playwright 32/32 通過。

逐頁補齊後重跑：build、eslint、npm test 27/27、data:check、security、Playwright 32/32 通過。以有錯題與紀錄的狀態檢視 20 個桌面畫面與 8 個 390×844 畫面。

## 2026-12-25 · 雲端 Linux 容器（Claude Code）· 教師審查代理

- 實跑：`node scripts/lesson-audit.mjs divide- --rime <專案外的 Rime 碼表>`，30 課、114 題次，兩份碼表的碼差 0，部件標籤待查 6 處。
- 審查代理讀完 30 課，結果見 `docs/audits/2026-12-25-decomposition.md`。新代理檔當次尚未載入為可選代理，改由一般子代理讀取同一份定義執行。
- `data:check`、Node 27/27、lint 通過。
- 未執行：Playwright、build、security（沒有改動網站程式；security 需先有 dist）。

## 2026-12-25 · 雲端 Linux 容器（Claude Code）· 漢字分割修正

- 實跑：`data:check`、Node 27/27、lint、build、Playwright 32/32（本機 Wrangler；以專案外的暫時設定指定預裝 Chromium）、`lesson-audit` 含 Rime 比對 120 題次碼差 0。
- 審查代理第五輪後 30 課全部通過。測試重產的截圖沒有提交。
- 未執行：Windows 實機、真人教師複核。

## 2026-12-25 · 雲端 Linux 容器（Claude Code）· 彩色拆字擴充

- 實跑：`data:check`（918 組字加 6 手繪字，字碼全數在字典內）、Node 35/35、lint、build、security。
- Playwright 34 項（本機 Wrangler；以暫時設定指定預裝 Chromium，用後刪除）：合併後全套 33 項通過、1 項失敗。失敗的「多碼可修正」以隨機輔形題假設沒有彩色圖，改用未著色的「機」後重複 8 次通過；練習、手冊與拆字測試另重複 4 輪通過。
- 目視：918 字的圖面以總表逐一看過，修正約 50 字；漢字分割課另看淺色、深色、護眼三主題。
- 未執行：Windows 實機、`npm run audit`、`deploy:check`、真人教師複核。
