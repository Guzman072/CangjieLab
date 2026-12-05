# 雙向交接 · 2026-12-05

交接者 Codex。接手者 Claude Code 或 Codex。先讀根目錄 CLAUDE.md / AGENTS.md、PROJECT.md、TESTLOG.md 及完整需求。以 `git status --short --branch` 和 `git log -5 --oneline` 核對這份紀錄。

## 已完成

- main 的需求基線為 91f7067。開發分支 develop 已建立，工具基線為 9d4a902。本機目前保存完整教材、公開網站、私人 Worker 及瀏覽器測試。遠端 origin 為 Guzman072/CangjieLab，尚未推送。
- 387 課、90 個五代手冊輔形、4,808 個教育部常用字，資料檢查已通過。字頻缺值及校對限制見 DATA_SOURCES.md。
- Windows Chrome 對本機 Wrangler 已跑完 21 項瀏覽器驗收，包括四尺寸、字型、離線、鍵盤、備份、訪客權限及模擬擁有者流程。公開課程、私人加密儲存與同步程式已接通。
- 指定設計技能固定於 .agents/skills，套件在專案 node_modules。工具清單與重建方法見 TOOLS.md 和 DESIGN.md。

## 目前節點

交接規範 c248809、教材 9bdef7d、學習引擎 3021059、公開頁面 eed0899、私人服務 a925a21、瀏覽器與部署驗收 9ad2eba 已提交。產品程式與本機測試已完成。乾淨安裝、資料重建、18 項 Node 測試、21 項正式標頭環境下的瀏覽器測試、部署預檢與安全掃描均已驗收。已答題目可在暫停及結果畫面回顧。交接時沒有執行中的建置或外部同步。

## 下一步

1. 在 develop 執行 `git status --short --branch`、`git log -3 --oneline`。若工作樹乾淨且 HEAD 為本次交接提交，可以直接沿用此版本。README.md 有本機啟動方式。重驗採 `npm run data:check`、`npm test`、`npm run deploy:check`，再跑 `npm run e2e`。測試自行啟動 4180 本機 Worker。實測 Chrome 的設定見 TESTLOG.md。
2. 第一個外部動作是取得擁有者對公開 push 的同意。屆時先重跑 `npm run security`、`npm run audit`、`git ls-remote origin`，核對遠端仍可快轉，再依核准範圍推送。禁止強制推送或重寫歷史。在 GitHub Actions 的 Verify CangjieLab 查看 ubuntu-26.04、windows-2025，將實際 run URL 與結果記入 TESTLOG.md。
3. 擁有者在 Google 建立 Web OAuth 用戶端並設定回呼及允許的 sub；在私人 Notion 工作區設定五個 data source，將最小權限授予 internal connection；在 Cloudflare 免費帳戶授權部署與 Secrets。欄位、版本與順序見 DEPLOYMENT.md。登入工作階段中不要將憑證輸出到日誌或檔案。
4. 取得外部授權後，使用虛構資料執行真實 Google 登入、兩裝置 Notion 寫入與取回、限流重試、離線復線、私人題庫刪除及登出，核對正式站的 CSP、快取與訪客 401，再更新 PROJECT、HANDOFF、TESTLOG。

## 已知限制及外部狀態

Windows 的本機模擬無法證明正式 Google、Notion 或 Cloudflare 帳戶配置。核心字中「偺、綞、鄹」無本次語料的觀測值。教材定位已做碼表與來源對照，尚無外部教師逐形複核。Ubuntu 實際測試及遠端 CI run 待可用執行環境。

## 交接索引

本工作階段的本機預覽在 http://127.0.0.1:8787/ 。若服務已結束，於專案根目錄執行 `npm run build` 後執行 `npm run worker`。最終文件提交包含 PROJECT.md、STATE.md、LOG.md、TESTLOG.md 及本文件。執行 `git rev-parse --short HEAD` 即得包含交接文件的當前版本；9ad2eba 為已驗收產品基線。
