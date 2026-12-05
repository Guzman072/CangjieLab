# 雙向交接 · 2026-12-05（Claude Code）

交接者 Claude Code，接手者 Codex 或 Claude Code。先讀根目錄 CLAUDE.md / AGENTS.md、PROJECT.md、TESTLOG.md 及完整需求，再以 `git status --short --branch`、`git log -5 --oneline` 核對本紀錄。

## 已完成

- 需求基線位於 main 的 91f7067；開發分支為 develop。遠端 origin 為 Guzman072/CangjieLab，尚未推送，ls-remote 無 refs。
- Codex 已完成 Phase 0～12 的本機部分：387 課、90 個五代手冊輔形、4,808 個教育部常用字、文章、查碼、錯題、統計、備份、Google OIDC 與 Notion 同步（僅模擬）、私人語料與加密保存、Workers 部署設定。產品基線為 9ad2eba。
- Claude Code 接手後重跑全部本機驗證，結果與 Codex 紀錄一致；詳見 TESTLOG 最後一節。
- e3895df 補上需求第 8 節的文章中文輸入法模式。可在文章開始畫面或設定頁切換「字母取碼／中文輸入法」，偏好存放於 localStorage 的 articleInput。作答契約新增選用欄位 typed，由 learning.ts 的 validEvent 統一驗證，Worker、備份與 Notion 共用。
- 本機驗收：Node 19/19、Playwright 22/22（Chrome 通道）、lint、build、deploy dry run、security、audit 全部通過。

## 目前節點

- 分支 develop。產品提交 e3895df，其後為本次文件交接提交；以 `git log -3 --oneline` 確認。
- 未提交檔案：無。各檔案的 `*.bak_before_*` 備份已由 .gitignore 排除，只留在本機。
- 交接時沒有執行中的建置、伺服器或外部同步。

## 下一步

1. 重驗：`npm run data:check`、`npm test`、`npm run deploy:check`、`CANGJIE_BROWSER_CHANNEL=chrome npm run e2e`。若改用 Playwright 自帶瀏覽器，先執行 `npx playwright install chromium`。預期結果為 19/19、22/22。
2. 需要使用者本人在場的第一個外部動作是同意公開 push。取得同意後，重跑 `npm run security`、`npm run audit`、`git ls-remote origin`，確認可快轉再推送 main 與 develop；禁止強制推送。之後查看 GitHub Actions 的「Verify CangjieLab」在 ubuntu-26.04 與 windows-2025 的結果，將 run URL 寫入 TESTLOG。
3. 擁有者依 DEPLOYMENT.md 建立 Google Web OAuth 用戶端與允許的 sub、在私人 Notion 設定五個 data source 並授權 internal connection、在 Cloudflare 免費帳戶設定 Secrets 與部署。憑證不得進入日誌、檔案或提交。
4. 取得授權後，以虛構資料實測真實 Google 登入、兩裝置 Notion 寫入與取回、限流重試、離線復線、私人題庫刪除、登出，再檢查正式站的 CSP、快取與訪客 401，並更新 PROJECT、HANDOFF、TESTLOG。
5. 可選的本機補強（不需外部授權）：在實體倉頡輸入法（Windows 微軟倉頡等）上手動操作一次文章中文輸入法模式，並將結果記入 TESTLOG；人工讀屏測試也尚未執行。

## 已知限制及外部狀態

本機模擬無法證明正式 Google、Notion 或 Cloudflare 配置。核心字「偺、綞、鄹」在本次字頻語料中沒有觀測值。輔形定位已對照手冊及碼表，尚無外部教師逐形複核。中文輸入法模式以 CDP 模擬組字事件驗證，尚未在實體輸入法上操作。Ubuntu 實測與遠端 CI 需要推送後才能執行。

## 交接索引

本機預覽：先執行 `npm run build`，再執行 `npm run worker`，開啟 http://127.0.0.1:8787/ 。測試會自行在 4180 埠啟動 Worker。
