# 雙向交接 · 2026-12-05

交接者 Codex。接手者 Claude Code 或 Codex。先讀根目錄 CLAUDE.md / AGENTS.md、PROJECT.md、TESTLOG.md 及完整需求。以 `git status --short --branch` 和 `git log -5 --oneline` 核對這份紀錄。

## 已完成

- main 的需求基線為 91f7067。開發分支 develop 已建立，工具基線為 9d4a902。本機目前保存完整教材、公開網站、私人 Worker 及瀏覽器測試。遠端 origin 為 Guzman072/CangjieLab，尚未推送。
- 387 課、90 個五代手冊輔形、4,808 個教育部常用字，資料檢查已通過。字頻缺值及校對限制見 DATA_SOURCES.md。
- Windows Chrome 對本機 Wrangler 已跑完 21 項瀏覽器驗收，包括四尺寸、字型、離線、鍵盤、備份、訪客權限及模擬擁有者流程。公開課程、私人加密儲存與同步程式已接通。
- 指定設計技能固定於 .agents/skills，套件在專案 node_modules。工具清單與重建方法見 TOOLS.md 和 DESIGN.md。

## 進行中

正在完成乾淨安裝、最終資料重建、資安掃描、Wrangler dry run 與分組本機 commit。尚未提交的檔案包含網站、教材、Worker、測試及證據，勿重新建立任何一項。

## 下一步

1. 依 TESTLOG.md 核對最終驗收，依序跑 `npm run data:check`、`npm run lint`、`npm test`、`npm run deploy:check`、`npm run security`、`npm run audit`。失敗先記錄錯誤與影響，修復後重跑。
2. Windows 已有 Chrome 可在 PowerShell 執行 `$env:CANGJIE_BROWSER_CHANNEL='chrome'` 及 `npm run e2e`。建置與 e2e 須依序執行，新資源不可在測試中途被重建。測試自行啟動 4180 本機 Worker。
3. 補上最終 commit 與工作樹狀態。得到明確同意後才能推送。推送後檢查 verify 工作流程的 ubuntu-26.04、windows-2025 兩個工作，將實際 run URL 與結論寫入 TESTLOG.md。
4. 擁有者授權後，照 DEPLOYMENT.md 設定 Google 回呼、穩定 sub、Worker Secrets、Notion 五個 data source ID 與 Cloudflare 部署。用虛構紀錄做跨兩裝置登入、同步、刪除與登出驗收，不將私人截圖放進公開 Git。

## 已知限制及外部狀態

Windows 的本機模擬無法證明正式 Google、Notion 或 Cloudflare 帳戶配置。核心字中「偺、綞、鄹」無本次語料的觀測值。教材定位已做碼表與來源對照，尚無外部教師逐形複核。Ubuntu 實際測試及遠端 CI run 待可用執行環境。
