# CangjieLab 倉頡學習室

免費的台灣繁體中文第五代倉頡學習網站。從日月金木的鍵位開始，逐步練習輔助字形、漢字分割與教育部 4,808 個常用字。公開課程、文章、查碼和錯題複習可直接使用，進度存在目前瀏覽器。

## 在 Windows 或 Ubuntu 執行

使用 Node.js 24.22.1、npm 11，從專案根目錄執行。公開教材隨專案提供，平常開發不需要 Python 或雲端帳號。

```sh
npm ci --ignore-scripts
npm run dev
```

開啟終端機列出的本機網址。要在本機體驗正式建置、離線快取及同源私人 API，執行以下指令。

```sh
npm run build
npm run worker
```

Wrangler 預設網址為 http://127.0.0.1:8787/。Google、Notion 或部署憑證由擁有者在自己的環境設定。開發模式的 Vite 亦可將 /api 轉送到同時執行的本機 Worker。[部署說明](docs/DEPLOYMENT.md)

## 學習操作

- 首頁可接續下一課，或從課程總覽自由跳課。先讀原創說明與圖解，再進入練習或測驗。
- **Enter** 開始、接續練習或進入下一課。字根與單鍵輔形直接按字母，整字與字首、字身部位題以空白鍵送出。**Backspace** 修改尚未送出的碼。
- **Esc** 暫停，**?** 切換練習提示，**[** 切換鍵盤。測驗完成後可看錯題與正確碼。
- 文章依原文順序取碼，自訂文章可略過標點、英數及未知字。文章練習可改用系統的中文輸入法逐字送出，於練習開始畫面或設定頁切換。查碼可輸入漢字或完整字碼；不同取碼題用獨立識別追蹤。
- 設定提供三種主題、提示偏好及 JSON 備份。清除瀏覽器網站資料前，先下載備份。

|教材|規模|
|---|---:|
|基礎字根|13 課|
|輔助字形|36 課（90 個手冊輔形）|
|漢字分割|15 課|
|中級常用字|323 課|
|第五代查碼字典|13,062 字|
|公開文章|5 類、10 篇原創短文|

## 資料與維護

```sh
npm run data:check
npm run lint
npm test
npm run build
npm exec -- playwright install chromium
npm run e2e
npm run security
npm run audit
npm run deploy:check
```

瀏覽器實測採 Playwright Test；命令列互動驗證可用 `npm run browser -- open http://127.0.0.1:8787/ --browser chrome`。Windows 有已安裝的 Google Chrome 時，可先在 PowerShell 設定 `$env:CANGJIE_BROWSER_CHANNEL='chrome'` 再執行 e2e。Linux CI 在測試機安裝 Chromium 及系統依賴。資料重建 `npm run data:rebuild` 使用已鎖定指紋的上游來源與 Python 3 標準函式庫，Windows 使用 py -3，Ubuntu 使用 python3。

資料來源、修改方式及第三方授權見[資料說明](docs/DATA_SOURCES.md)。部署會在 /NOTICES.txt 提供碼表與執行期套件授權。完整驗收、限制與未實連的服務請參閱[測試紀錄](docs/TESTLOG.md)、[專案現況](PROJECT.md)與[交接](docs/HANDOFF.md)。
