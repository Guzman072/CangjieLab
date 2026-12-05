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
|逐鍵反應|5,000 字自訂文章、60 次事件、0 個私人 API 請求。捕捉 keydown 到輸入 DOM 更新的 p95 約 0.8 ms；非端到端螢幕繪製延遲。|

[瀏覽器截圖目錄](../artifacts/screenshots/) · [逐鍵量測 JSON](../artifacts/keyboard-latency.json)

製作過程修正了考試鍵盤字根提示、品牌連結的可見文字與名稱、少見輔形缺字、字型內嵌與正式 CSP 不相容，以及 Cloudflare 將 /index.html 轉址後無法離線重新載入。最新完整矩陣針對修正後的部署產物執行。

## 模擬與待驗

- Google 使用本機產生的 RSA 測試金鑰與模擬 Google 端點。Notion 測試涵蓋限流、游標、去重、重試、衝突與刪除判定。瀏覽器以虛構帳號驗證同意後同步與私人 IndexedDB 密文。
- 實際本機 Worker 對訪客的私人 API 回傳 401 與 no-store。正式 Google 登入、Notion 工作區寫入、Cloudflare 正式部署、Ubuntu 26.04 與遠端 CI 尚未執行。沒有使用真實對話或真實憑證。
