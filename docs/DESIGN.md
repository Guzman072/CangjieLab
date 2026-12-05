# CangjieLab 介面設計

首頁先提供下一課及目前進度，讓回訪者能直接開始。課程、文章與字典保留固定入口。課程目錄依四個階段與個別課次排列，教學頁可直接切換練習與測驗。公開課程參考站的導覽關係，教材、字樣、色彩與版面獨立設計。[倉頡練習簿公開課程頁](https://www.cangjieworkbook.com/lessons)

## 教材與排版

以習字簿的方格線、字樣與印刷頁邊作識別。大字展示學習內容，旁邊用等寬字標示英文字鍵。首頁採墨藍練習區與進度欄並排，下一區以四個可點選的章節樣張導覽。進入章節後改用清單，以課名和學習紀錄定位。桌機使用自然置中的閱讀寬度，窄螢幕按同一閱讀順序堆疊。專注頁收起一般導覽。

台灣字形以頁面語言 zh-TW 配合自託管 Noto Sans TC。標題與展示字優先使用本機 Noto Serif TC、新細明體，缺字可落回自託管字型。鍵位使用等寬西文字體。查碼結果、正確率及課程數取自目前教材與本機事件。課程頁的星級與結果頁共用評分門檻。

## 主題與操作

淺色主題以紙白、墨藍、磚紅構成。護眼主題減少白色面積，改用淺米色與深褐色。深色主題改用石墨色底及淺色文字。焦點有獨立輪廓，進度同時顯示數字，表單有可見標籤，頁面使用單一主要標題與導覽地標。

| 操作 | 顯示與時機 | 理由 |
| --- | --- | --- |
| 選頁、查碼、切換題目 | 立即切換文字及狀態 | 同一節會重複使用許多次 |
| 鍵盤操作 | 保留 Tab 順序、跳到內容與焦點輪廓 | 使用者可以連續操作 |
| 自訂文章 | 顯示可練習字數、略過字元數與內容 | 送出前確認輸入範圍 |
| 文章中文輸入法 | 開始畫面切換「字母取碼／中文輸入法」，練習時顯示單一輸入欄，組字中不判定 | 已熟悉倉頡者以實際輸入法練習文章，不需另裝工具也能退回字母模式 |

## 本機開發技能

以下技能只供開發者在專案的 `.agents/skills` 閱讀，直接取用固定版本的 Markdown 與授權，保留原始 MIT 聲明。它們沒有執行期依賴。

- anything-frontend-art-direction，版本 `046e42c7de149373993109cf4a211a577b1c3bcc`。採用構圖、字形、對比與鍵盤檢查資料。[來源](https://github.com/RNA4219/anything-frontend-art-direction/tree/046e42c7de149373993109cf4a211a577b1c3bcc)
- emil-design-eng、review-animations、remove-animations，版本 `f2a50de0df80919bea4a498af1c7d2b38bce5ebf`。用於評估打字及導覽的操作回饋與動態效果。[來源](https://github.com/emilkowalski/skills/tree/f2a50de0df80919bea4a498af1c7d2b38bce5ebf)

## 字型補集與重建

Fontsource 的自託管字型已經涵蓋多數課程用字。補集中有 3,429 個 Unicode 碼位，其中 3,427 個來自字典，包括教育部常用字「甽」，另有「⺮」「⺗」兩個部件。補集使用 Noto Sans CJK TC Regular 2.004 的台灣字形，保留 OFL 授權及著作權，另取字型名稱 CangjieLab TC Supplement。[原字型固定版本](https://github.com/notofonts/noto-cjk/tree/523d033d6cb47f4a80c58a35753646f5c3608a78/Sans/OTF/TraditionalChinese) · [完整字型授權](../public/font-notice.txt)

一般開發與部署使用已提交的 WOFF2。當教材或主字型更新時，在專案根目錄先執行 `npm ci`。維護者使用 Python 3.11、FontTools 4.53.1 與 Brotli 1.2.0。Windows 的命令如下，Ubuntu 可將 `python` 換成 `python3`。

```sh
python -m pip --isolated install --no-user --no-deps --only-binary=:all: --target .cache/font-tools fonttools==4.53.1 Brotli==1.2.0
python -B scripts/font-supplement.py
npm run build
```

腳本下載固定 commit 的原字型與授權，核對 SHA-256，再從字典與課程抽出主字型缺少的碼位。輸出後讀回 WOFF2 的 cmap，逐項比對需要的集合。本次重建兩次皆為 1,581,688 bytes，SHA-256 為 `2c4f22794d11d647e0baf40bca272e848648d6b857872d14a16f3abbd6a5d7be`。整合手冊 90 個輔形教學項目後，再次核對完整課程與字典的補字需求，差集為零。

## 互動與呈現驗證

Windows Chrome 導覽測試實際完成四階段切換、教學圖解載入、Enter 開始、十篇文章選擇、自訂文章中斷復原、收藏複習、反查與手機選單。首頁與左右分割課的實際畫面見 [首頁截圖](../artifacts/screenshots/home.png) 與 [分割教學截圖](../artifacts/screenshots/lesson-division.png)。

| 初次檢查 | 驗收畫面 | 採用理由 |
| --- | --- | --- |
| 首頁樣字彼此遮住字鍵 | 樣字改為階梯排列 | 日、月、金及三個字鍵可同時辨讀 |
| 主 WOFF2 字集缺兩個輔形與部分漢字 | CDP 核對無本機中文字型條件下的字形 | 「⺮」「⺗」「甽」均由自託管補字實際繪出 |
| 快捷鍵、導覽與資料列逐項檢查 | 公開頁面即時切換 | 這些高頻動作沒有動畫或等待計時器 |

本機 Chrome 的「氵」樣字實際使用 Noto Serif TC。排除本機繁中字型的測項以明確的 Web Font 清單重測，用 CDP 讀取字面所用的字型。Ubuntu 的實際執行狀態另見 TESTLOG。
