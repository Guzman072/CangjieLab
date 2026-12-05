# CangjieLab · Codex 與 Claude Code 共用開發規範

## 接手的第一步

在 D:\Projects 下工作時先讀全域 D:\Agent_Toolkit\AGENTS.md 與其硬性規則，再讀本專案規範。其他位置使用本專案文件。CLAUDE.md 和 AGENTS.md 的內容應保持相同，修改時一併更新。

1. 優先讀 [PROJECT.md](PROJECT.md)、[docs/HANDOFF.md](docs/HANDOFF.md)、[docs/TESTLOG.md](docs/TESTLOG.md)，掌握階段、當前工作、實測證據及精確下一步。
2. 承接 [完整原始需求及追加要求](docs/REQUIREMENTS.md)。以 [架構](docs/ARCHITECTURE.md)、[系統事實](docs/SYSTEM.md)、[現況](docs/STATE.md) 與 [資料來源](docs/DATA_SOURCES.md) 核對事實。無需由使用者轉貼先前對話。
3. 執行 `git status --short --branch`、`git log -5 --oneline --decorate`、`git remote -v`。核對工作樹與交接節點後，接續第一項未完成工作。保留未提交工作。不得重新初始化、建立巢狀專案、重做已驗收功能或任意更換已確認的技術架構。
4. 檢查 [工具與版本](docs/TOOLS.md) 和 [設計技能及字型](docs/DESIGN.md)。現有 node_modules 可先執行 `npm ls --depth=0`；乾淨環境使用 .nvmrc 的 Node 及 `npm ci --ignore-scripts`。日常開發由 `npm run dev` 啟動。瀏覽器測試若未下載 Playwright 自帶瀏覽器，設定 `CANGJIE_BROWSER_CHANNEL=chrome` 使用本機 Chrome，或先執行 `npx playwright install chromium`。部署及私人服務設定見 [部署文件](docs/DEPLOYMENT.md)。

## 開發與驗收

- 台灣繁體中文、第五代倉頡。公開課程與字典採經驗證的資料；新增輔形或拆字理由須查對教材來源。以穩定題號區分主根、輔形、部位與整字；變更後執行 `npm run data:check`。
- React、TypeScript、Vite、IndexedDB、Google OIDC、Notion、Cloudflare Workers 與 Static Assets。共用一份跨平台程式碼與版本鎖。不得把個人絕對路徑或 WSL 依賴寫進執行指令。
- 逐字判定不可等待儲存或網路。練習即時回饋；測驗隱藏答案。維持鍵盤全程操作、三主題及 100% 縮放下的小視窗可用性。
- Google 允許名單及私人 API 在後端驗證。真實私人對話、金鑰、憑證與題庫禁止提交或進入公開資源。開發測試使用虛構資料。發布前檢查授權、安全與依賴。
- 開發限專案授權範圍。使用者已授權合理的專案區域依賴與本機 commit。不可擅自付費、提升權限、覆寫其他工作或公開推送。正式 push 必須取得使用者同意。
- 測試以 [TESTLOG](docs/TESTLOG.md) 分列實跑、模擬、失敗及未執行。僅有 CI 設定或 dry run 時，不能宣稱 Ubuntu 或正式雲端整合已驗證。

## 雙向交接

每完成一個 Phase 或重要工作節點，當下更新 PROJECT.md 的階段狀態、docs/HANDOFF.md 的「已完成／進行中／下一步」及 docs/TESTLOG.md 的指令、平台與結果。同步更新 docs/STATE.md 交接入口及必要的 docs/LOG.md 紀錄。交接者可為 Codex 或 Claude Code，接手者依最新文件與 Git 現況續作。

交接應寫出當前分支、最近可確認的 commit、未提交檔案範圍、外部授權、未測項目、已知問題、下一步指令與預期結果。若偵測到額度、上下文或資源即將不足，先完成可安全儲存的小節點，保存工作樹、查詢 Git 狀態，更新上述三份文件；把仍在執行的工作及恢復方式寫清楚。可安全提交時建立本機 commit。切換代理時不需要推送。
