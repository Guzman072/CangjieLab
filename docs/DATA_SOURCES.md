# 教材資料與授權

## 發布資料

|用途|來源、版本與授權|本專案處理方式|
|---|---|---|
|第五代倉頡碼|朱邦復發明、倉頡之友・馬來西亞修訂、倉頡五代補完計劃修訂。固定提交 `c9b64e77951cba48bdfa5de8eaedd1a908666b9b`，MIT。|使用傳統漢字優先的 `Cangjie5_TC.txt`。保留 MIT 全文與原作者聲明。臺灣優先指同碼候選字排序；一字多碼的首選排序另見下文。[上游說明與授權](https://github.com/Jackchows/Cangjie5/tree/c9b64e77951cba48bdfa5de8eaedd1a908666b9b)|
|核心字集|教育部 1982 年 9 月 1 日公告《常用國字標準字體表》。語文成果入口網提供 ODS。|取官方公告的字號及字集事實，保留 4,808 個不同字。未分發排版、說明文件或教育部字型。公告與公文適用《著作權法》第九條。[教育部下載](https://language.moe.gov.tw/material/info?m=9fe3ff5a-5a8c-4817-9e60-6337dd55a509) · [法條](https://law.moj.gov.tw/LawClass/LawSingle.aspx?flno=9&pcode=J0070017)|
|臺灣字頻|國家教育研究院，吳鑑城、林韋均，2025 年出版《解讀媒體字詞：新聞與社群媒體用語調查（112年）》，附錄一。依臺灣教育研究資訊網網站資料開放宣告利用並標示出處。|讀取「112年語料字頻表」總表的字與出現次數，涵蓋 2023 年五家新聞媒體和 PTT、DCard。取與教育部常用字集的交集，未觀測值保留為空值。分級代表此語料內的頻率。[原書及附件一](https://teric.naer.edu.tw/wSite/ct?ctNode=645&mp=teric_b&xItem=2068770) · [授權聲明](https://teric.naer.edu.tw/wSite/ct?xItem=2000016&ctNode=624&mp=teric_b&idPath=588_623_624)|

執行時使用 `data/dictionary.json` 與 `data/common.json`。再發行時隨附 [完整聲明](../data/NOTICES.txt)。其他相容表與教學參考只供交叉驗證。

## 轉換與校對

1. `npm run data:rebuild` 從 [來源清單](../data/sources.json) 取得固定檔案，核對 SHA-256，再由 Python 3.9 以上標準函式庫讀取 ODS、XLSX 及純文字。Windows 使用 Python Launcher 的 `py -3`，Ubuntu 使用 `python3`。平常開發、測試與正式網站均直接讀取已提交的產物。
2. 逐一比對 ODS 的字號、Unicode 及字形。有一筆已知上游差異，A02149 的 Unicode 欄為 6C69，而常用字欄為「汨」U+6C68。《異體字字典》A02149 及筆順學習網索引均支持 U+6C68。轉換程式只接受這筆確切差異。[A02149 正字](https://dict.variants.moe.edu.tw/dictView.jsp?ID=23423&la=0) · [筆順網字號與碼位](https://stroke-order.learningweb.moe.edu.tw/download/6063.pdf)
3. 五代文字檔表頭後每行是「單一 Unicode 字、TAB、1–5 個英文字母、可選 TAB 註記」。檢查格式並去除重複的字碼配對。公開字典限核心字及可由 Big5 表示的統一漢字。排除上游 Z 開頭的符號、相容字查詢序列。Big5 只控制額外查詢範圍；實際中級題庫由教育部名單決定。
4. 同字先取上游明示 T 源字形，其次官方 O、無註記、其他註記。同類依碼長及字母序排列。上游註記並未窮盡所有臺灣字形；首選碼是此平台的顯示慣例。練習接受該字保留的所有碼。教案指定的拆解碼需在可接受集合中。
5. 以 `rime/rime-cangjie` 的 `cangjie5.base.dict.yaml`（固定提交 `fcb3d7dd94ac1304663d575727d24d8107f6b082`）比對所有核心字。此檔標頭載明 GPL，本專案僅在本機讀取比對，發布產物保留「無共同碼」統計。兩表同源於五倉世紀，因此交集屬版本校對。輔形和分割理由另查教學規則。[比對資料及檔頭](https://github.com/rime/rime-cangjie/blob/fcb3d7dd94ac1304663d575727d24d8107f6b082/cangjie5.base.dict.yaml)
6. `npm run data:check` 不需連網。驗證固定產物指紋、同字異碼、各題識別、四階已教範圍及中級每個核心字只進入一個普通課程。教案載入時驗證每個輔形標出的所在碼、每組分割碼串接後的完整編碼。上游資料有變時應先人工檢查差異，更新來源、例外說明及產物指紋後再發布。

|指標|實際結果|
|---|---:|
|公開字典|13,062 字|
|中級一般課唯一字|4,808 / 4,808|
|兩個五代碼表至少有一組共同編碼|4,808 / 4,808|
|核心一字多碼|656 字|
|112 年字頻總表有觀測值|4,805 / 4,808|
|字頻缺值|偺、綞、鄹|

覆蓋率衡量是否收錄可接受字碼。逐部件解說的覆蓋範圍見課程說明。字頻缺值的三字排在末段，保留「未觀測」與出現零次的區別。[機器可讀統計](../data/coverage.json)

## 彩色拆字資料

`data/decompositions.json` 是靜態教材資料，與 IndexedDB 學習事件、備份及 Notion 同步分開保存；題目格式不接受拆字欄位。

|欄位|內容|
|---|---|
|字形版本|CangjieLab 單線字形 1.0。依教育部《常用國字標準字體表》的台灣字形部件位置，以單線 SVG 筆畫手繪，`viewBox` 0 0 100 100。不取自任何字型輪廓，與本專案同授權發布，可重發。|
|教學碼|每字一組，必須在五代碼表的接受碼內。其他接受碼仍可作答，但彩色提示只對應教學碼。|
|取碼順序與路徑|`parts` 依取碼順序排列，每一碼列出對應的筆畫編號；`omitted` 列出因字首或字身限碼而省略的筆畫。每段筆畫恰好屬於一個部位。|
|規則出處|[倉頡之友〈倉頡取碼規則及方法〉](https://www.chinesecj.com/newlearncj/cj5/cj5.php)、五代手冊輔形頁與固定版本碼表。|

2026-12-06 首批由 Claude Code 依規則頁與碼表逐字核對，並以審閱截圖檢查著色位置；尚未經教師或使用者複核。[審閱截圖](../artifacts/screenshots/decomposition-review.png) 可用 `node scripts/decomposition-sheet.mjs` 重產。

|字|教學碼|結構|狀態與依據|
|---|---|---|---|
|昌|AA|上下|已校對。上日為字首、下日為字身，各取 A。|
|明|AB|左右|已校對。規則頁取碼順序例字。|
|休|OD|左右・輔形|已校對。亻為人的輔助字形，五代手冊輔形頁。|
|困|WD|外內|已校對。規則頁例字；碼表另收 XWD，不著色。|
|語|YRMMR|左右・省略|已校對。言作字首取首尾 YR；吾為 MMR，五作吾的字首取首尾兩橫，中間交叉省略。省略筆畫為中性色。|
|臼|HX|難字|已校對。規則頁難字表；起筆撇取 H，其餘以 X 概括。|
|埂|GMLK|左右・省略|待校對。規則頁確認 G-MLK 與更＝一中田大，但中與田在共用筆畫上的分界沒有可靠圖示，故顯示單色字與文字提示。|

新增字形需先查對教材來源再標為 `verified`；不得用筆順或碼表字母推測取碼區域。`npm run data:check` 與 `tests/decomposition.test.ts` 會拒絕碼表外的教學碼、未列出處、遺漏或重複歸屬的筆畫，以及非 SVG 路徑字元。「昌」同時加入漢字分割「上下分割」課作為首例。

## 教學參照

輔形驗收固定採《第五代倉頡輸入法手冊》文化傳信 1999 年版。已實際檢視第 34–41 頁掃描，按鍵及印刷列定位 90 個輔形。每題的觀察指令由本專案撰寫。第 41 頁註明 E 的五代新增形，第 39 頁列有 S 鍵與 T 鍵容易相混的橫豎形。網站只發布鍵位、頁碼與自編部位題，來源掃描留在本機查考。對照表列有逐鍵頁次、示例與合併口徑。[手冊第 34 頁起](https://www.chinesecj.com/5cjbook/index.php?page=34) · [完整逐鍵對照](CURRICULUM.md#五代手冊輔形逐鍵驗收)

- 查閱《第五代倉頡輸入法手冊》、倉頡之友五代取碼說明與維基教科書的字形分組。教材用自行撰寫的部位描述、手繪筆畫與取碼示意。補完碼表只用來核對答案。字根變形的細分數量因手冊或教本採取的歸併方法而異，本平台在 24 鍵下先教辨形與實例。[手冊入口](https://www.chinesecj.com/5cjbook/index.php) · [規則與例字](https://www.chinesecj.com/newlearncj/cj5/cj5.php) · [輔助字形對照](https://zh.wikibooks.org/zh-tw/倉頡輸入法/輔助字形)
- 倉頡練習簿的公開目錄列有 31 個基礎、133 個輔形、30 個分割及 116 個常用字課程。初課先展示鍵位及字元，系列內設交錯複習與測驗；公開哲理測驗入口提供三種題數。CangjieLab 採相似的學習順序，自行選題、撰寫說明與繪製圖解，按自身教材難度分配題量。[課程目錄](https://www.cangjieworkbook.com/lessons) · [初課入口](https://www.cangjieworkbook.com/lesson/philosophy-sun-moon/intro) · [測驗入口](https://www.cangjieworkbook.com/lesson/philosophy-test/intro)
- 參考站把長文獨立分為文言文與現代文章，另設個人進度與收藏。本案依需求改採五個台灣主題及自訂文章。公開介紹頁未載明星數計算門檻，本案採需求書的 70%、85%、95% 正確率。[文章入口](https://www.cangjieworkbook.com/articles) · [功能說明](https://www.cangjieworkbook.com/faq)
