# 驗證紀錄

環境盤點：Windows PowerShell、Node.js 24.22.1、npm 11.19.1、Git 2.43.0.windows.1。工作樹原為空目錄。git ls-remote 回傳成功且無 refs。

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
