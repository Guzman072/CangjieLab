# 部署及憑證設定

公開課程與字典可單獨運作。部署目標為 Cloudflare Workers Free、Static Assets 與 SQLite Durable Object。設定檔在 wrangler.jsonc，Cloudflare 會將 /api/* 優先交給 Worker，其他路徑由靜態資源服務。[Static Assets](https://developers.cloudflare.com/workers/static-assets/) [SQLite Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)

## 本機開發及預檢

Windows PowerShell 與 Ubuntu 皆使用專案根目錄的 npm scripts。

```sh
npm ci
npm run build
npm run worker
```

開啟 Wrangler 終端顯示的本機位址即可使用整個網站。另開終端執行 `npm run dev` 可使用 Vite 熱更新，其 /api 代理到 127.0.0.1:8787。測試真實登入時，請固定使用一個 localhost 主機名、連接埠與通訊協定，並確認瀏覽器允許 localhost 的 Secure Cookie。公開部署使用 HTTPS。離線模擬與憑證設定互相獨立。

```sh
npm test
npm run lint
npm run deploy:check
```

dry run 可驗證 Worker 打包、綁定與靜態資源清單。正式部署需已驗證的 Cloudflare 帳號，且應由擁有者確認免費方案及公開網域。

## Google 與 Worker Secrets

1. 在 Google Cloud 建立或選擇專案，設定 OAuth 同意畫面及 Web 應用程式憑證。若使用測試發布狀態，把擁有者加入測試使用者。加入精確回呼位址 `https://你的網域/api/auth/callback` 與實際使用的 localhost 開發回呼，並記下 OAuth client ID。[Google OIDC 設定](https://developers.google.com/identity/openid-connect/openid-connect)
2. 取得該 Google 帳號 OIDC 的穩定 `sub`。可在 Google 的 OAuth 2.0 Playground 授權基本 OpenID 範圍，以同一 Google 帳號呼叫官方 userinfo 端點並讀取 `sub`。授權資料只交給 Google 或自己的部署環境。[Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground/) [Google Discovery](https://accounts.google.com/.well-known/openid-configuration)
3. 在 Cloudflare Worker 的 Variables and Secrets 設定下列名稱。可使用專案內的 `npm exec -- wrangler secret put 名稱` 互動輸入。SESSION_SECRET 使用密碼管理器或密碼學安全隨機來源產生，至少 32 個高熵字元。更換此值前請先匯出私人題庫；更換後重新登入、還原本機明文備份或從已同步的 Notion 資料重建。
4. 本機可用框架支援的未追蹤 .dev.vars，欄位名稱見 .env.example。公開儲存庫只含空白範例，任何秘密皆應透過各平台自己的機密管理方式傳入。[Cloudflare Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

|變數名稱|值|
|---|---|
|APP_ORIGIN|實際對外的 origin，含協定與開發用連接埠，結尾不加斜線|
|GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET|Web 應用程式憑證|
|OWNER_GOOGLE_SUB|擁有者的 Google OIDC sub|
|SESSION_SECRET|伺服器簽章根金鑰|
|NOTION_TOKEN|私有 Notion internal connection 的 token|

## Notion 五個資料來源

在擁有者的私人頁面建立五個獨立的資料庫。每個庫建立資料來源，使用相同三個欄位，名稱和型別必須精確相符。將標題欄命名為 `Name`（title），新增 `At`（number，事件的 Unix 毫秒）、`Body`（rich text，JSON 資料）。內部連線只需要這五個資料來源的讀取、新增與更新內容權限。在每個資料庫選單加入這個連線。

|Worker 設定|資料庫|用途|
|---|---|---|
|NOTION_PROGRESS|課程進度|每堂測驗的答對數、題數與課程識別，可依課程分組|
|NOTION_SESSIONS|練習紀錄|完整練習與測驗事件|
|NOTION_MISTAKES|錯字收藏|各次練習的錯字摘要與手動收藏事件；瀏覽器依完整事件重算連續答對次數|
|NOTION_ARTICLES|文章練習|公開文章的完整練習紀錄|
|NOTION_CORPUS|個人語料及私人題庫|經擁有者勾選同意的衍生題庫、刪除記號|

每個設定值填入 **data source ID**。可使用 Notion 的管理資料來源／複製資料來源 ID，或用授權連線呼叫 `GET /v1/databases/{database_id}` 讀取 `data_sources[].id`。API 固定版本 2026-12-01。查詢採 `POST /v1/data_sources/{id}/query?filter_properties=Body`，新增頁面採 `parent.data_source_id`。該版本在列表省略 filter_properties 時只回傳 title，名稱或 property ID 均可作為 filter_properties 參數。[Notion 版本](https://developers.notion.com/reference/versioning) [資料來源查詢](https://developers.notion.com/reference/query-a-data-source) [新增頁面](https://developers.notion.com/reference/post-page)

## 部署、配額與真實驗收

取得擁有者同意及 Cloudflare 授權後，在免費帳號完成 `npm exec -- wrangler login`、`npm run deploy` 並設定 Worker Secrets。首次部署會套用 SQLite Durable Object migration v1。若需先取得 workers.dev 網址，可先部署未設定登入的公開站，設定 origin、回呼及 Secrets 後再驗證私人專區。

2026-12-05 查核的 Workers Free 配額為每日 100,000 次動態請求，每次最多 10 ms CPU、50 次子請求；靜態檔案請求免費且不限次數，每版最多 20,000 個檔案，每檔限 25 MiB。SQLite Durable Objects 有獨立免費配額。Notion 的連線請求與 workspace 用量亦有上限。免費工作區的新建頁面會計入區塊用量，達限制時會保留本機紀錄並停止自動重試永久錯誤。請依實際帳戶控制台核對配額。[Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) [Static Assets 計費](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) [Notion workspace 限制](https://developers.notion.com/reference/workspace-block-limits)

正式驗收使用一筆可刪除的虛構素材。以無痕瀏覽器確認訪客可練習、私人 API 回傳 401。以指定帳號登入後，完成一課並手動同步，在五個資料庫中核對有對應事件的資料。第二部裝置登入後，在私人專區查看跨裝置進度，再斷網完成練習並恢復網路。驗證私人題庫刪除，登出後核對公開統計及備份只包含該裝置的公開紀錄。正式服務憑證與外部部署由擁有者授權，實際驗收結果另記於 TESTLOG.md。
