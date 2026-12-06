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
