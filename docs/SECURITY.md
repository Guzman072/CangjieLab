# 安全與隱私

公開課程與私人專區共用網域。公開課程資料庫為 `cangjielab-public`。擁有者題庫使用獨立的 `cangjielab-owner-v1` IndexedDB，API 入口統一經 Worker。

## 擁有者登入

1. Worker 以 Web Crypto 產生 state、nonce、PKCE verifier，各自使用 32 個隨機位元組。簽署的流程 Cookie 有效十分鐘。登入向 Google 要求 `openid` scope。
2. Callback 比對 state，以 client secret 與 verifier 交換授權碼。Worker 只從固定的 Google 端點取得 JWKS，檢查 RS256 簽章、issuer、audience、可選的 authorized party、有效期限、發行時間、nonce 與 `sub`。
3. 比對 `OWNER_GOOGLE_SUB` 後，Worker 核發一小時的 HMAC-SHA256 工作階段。每次私人 API 都重新檢查簽章、用途、到期時間與目前的允許名單。登出清除瀏覽器 Cookie、停止自動同步，並通知同一來源的其他分頁。工作階段採無狀態簽章，手動複製的有效 Cookie 可在到期前重放；帳號遭竊時，移除允許名單可立即封鎖該帳號。調整伺服器簽章金鑰前請先處理私有備份。
4. Cookie 使用 `__Host-` 前綴、Secure、HttpOnly、SameSite=Lax、Path=/。所有私人 POST 都要求來源與 `APP_ORIGIN` 完全一致及自訂標頭；服務沒有開放跨來源存取。請保留網站的 CSP、Referrer-Policy 與禁止嵌入設定。[Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)

## 私人內容生命週期

|資料|儲存及存取|
|---|---|
|原始對話、對話標題與排除清單|只在匯入頁的記憶體，清除預覽、登出或離開頁面後釋放。檔案讀取、中文斷詞及碼表比對在瀏覽器執行。|
|候選字詞、句段|分析選取對話的使用者文字。若有 current_node，沿該節點的父鏈取出目前分支。排除助理、系統、工具及附件，略過含網址、郵件、疑似密鑰、個資標記或程式碼的行；人工逐項勾選後才保存。無法以形式規則完整判斷姓名、機密或語意。|
|私人題庫|每批最多 150 項。用 AES-256-GCM、隨機 96-bit IV 加密，記錄識別碼納入 AAD。解密金鑰由擁有者專屬 HMAC 導出，受驗證的 API 只在工作階段內交付，在瀏覽器記憶體中匯入為不可匯出的 CryptoKey。此保護適用於登出後的靜態資料；登入期間可存取分頁的擁有者仍能檢視明文。|
|從其他裝置取得的學習事件|將 Notion 下載的課程、文章與收藏事件存入私人 AES-GCM 資料庫。登入後在私人專區合併本機及跨裝置事件檢視進度，用於個人化抽題。公開統計與公開備份僅讀取這部裝置的公共 IndexedDB。|
|私人同步|每批題庫均有獨立的同步同意，預設僅本機。按下「同意並同步一次」或開啟本裝置自動同步後，才送出允許的題庫和公共學習事件，自訂文章排除。私人答題字串不寫入公共歷史。|
|刪除與備份|本機刪除以空內容替換密文。曾允許同步的批次在下次同步時也清空 Notion 內容，保留刪除記號避免其他裝置復活。Notion 的版本歷史、使用者下載的明文備份及第三方備份適用各自的保存期限。匯出後應由擁有者保管。|
|部署與記錄|私人 API 回傳 `private, no-store`。Service Worker 排除 /api/。Durable Object 只保留頁面 ID、摘要、限流到期時間與刪除旗標。Worker 關閉自動 observability，應用程式未記錄授權碼、token、對話及題庫。私有瀏覽器測試使用虛構資料且停用 trace、截圖。|

## 同步邊界

瀏覽器先完成本機 IndexedDB 寫入，課末事件、重新上線及手動操作觸發同步。已確認項目與待送項目可在重開頁面後區分。Worker 經單一擁有者的 SQLite Durable Object 串行處理查詢、建立及更新，避免多裝置同時建立同一筆 Notion 頁面。各事件獨立編號；相同 ID 的異內容會回報衝突，私人批次的刪除優先。跨裝置透過事件聯集與穩定排序重建進度、收藏與錯題。

增量下載以 Notion 的 last_edited_time 與分頁 cursor 讀取，寫入本機後才推進時間點。429、529 遵守 Retry-After，並在 Durable Object 保存整個擁有者共用的冷卻時間。暫時性失敗保留資料且由已啟用自動同步的裝置最多延遲重試五次。手動同步可在排除問題後續傳。

來源要求的 rich_text 欄位每個片段最多 2,000 字元、陣列最多 100 項、每次要求最多 500 KB。應用程式以 1,800 UTF-16 單位分段、單筆內容限 150,000 單位，組成 Notion 請求後再以 490,000 UTF-8 位元組檢查。超限保留本機資料並回報。跨裝置時請保留五個資料來源的名稱欄與結構，手動編輯記錄可能產生格式或內容衝突。[Notion 請求限制](https://developers.notion.com/reference/request-limits)

## 驗證範圍

Node 測試使用臨時生成的 RSA 金鑰測 OIDC、伺服器拒絕未授權與 CSRF、Notion 分頁及同步介面、衝突、重送與刪除。本機 Playwright 測試在實際 Chromium 系瀏覽器中使用模擬身份與 Notion 回應；驗收記錄見 TESTLOG.md。正式帳號、Google 發證服務、真實 Notion 及正式 Cloudflare 配額需要擁有者設定後另行驗證。
