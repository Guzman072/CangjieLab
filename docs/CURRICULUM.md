# 課程編排

對象是能閱讀台灣繁體中文、首次以英文字母鍵練習倉頡的學習者。各課可自由選讀，初學者宜依顯示順序進行。

|階段|前置知識|學習順序與目標|評量方式|
|---|---|---|---|
|1 基礎字根|英文字母鍵位|哲理、筆畫、人體、字形。先分小組辨認，再交錯回憶同類及跨類字母。|每題都按空白鍵送出（2026-12-15 使用者要求，取消單鍵立即作答）。每類複習，最後混合測驗。|
|2 輔助字形|24 個基本鍵|依鍵觀察筆形、偏旁與同形實例，再辨別容易混淆的字形。部件和整字分開出題。|以部件辨識及例字輸入複習；同類別綜合測驗。|
|3 漢字分割|常見輔形及鍵位|從方向、整體與字首字身開始，進入分割字身、首尾取捨、包含省略、複合字首與難字。|以實際字練習，按空白鍵送碼；每組拆解必須能重組為此表收錄的全碼。|
|4 中級常用字|能自行分割漢字|依教育部常用字集合及台灣語料字頻分段。同一頻段內先短碼，再練長碼與異碼字。|各課有獨立字集，每個核心字均進入一般課一次。分段測驗涵蓋已教字。|

教案的目標、原創講解、題庫與測驗旗標跟隨課程一併出貨。字根、輔形、部位及整字皆使用穩定且有類型的題號。字頻只是編排順序，未觀測到的常用字仍須保留。上游每次更新都要重驗完整字集、所有分割例字、已教範圍與異碼接受情形。資料下載及授權見 [資料來源](DATA_SOURCES.md)。

## 已實作的教材

|階段|普通課|測驗|普通課每課基礎題數|測驗每課題數|
|---|---:|---:|---:|---:|
|基礎字根|23|8|7–15|14–35|
|輔助字形|108|25|1–20|6–72|
|漢字分割|27|3|1–7|9–44|
|中級練習|100＋39 延伸|10|10（延伸 8–100）|100|

合計 343 課（2026-12-13 對齊倉頡練習簿骨架）。練習回合不足 20 題時會重複本課題目；延伸課每回隨機抽 40 題。上述題數是課程本身的題庫；實際練習可能加入符合已學範圍的錯題。每課目標、逐課例字與題量可直接在課程頁查看。[課程程式與原創教案](../src/curriculum.ts)

- 基礎由 A 至 W 和 Y 共 24 鍵構成。X 的指定難形在第三階段透過「臼」「齊」等字說明。Z 為部分輸入系統的額外符號功能，排除於一般漢字字根考試。
- 輔形含 24 個字根家族、117 個整字取碼例字項目、34 個可直接呈現的部件題，以及對應 1999 年手冊 90 列的字中辨形題。舉例來說，「八」作為「只」底部取 C，單獨輸入整個「八」則是 HO。題號及提示分辨兩種學習目標。缺乏獨立 Unicode 字元的形體使用帶觀察指令的完整例字。另有相似形辨析、部件考、全碼考及定位測驗。下表列出逐鍵對照。
- 分割有 12 個結構與規則單元，每課附原創示意；另設 2 課部位抽答及 1 課全碼測驗。「語」的字首題只收 YR，整字題收 YRMMR。所有例字的完整拆碼經產物比對。核心字集全部有編碼，逐部件的手寫教學解說集中在前述例字。
- 中級先按台灣字頻降序分成每 160 字一段，其後在段內以主要編碼長度與是否有異碼排序。每課通常選 16 或 20 字，每題依該字異碼集合評分。最後 8 字單獨成課。每一完整頻段抽取 22–23 字測驗，全體另有 43 字的跨頻段測驗。字頻同分時維持教育部字號順序，三個缺值併入末段。

正確率以本次作答計算。95% 以上三星，85% 以上二星，70% 以上一星。測驗隱藏答案，結束才分析。練習、文章、錯題的共同判定和評分邏輯見 [學習紀錄與評量](../src/learning.ts)。

## 五代手冊輔形逐鍵驗收

對照基準為朱邦復《第五代倉頡輸入法手冊》1999 年文化傳信版，ISBN 962-500-121-2。依第四節第 34–41 頁的「輔助字形」欄，略過字母本身，每個印刷列各算一形，共 90 列。R 只有主根。表內按各鍵的印刷列順序列出本平台例字；大寫字母標記學習者要定位的那一碼。練習只輸入該部位的一鍵。

|鍵族|手冊頁|輔形列|本平台的定位例字與標記碼|
|---|---|---:|---|
|A 日|[34](https://www.chinesecj.com/5cjbook/index.php?page=34)|1|巴 Au|
|B 月|[34](https://www.chinesecj.com/5cjbook/index.php?page=34)|6|炙 Bf、采 Bd、目 Bu、奧 hBk、冊 Bt、旁 yByhs|
|C 金|[34](https://www.chinesecj.com/5cjbook/index.php?page=34)|3|弟 Cnlh、只 rC、四 wC|
|D 木|[35](https://www.chinesecj.com/5cjbook/index.php?page=35)|2|子 nD、五 mDm|
|E 水|[35](https://www.chinesecj.com/5cjbook/index.php?page=35)|4|江 Em、求 ijE、犀 sEhq、支 jE|
|F 火|[35](https://www.chinesecj.com/5cjbook/index.php?page=35)|5|照 arF、絲 vFvif、平 mFj、不 mF、尖 Fk|
|G 土|[35](https://www.chinesecj.com/5cjbook/index.php?page=35)|1|吉 Gr|
|H 竹|[36](https://www.chinesecj.com/5cjbook/index.php?page=36)|2|白 Ha、反 He|
|I 戈|[36](https://www.chinesecj.com/5cjbook/index.php?page=36)|3|丸 knI、庫 Ijwj、台 Ir|
|J 十|[36](https://www.chinesecj.com/5cjbook/index.php?page=36)|1|守 Jdi|
|K 大|[36](https://www.chinesecj.com/5cjbook/index.php?page=36)|3|交 ycK、右 Kr、病 Kmob|
|L 中|[36](https://www.chinesecj.com/5cjbook/index.php?page=36)、[37](https://www.chinesecj.com/5cjbook/index.php?page=37)|3|引 nL、被 Ldhe、書 Lga|
|M 一|[37](https://www.chinesecj.com/5cjbook/index.php?page=37)|4|刁 sM、原 Mhaf、石 Mr、功 Mks|
|N 弓|[37](https://www.chinesecj.com/5cjbook/index.php?page=37)|6|利 hdlN、予 niNn、乞 oN、朵 hNd、夕 Ni、欠 No|
|O 人|[37](https://www.chinesecj.com/5cjbook/index.php?page=37)、[38](https://www.chinesecj.com/5cjbook/index.php?page=38)|7|仁 Omm、會 Omwa、矢 Ok、兵 Omc、內 Ob、久 nO、兆 lmuO|
|P 心|[38](https://www.chinesecj.com/5cjbook/index.php?page=38)|7|怕 Pha、慕 takP、旨 Pa、世 Pt、代 oiP、曳 lwP、包 Pru|
|Q 手|[38](https://www.chinesecj.com/5cjbook/index.php?page=38)、[39](https://www.chinesecj.com/5cjbook/index.php?page=39)|4|打 Qmn、青 Qmb、夫 Qo、年 oQ|
|R 口|[39](https://www.chinesecj.com/5cjbook/index.php?page=39)|0|口鍵以主根及整字練習|
|S 尸|[39](https://www.chinesecj.com/5cjbook/index.php?page=39)|5|己 Su、區 Srrr、司 Smr、面 mwSl、耳 Sj|
|T 廿|[39](https://www.chinesecj.com/5cjbook/index.php?page=39)、[40](https://www.chinesecj.com/5cjbook/index.php?page=40)|7|曲 Tw、羋 Tlq、皿 bT、其 Tmmc、卉 jT、虛 ypTm、兼 Txc|
|U 山|[40](https://www.chinesecj.com/5cjbook/index.php?page=40)|4|凶 Uk、先 hghU、蚩 Umli、逆 ytU|
|V 女|[40](https://www.chinesecj.com/5cjbook/index.php?page=40)|6|巢 Vvwd、衣 yhV、互 mVnm、收 Vlok、民 rVp、鼠 hxVyv|
|W 田|[40](https://www.chinesecj.com/5cjbook/index.php?page=40)|2|國 Wirm、母 Wyi|
|Y 卜|[41](https://www.chinesecj.com/5cjbook/index.php?page=41)|4|上 Ym、言 Ymmr、冬 heY、連 Yjwj|

每列的實作包含一個例字、該版可採用的全碼、指定碼位，以及一句不顯示答案的部位觀察指令。例如「曳」請找下方相交的斜筆；「羋」請找上部左右對稱的豎與短橫；「予」請找中間的橫鉤。這些題目在哲理、筆畫、人體、字形四組中分別占 22、22、18、28 題，並保留獨立錯題識別。資料重建會逐列確認所標記的整組全碼，同時存在於五代補完計劃和 Rime 五倉碼表，本版為 90/90。[90 列機器可讀的部位定位](../data/handbook-forms.json)

與原有 117 個整字例題逐一比較，以同鍵、同例字、同全碼而且同碼位為條件，90 個定位示例中有 56 個可以直接對應。其餘 34 個例字或定位組合已補入。其中「曳」下部交筆、「羋」外伸的對稱短橫、「兵」左上短筆、「予」中段橫鉤與「蚩」頂端穿出的筆形，舊教案欠缺逐形對位。例字數量與部件數量分別統計，同一字中的異碼不重複計形。

同一印刷列容許筆畫長短、筆鋒與常見印刷風格的變化。不同列即使教本合稱「框形」也各保留獨立題號，例如 B 的兩類開口框與帽簷形。完整度的分母是這一版手冊的 90 列；其他年代的改碼與個別地區字形須配合版本另行核對。部位指令、例字及碼位已交叉校對，尚無外部教師逐形複核紀錄。現代台灣字體和手冊部分字樣可能呈現不同的鉤筆與接筆。
