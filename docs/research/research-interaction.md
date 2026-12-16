# 倉頡（第五代）新手練習產品：互動設計研究

> 研究日期：2026-12-15 ｜ 範圍：打字訓練器、文字／輸入法學習工具、學習科學、鍵盤優先網頁工程
> 方法：網路搜尋與頁面閱讀；每項主張附來源 URL。標「推論」者為研究者依來源歸納，未經實測。

---

## 0. 一句話結論

最好的打字訓練器讓人感覺「鍵盤直接連到腦」：**零延遲判定、沒有任何彈窗打斷、錯了不用滑鼠、一鍵重來**；最好的學習工具則**只在你需要時才給提示，而且會記住你用過提示**。倉頡新手產品要同時做到這兩件事——前者是「手感」，後者是「記得住」。市面上的倉頡練習站大多只做了「給答案」，很少同時處理手感與記憶排程，這是空白處。

---

## 1. 英文打字訓練器：哪些微互動讓人上癮

### 1.1 keybr.com — 自適應解鎖與每鍵信心值

- **漸進解鎖**：起初只給少數高頻字母，當「目前練習中的字母」信心值變綠（達到目標速度）才解鎖下一個字母。字母依頻率排序。
  來源：https://www.reddit.com/r/typing/comments/x6etm0/need_help_with_keybr/ 、https://y0sif.github.io/keybr-tui/
- **只解鎖、不跳過**：必須所有已啟用字母都達到足夠信心值，才會新增字母；使用者常抱怨卡關，說明門檻需可見、可理解。
  來源：https://groups.google.com/g/keybr/c/7_zoN0m3KFw
- **個人化練習內容**：演算法生成「可發音的假字」，集中在最弱字母上。
  來源：https://cosmickeys.app/en/vs/keybr
- **長期曲線與預測**：個人頁面顯示目標速度線，以及「預計何時達標」的趨勢線。
  來源：https://www.reddit.com/r/typing/comments/17ql6cq/keybr_profile_explanation/
- **頁首即時指標**：速度、準確度、分數同時顯示「本次（平均）」兩個數字，並有「準確度連續紀錄」。
  來源：https://www.keybr.com/

**對倉頡的啟示**：倉頡 24 個字根鍵（A–W 與 Y；X 為難字鍵，Z 另有特殊用途）恰好適合 keybr 式的解鎖。但倉頡的學習單位不只是「鍵」，而是「鍵 → 字根群 → 取碼規則 → 整字」四層。解鎖機制要套在**字根群**（如 日月金木水火土 哲理類）與**取碼規則**上，而不是只套在鍵上。

### 1.2 Monkeytype — 極簡、可設定、即刻重來

- **快速重來**：可設定 Tab、Esc 或 Enter 立即重來，或立即跳回測驗頁。
  來源：https://monkeytype.com/settings
- **命令列**：所有設定都能從鍵盤命令列快速切換，不用滑鼠。
  來源：https://monkeytype.com/settings
- **錯誤即重來（競技模式）**：社群有「打錯就立即重置」的需求，代表進階者需要嚴格模式。
  來源：https://www.reddit.com/r/monkeytype/comments/thtg9b/how_to_set_an_instant_autorestart_after_a_typo/
- 社群公認的設定包括平滑游標（smooth caret）、盲打模式、打錯即停（stop on error）、多主題等（研究者熟悉的公開設定，本次搜尋未直接擷取該段頁面）。
  來源：https://www.youtube.com/watch?v=EiKKeh8rwtA

**手感拆解（推論）**：
1. 游標是唯一會「動」的元素：位置平滑插值約 50–100ms，其餘一切靜止。
2. 錯字原地變色（紅），不位移、不晃動、不彈出。
3. 測驗中隱藏所有導覽列與設定（專注模式）；結束後結果才淡入。
4. 開始的瞬間 = 第一個按鍵，沒有「開始」按鈕，也沒有倒數。

### 1.3 TypingClub／typing.com — 課程地圖、手指指引

- **編號課程地圖**：數百個小課（如「Practice: s & l」「Practice R Hand」「Practice L Hand」），左右手交替。
  來源：https://www.typingclub.com/sportal/program-3.game
- **視覺手部指引與鍵盤高亮**：顯示正確指位與基準列，並高亮下一個要按的鍵。
  來源：https://www.facebook.com/fb-answers/typingclub-typing-lessons-interface-how-to-use/
- **Finger Gym 暖身影片**：上課前先讓學生跟著動手指，針對即將學的指位。
  來源：https://www.edclub.com/library/jungle-junior
- 每課以星等評分（速度＋準確度），可重玩拿滿星——遊戲化但不懲罰。

### 1.4 ngram-type — 以 n-gram 作練習內容

- 以 bigram／trigram／常用詞產生練習，並可設定「最低表現門檻」才能前進。
  來源：https://ranelpadon.github.io/ngram-type/

**對倉頡的啟示**：倉頡的「n-gram」就是**常見碼段**（例如「口」R、「竹戈」HI、「卜口」YR、「人一」OM）。以碼段為單位練習，能直接建立運動組塊（見 §3.6）。

### 1.5 Typeracer — 社交競速

- 與他人即時競速打一段文字，車子前進即進度。適合中後期；對新手容易造成焦慮（推論）。可作為「選擇加入」的模式，而不是主流程。

---

## 2. 文字與輸入法學習工具：如何呈現拆字與鍵位

### 2.1 日文假名

- **RealKana**：先勾選要學的假名列，再進入「study」以羅馬字輸入。極簡、選擇範圍由使用者控制。
  來源：https://realkana.com/
- **JIS 假名鍵盤訓練器**：用真實單字練習，**下一個鍵持續高亮，直到你學會位置為止**——這是「提示隨熟練度褪去」的實例。
  來源：https://community.wanikani.com/t/free-kana-typing-trainer-%E2%80%94-jis-layout-or-romaji-jlpt-n5-deck-and-now-wanikani-vocab-import/75438
- **Japanese Typing Practice**：輸入羅馬字即時轉換並以顏色標示對錯；接受多種羅馬字拼法（shi/si）；一個工作階段內不重複題目。
  來源：https://japanesetypingpractice.com/

### 2.2 韓文 Hangul（한컴타자연습）

- 經典三段式：**자리연습（鍵位練習，分 1–6 階段）→ 낱말연습（單詞）→ 짧은글／긴글（短文／長文）**，並教「운지법」（指法）。
  來源：https://www.youtube.com/playlist?list=PLVcbaRdie__djN866JlWNbsRCIPW26vWe 、https://www.youtube.com/watch?v=Fs6u8YvMCig&vl=ko
- 網頁版以平均打數排名。來源：https://www.hancomtaja.com/ko

**啟示**：「鍵位 → 單字 → 文章」三段是韓、台、港打字教育的共同語法，使用者已熟悉，可沿用但要加上倉頡特有的「拆字」層。

### 2.3 五筆（Wubi）

- **KeySpell** 把五筆分階段：基本字根 → 一級簡碼 → 二級簡碼 → 全碼 → 高頻詞。
  來源：https://www.keyspell.top/en/
- **四週計畫**：字根區 → 拆字 → 常用詞 → 準確度 → 整句。
  來源：https://typechinese.io/blog/wubi-typing-practice-plan

**啟示**：形碼輸入法的共通結構是「字根區位 → 拆字規則 → 整字 → 詞／句」。倉頡與五筆同為形碼，這個順序可直接借用。

### 2.4 注音

- **中打基本功－注音鍵盤篇**：3 分鐘小遊戲，搭配教育部國語注音發音，「邊打邊聽」。
  來源：https://worldofkeyboards.com/bopomofo
- TypeMate、typing.tw：即時準確率、速度測驗，偏測驗不偏教學。
  來源：https://www.type-mate.com/ 、https://typing.tw/

### 2.5 倉頡／速成

| 產品 | 拆字呈現 | 進度機制 | 觀察 |
|---|---|---|---|
| 倉頡練習簿 cangjieworkbook.com | 課程附提示練習 | **每課五個字根**，由淺入深，含提示練習與限時測驗；200+ 課；文章練習（唐詩、論語、白話文）；收藏難字；「字根雨」落字遊戲 | 結構最完整，但採訂閱制。https://www.cangjieworkbook.com/ |
| i2Bopomo 倉頡練習 | 「顯示編碼與字根」：E M N R ＋ 水 一 弓 口 | **區分「已完成」與「首次獨立檢查」**：看過提示或卡片，該字就不計入無輔助計數；事後隱藏提示也無法抹除。錯誤訊息分「只記得開頭」與「順序錯」兩種 | 這是目前看到最接近學習科學的倉頡設計。https://www.i2bopomo.com/zh-TW/blog/how-to-practice-cangjie-typing |
| 五色倉頡／速成字典 | **五色拆碼圖解**：以顏色對應字形各部件與碼 | 查詢工具，非練習 | 顏色映射部件是很強的視覺語言。https://www.xn--0vqu8au0tro7d.com/ |
| fcjonline 倉頡字根練習 | 依類別（哲理、筆劃、人體、字形、難字）分組 | 可選 10／50／100 字；**手指位顯示可開關** | https://fcjonline.com/index.php/tc/practice |
| 高雄市教育網 字根練習 | 鍵盤圖上直接印字根（Tab, 手, 田…） | 按開始練習 | 鍵盤即字根表。https://class.kh.edu.tw/22109/bulletin/msg_view/255 |
| hkcards 倉頡練習 | 按「答案」才顯示 | 5800 題隨機抽 8 字 | 典型「給答案」模式。https://www.hkcards.com/cj/exercise-cangjie-all |
| leungsir 倉頡打字練習 | 遊戲中附答案 | 2000+ 字 | https://www.leungsir.net/%E5%80%89%E9%A0%A1%E6%89%93%E5%AD%97%E7%B7%B4%E7%BF%92%E6%B8%AC%E8%A9%A6%E7%89%88/ |
| 「倉頡練習」Android App | 由淺入深拆字根 | 多階段 | https://briian.com/39113/ |

**共通缺口（推論）**：
1. 幾乎都是「答錯 → 顯示完整答案」二元提示，沒有**提示階梯**。
2. 拆字呈現多為靜態文字（水一弓口），很少把**字形部件與按鍵即時對應**（打 E 時「氵」亮起）。
3. 沒有長期間隔重複排程；練習清單靠使用者手動收藏。
4. 速成（首尾碼）與全碼的關係少有明確教學；i2Bopomo 是少數明確區分的。

---

## 3. 學習科學如何落到介面

### 3.1 檢索練習 > 再看一次

- Bjork：測驗（檢索）本身就是強力的記憶修改器；即使沒有回饋，檢索也比重讀有效；**即使先答錯，測驗也會增強後續學習的效果**（pretesting effect）。
  來源：https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf
- **UI 含義**：預設先讓學習者「試打」，再給提示；不要一開始就把碼攤在字旁邊（新字首次介紹除外）。

### 3.2 交錯練習與「流暢的錯覺」

- 區塊練習進步快，但隔天以隨機順序測驗時幾乎等於沒學；**Simon & Bjork (2001) 的研究正是學三種按鍵序列**：區塊練習組嚴重高估自己隔天的表現。
  來源：同上 Bjork 2011 PDF；https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-introducing-desirable-difficulties-into-practice-and-instruction-bjork-and-bjork.pdf
- **UI 含義**：新字根先以小區塊引入（建立初始模型），隨即混入舊字根交錯出題。介面要告訴使用者「交錯時變慢是正常的」，避免他們以為退步。

### 3.3 理想困難 vs 不理想困難；無錯學習

- 要求學習者在缺乏背景知識時硬生出答案，是「不理想的困難」，只會產生錯誤概念。
  來源：https://researchschool.org.uk/durrington/news/bjorks-desirable-difficulties
- **無錯學習（errorless learning）** 適用於「第一次接觸」：第一次見到「日＝A」時直接示範並讓手照打，避免把錯誤按鍵寫進程序記憶。之後才轉為檢索（推論，依上述原則）。

### 3.4 回饋的頻率要逐步淡出

- 「減少回饋」是被遺忘的理想困難：每次嘗試都立即糾正，學習者會變成乘客；應從支持性開始，**隨能力提升逐步淡出**，小錯讓學習者自我修正。
  來源：https://paulkirschner173727.substack.com/p/the-forgotten-desirable-difficulty
- **與「即時回饋」的調和（推論）**：倉頡的「按鍵對錯」屬運動層，必須即時（否則會練進錯誤動作）；但「拆字理由」屬概念層，可延後到一組題目結束後的總結。也就是**運動回饋即時、概念回饋延後**。

### 3.5 間隔重複（FSRS）

- FSRS 為每張卡估計「此刻能回想起的機率」，當機率降到目標保留率（預設 90%）時排入複習。保留率從 90% 提到 95%，下次複習間隔從約 10 天縮為約 4 天。
  來源：https://www.taalhammer.com/how-fsrs-works/ 、https://azri.app/fsrs/
- Anki 手冊提醒：保留率高於 90% 後工作量急升，高於 97% 會失控。
  來源：https://docs.ankiweb.net/manual/deck-options#desired-retention（轉引自 azri.app）
- 背景：https://domenic.me/fsrs/
- **UI 含義**：
  - 評分不必讓使用者按「Again/Hard/Good/Easy」——打字本身就是客觀評分：**錯誤 = Again；對但慢或用了提示 = Hard；對且在目標時間內 = Good；明顯快於目標 = Easy**（推論）。
  - 卡片單位應分層：字根卡、取碼規則卡、整字卡，各自排程。
  - 回應延遲本身就是困難度指標（較慢的成功檢索 = 較費力 = 記憶增強較多）。
    來源：https://pmc.ncbi.nlm.nih.gov/articles/PMC4480221/

### 3.6 運動學習與組塊：打字是雙迴路系統

- 熟練打字有**階層式控制**：外迴路處理「字」並看螢幕輸出，內迴路處理「鍵」並依手指回饋運作。
  來源：http://www.psy.vanderbilt.edu/faculty/logan/CrumpLoganScience2010.pdf 、https://www.researchgate.net/publication/232930729
- 熟練打字者會把常見字母序列組成記憶組塊；把他們「推回學習曲線」可揭露組塊。
  來源：https://pubmed.ncbi.nlm.nih.gov/23875575/ 、https://pubmed.ncbi.nlm.nih.gov/27336783/
- **倉頡含義（推論）**：
  - 新手階段：外迴路是「看字 → 拆字 → 想字根 → 找鍵」，非常慢；介面要幫忙「拆」。
  - 中期：常見部件變成碼段組塊（氵=E、亻=O、扌=Q、口=R、竹=H）。練習內容應刻意讓**同一部件在不同字中重複出現**，促進組塊形成。
  - 後期：整字變成一個運動程式（「明」= AB 一氣呵成）。此時的指標應是「字間停頓」，而不是單鍵速度。

### 3.7 精熟才解鎖、提示階梯（hint ladder）

- keybr 的「信心值變綠才解鎖」與 ngram-type 的「最低表現門檻」都是精熟學習（mastery learning）的介面實作（見 §1）。
- i2Bopomo 的「已完成 vs 首次獨立」是提示階梯的計分基礎。
- **建議的倉頡提示階梯（推論）**，每層都需刻意按鍵叫出（例如按 `?` 或停頓 N 秒後出現提示入口）：
  1. 第一層：**碼長**（4 個空格）。
  2. 第二層：**第一部件高亮**（在字上把「氵」上色），不給鍵。
  3. 第三層：**字根名稱**（水），不給鍵。
  4. 第四層：**鍵位**（E）。
  5. 第五層：完整拆解（水一弓口 / EMNR）＋取碼規則說明。
  每升一層，該題 FSRS 評分降一級。

### 3.8 連續天數、XP 與遊戲化的陷阱

- Duolingo 的連續天數已成為「榮譽徽章」，但可以花極少努力（甚至購買）維持；連續天數與 XP 被批評是商業策略多於學習。
  來源：https://uxdesign.cc/the-good-the-bad-and-the-ugly-of-duolingo-gamification-3a12f0e80dc7 、https://www.reddit.com/r/duolingo/comments/xf0y5s/unpopular_opinion_streaks_and_xp_are/
- 排行榜導致有人刷 XP 而忽略學習、有人因比不過而沮喪。
  來源：https://www.ludaxis.io/blog/gamification-in-apps-duolingo-case-study-2026
- 從自我決定論與黑暗模式角度的批判。來源：https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6846283
- 也有研究指出連續天數確實促進頻繁學習。來源：https://www.diva-portal.org/smash/get/diva2:1866808/FULLTEXT01.pdf
- **UI 含義（推論）**：
  - 以「**今日待複習已清空**」作為每日完成感，而非 XP。
  - 連續紀錄如要有，應**以週為單位、允許休息日**，不用損失恐懼語言（「你的火焰快熄了！」）。
  - 進度指標只用「記得住的字根／字數」（FSRS 保留率 ≥ 目標的卡），它不能被刷。

---

## 4. 鍵盤優先網頁的互動工程

### 4.1 延遲預算

- Nielsen：0.1 秒是「系統即時反應」與「直接操作感」的上限。
  來源：https://www.nngroup.com/articles/response-times-3-important-limits/ 、https://jakobnielsenphd.substack.com/p/time-scale-ux
- INP ≤ 200ms（第 75 百分位）為良好。
  來源：https://web.dev/articles/inp 、https://modpagespeed.com/core-web-vitals/inp/
- **打字訓練器的標準遠比 INP 嚴**：按鍵到畫面上色應在**同一影格**（60Hz 為 16.7ms）內完成。判定必須是同步純函式；儲存（IndexedDB）與網路同步要排到 `requestIdleCallback` 或批次寫入，**永不阻擋判定**（推論，亦符合本專案「逐字判定不可等待儲存或網路」的規範）。

### 4.2 IME 與組字事件

倉頡訓練器的特殊處：使用者**可能開著倉頡輸入法**，也可能是英文模式。兩種輸入要分開設計。

- `KeyboardEvent.isComposing` 在 `compositionstart` 至 `compositionend` 之間為 true，可用來避免組字中按 Enter 被誤判為送出。
  來源：https://www.programfarmer.com/en-US/articles/2025/frontend-cross-browser-keyboard-event-composition
- **Safari 的事件順序不同**：Chrome/Firefox 是 `keydown(isComposing=true) → compositionend`；Safari 是 `compositionend → keydown(isComposing=false)`，所以單靠 `isComposing` 在 Safari 會失效。
  來源：https://github.com/nearai/ironclaw/issues/1139 、https://bugs.webkit.org/show_bug.cgi?id=165004
- 組字期間的 keydown 常帶 `keyCode 229`；某些瀏覽器在 compositionend 後還會多送一次 keyup，需要旗標吞掉。
  來源：https://www.stum.de/2016/06/24/handling-ime-events-in-javascript/ 、https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event
- **建議架構（推論）**：
  - **碼練習模式**（打 EMNR）：期望 IME 關閉。用 `keydown` 的 `event.code`（KeyE）判定實體鍵，不受大小寫與 IME 字元影響。一偵測到 `isComposing` 或 `keyCode===229`，就立即顯示一行非彈窗提示：「偵測到輸入法開啟，請切換為英文（Shift 或 Ctrl+Space）」，並暫停判定，不記錄為錯誤。
  - **整字輸入模式**（真的用倉頡 IME 打出「河」）：監聽 `compositionend`／`beforeinput`（`inputType: insertCompositionText / insertText`）取得最終字元，以「提交的字元」判定；組字中的 Enter 一律不當作送出；加一個「剛結束組字」旗標處理 Safari 的順序。
  - 兩種模式在介面上要明確標示，因為兩者練的是不同技能（記碼 vs 實際打字含選字）。

### 4.3 焦點管理

- 練習頁進入即聚焦一個隱藏（但非 `display:none`）的輸入元素；點擊畫面任何地方都把焦點送回（推論）。
- 視窗失焦（`blur`）時，畫面中央出現「點擊或按任一鍵繼續」的半透明層，**並暫停計時**——Monkeytype 等站的常見做法（推論）。
- Tab 若用作「重來」，需提供 Esc 或其他方式讓鍵盤使用者跳出練習區，避免鍵盤陷阱（WCAG 2.1.2）。

### 4.4 動畫原則（Emil Kowalski 一系）

- **鍵盤觸發的動作不要動畫**；每天重複上百次的動作，動畫只會讓它感覺慢、延遲、與使用者動作脫節。
  來源：https://emilkowal.ski/ui/you-dont-need-animations 、https://emilkowal.ski/ui/great-animations
- UI 動畫一般低於 300ms；用 ease-out（開頭快，感覺較快）；按壓回饋可用 `scale(0.97)`。
  來源：https://emilkowal.ski/ui/7-practical-animation-tips
- 審查觸發條件：鍵盤捷徑上的動畫、無理由超過 300ms、快速觸發元素上的 keyframes。
  來源：https://www.ui-skills.com/skills/emilkowalski/review-animations
- 按鍵與列 hover 只允許 ≤ 150ms 的 opacity／background-color；錯誤晃動 300–400ms、不可彈跳。
  來源：https://github.com/Quegenx/agent-skills/blob/main/skills/web-ui/ui-animation/TIMING.md
- **倉頡應用（推論）**：每鍵回饋 = **瞬間變色，無 transition**；游標可用 ≤ 80ms 平滑移動；整字完成可有 ≤ 150ms 的淡色；**晃動只用在整字送出錯誤，不用在單鍵**（單鍵晃動會打斷節奏）。

### 4.5 減少動態效果

- 尊重 `prefers-reduced-motion`：前庭疾患者依賴它。
  來源：https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion 、https://architecture.lullabot.com/adr/20260522-reduced-motion-handling/
- 啟用時：游標改為瞬移；字根雨類遊戲改為靜態佇列；所有 transform 動畫改為 opacity 或直接切換。

### 4.6 無障礙與中文螢幕閱讀器

- `aria-live="polite"` 會等使用者閒置才朗讀，避免打斷；`assertive` 只用於關鍵錯誤。
  來源：https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions 、https://bati-itao.github.io/learning/esdc-self-paced-web-accessibility-course/module11/aria-live.html
- 狀態訊息的朗讀時機與焦點移動行為。來源：https://www.sarasoueidan.com/blog/accessible-notifications-with-aria-live-regions-part-1/
- **倉頡應用（推論）**：
  - **不要每鍵朗讀**（會把報讀器塞爆）。改為：出題時以 polite 朗讀「題目：河，四碼」；整字完成朗讀「正確」或「錯誤，正確為 水 一 弓 口」。
  - 字根以中文名稱（「水」）而非英文字母朗讀，並提供設定讓使用者選擇「字根名＋鍵名」。
  - 部件上色的資訊需有非顏色的替代（底線、編號），因為五色拆碼對色弱者不可用。
  - NVDA／VoiceOver 對單一中文字可能以字音讀出，造成同音混淆（如「日」「入」），可加 `aria-label="日，太陽的日"` 一類的詞（推論，需實測）。

### 4.7 行動裝置與虛擬鍵盤

- 倉頡碼練習本質需要實體鍵盤；手機上的虛擬鍵盤會帶來 IME、自動校正與自動大寫的干擾（推論）。
- 若支援行動裝置：隱藏輸入元素設 `autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" inputmode="latin"`（推論，需實測各平台）；或提供**站內的 24 鍵字根軟鍵盤**（大按鈕、字根與字母同列），讓手機成為「字根記憶」練習而非打字練習。
- 明確告訴使用者：手機版練的是「認字根」，桌機版練的是「手指記憶」。

---

## 5. 互動設計原則

以下規則均可量測或自動化測試。

### 手感與延遲

1. **每鍵判定 < 16ms**：從 `keydown` 到該格顏色變化須在同一影格內完成（以 Performance API 量測 p95 < 16ms）。判定為同步純函式，不 `await` 任何東西。
2. **儲存與同步不在關鍵路徑**：IndexedDB 寫入以批次（每 ≥ 1 秒或每題結束）於 idle 時執行；離線或同步失敗時，練習行為無任何差異（以網路斷線的 E2E 測試驗證）。
3. **單鍵回饋零動畫**：按鍵造成的顏色變化 `transition: none`；任何因按鍵產生的動畫 ≤ 150ms 且只動 `opacity`／`background-color`／`transform`。整字錯誤的晃動 ≤ 300ms，不彈跳。
4. **一鍵重來、無確認框**：練習中按 Esc（或設定的鍵）立即重來，≤ 1 影格清空，不出現「確定嗎？」。練習中不出現任何模態對話框；結果頁以同頁區塊淡入。
5. **第一個按鍵即開始**：沒有「開始」按鈕或倒數；計時從第一個有效按鍵起算；離開焦點即暫停計時並顯示「按任一鍵繼續」。

### 學習流程

6. **新字根先無錯示範、後檢索**：每個新字根第一次出現時，畫面直接顯示字根、鍵位與手指，要求照打 2–3 次；之後同一字根改以「隱藏答案」方式出題。
7. **提示必須主動索取，且分 5 層**：碼長 → 部件高亮 → 字根名 → 鍵位 → 完整拆解。每次只揭露一層；使用的最高層數會寫入該題紀錄，並降低其排程評分。測驗模式停用提示。
8. **區分「完成」與「獨立答對」**：任何提示一旦開啟，該題本工作階段就不計入獨立答對，事後關閉也一樣（參照 i2Bopomo）。進度指標只計獨立答對。
9. **精熟才解鎖**：下一組字根在「目前組每個字根近 N 次獨立答對率 ≥ 90%，且中位反應時間 ≤ 目標」時才解鎖；門檻與目前數值常駐顯示，讓使用者知道差多少。
10. **交錯出題比例可驗證**：新字根引入後，同一回合中舊內容至少佔 40%；同一題不連續出現。
11. **打字即評分，免自評**：錯 = Again；對但用提示或超時 = Hard；在目標時間內答對 = Good；明顯快於目標 = Easy。FSRS 目標保留率預設 90%，可調範圍 80–95%。
12. **運動回饋即時、概念回饋延後**：按鍵對錯即時上色；「為什麼這樣拆」的取碼規則說明在整字完成後或回合總結時才出現，不在打字途中跳出。
13. **錯誤要分類**：至少分辨「漏了中間碼」、「順序錯」、「部件拆錯」與「鍵位錯」四類，並各有專屬回饋文字；同一類錯誤累積後，自動排入針對性練習。

### 環境、無障礙與動機

14. **IME 狀態永遠可見**：碼練習中偵測到 `isComposing`／`keyCode 229` 時，200ms 內顯示一行非模態提示並暫停判定，不記錯；Safari 須另以 `compositionend` 旗標處理（以 Chrome、Firefox、Safari 三瀏覽器 E2E 驗證）。
15. **全程鍵盤可達、無鍵盤陷阱**：所有功能不需滑鼠；練習區有明確跳出鍵；焦點環在三種主題下對比 ≥ 3:1。
16. **減少動態效果時零位移動畫**：`prefers-reduced-motion: reduce` 下，所有 transform 動畫停用（以 CSS 稽核與視覺回歸測試驗證）。
17. **螢幕閱讀器不逐鍵朗讀**：出題與整字結果以 `aria-live="polite"` 朗讀，字根以中文名讀出；顏色資訊都有非顏色替代。
18. **不用損失恐懼**：不使用會「斷掉」的連續天數、生命值或排行榜作為主要動機；每日目標為「清空今日到期複習」，連續紀錄若有，以週計並允許休息日。

---

## 6. 三個讓倉頡練習器耳目一新的招牌互動

### 招牌一：「字會被打開」——部件即時點亮（Live Decomposition）

畫面中央的大字，在你按下每一個碼時，**對應的部件同步上色**：按 E，「氵」亮起；按 M、N、R，「可」的橫、弓形、口依序亮起。打錯時，該部件不亮，而是以描邊閃一下「應該是這裡」。這把「拆字」從腦中的抽象動作變成眼睛看得到、手指造成的因果。借用五色倉頡的顏色語言，但改為**由按鍵驅動**，而不是靜態圖解。熟練後可選擇關閉上色（回饋淡出），只在打錯時才顯示。
（技術：每字預先建立「碼位 → 部件 SVG path／筆畫索引」對應；上色為 class 切換，零動畫。）

### 招牌二：「碼段節奏」——以組塊為單位的韻律練習

依 Logan／Crump 與 Yamaguchi 的組塊研究，把常見碼段（氵E、亻O、扌Q、口R、竹H、卜口YR…）做成**節拍練習**：螢幕下方有一條極簡時間軸，以點顯示你每個按鍵的時間，**同一字內的按鍵應聚成一團，字與字之間留一個空隙**。目標不是快，而是讓字內節奏「黏在一起」。數週後，同一部件在不同字中的打法曲線會變得一致，這就是可視化的「手記住了」。它把肉眼看不到的程序記憶變成可見的進步，而且無法靠刷題作假。

### 招牌三：「霧中提示」——長按才會散開的提示階梯

提示不是一個按鈕，而是**蓋在答案上的一層霧**。卡住時按住空白鍵（或 `?`），霧依序散開：先露出碼長（四個格子），再部件上色，再字根名，再鍵位；**放開即停在當下那層**。按得越久，代價越大（該題排程降級，畫面角落以一條細線誠實顯示「用了 3/5 層提示」）。這讓「我要多少幫助」成為一個連續、自主、有感的選擇，而不是「看答案／不看答案」的二元懸崖；同時天然記錄了 i2Bopomo 式的「獨立答對」資料。`prefers-reduced-motion` 下，霧改為逐層瞬間切換。

---

## 附錄：來源清單

- keybr：https://www.keybr.com/ ｜ https://www.reddit.com/r/typing/comments/x6etm0/need_help_with_keybr/ ｜ https://groups.google.com/g/keybr/c/7_zoN0m3KFw ｜ https://y0sif.github.io/keybr-tui/ ｜ https://cosmickeys.app/en/vs/keybr ｜ https://www.reddit.com/r/typing/comments/17ql6cq/keybr_profile_explanation/
- Monkeytype：https://monkeytype.com/settings ｜ https://www.reddit.com/r/monkeytype/comments/thtg9b/ ｜ https://www.youtube.com/watch?v=EiKKeh8rwtA
- TypingClub／edclub：https://www.typingclub.com/sportal/program-3.game ｜ https://www.edclub.com/library/jungle-junior
- ngram-type：https://ranelpadon.github.io/ngram-type/
- 日文：https://realkana.com/ ｜ https://japanesetypingpractice.com/ ｜ https://community.wanikani.com/t/free-kana-typing-trainer-%E2%80%94-jis-layout-or-romaji-jlpt-n5-deck-and-now-wanikani-vocab-import/75438
- 韓文：https://www.hancomtaja.com/ko ｜ https://www.youtube.com/playlist?list=PLVcbaRdie__djN866JlWNbsRCIPW26vWe
- 五筆：https://www.keyspell.top/en/ ｜ https://typechinese.io/blog/wubi-typing-practice-plan
- 注音：https://worldofkeyboards.com/bopomofo ｜ https://www.type-mate.com/ ｜ https://typing.tw/
- 倉頡：https://www.cangjieworkbook.com/ ｜ https://www.i2bopomo.com/zh-TW/blog/how-to-practice-cangjie-typing ｜ https://www.xn--0vqu8au0tro7d.com/ ｜ https://fcjonline.com/index.php/tc/practice ｜ https://class.kh.edu.tw/22109/bulletin/msg_view/255 ｜ https://www.hkcards.com/cj/exercise-cangjie-all ｜ https://www.leungsir.net/ ｜ https://briian.com/39113/
- 學習科學：https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf ｜ https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-introducing-desirable-difficulties-into-practice-and-instruction-bjork-and-bjork.pdf ｜ https://pmc.ncbi.nlm.nih.gov/articles/PMC4480221/ ｜ https://researchschool.org.uk/durrington/news/bjorks-desirable-difficulties ｜ https://paulkirschner173727.substack.com/p/the-forgotten-desirable-difficulty
- FSRS：https://www.taalhammer.com/how-fsrs-works/ ｜ https://azri.app/fsrs/ ｜ https://domenic.me/fsrs/
- 運動學習：http://www.psy.vanderbilt.edu/faculty/logan/CrumpLoganScience2010.pdf ｜ https://pubmed.ncbi.nlm.nih.gov/23875575/ ｜ https://pubmed.ncbi.nlm.nih.gov/27336783/
- 遊戲化：https://uxdesign.cc/the-good-the-bad-and-the-ugly-of-duolingo-gamification-3a12f0e80dc7 ｜ https://www.ludaxis.io/blog/gamification-in-apps-duolingo-case-study-2026 ｜ https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6846283 ｜ https://www.diva-portal.org/smash/get/diva2:1866808/FULLTEXT01.pdf
- 延遲：https://www.nngroup.com/articles/response-times-3-important-limits/ ｜ https://web.dev/articles/inp
- IME：https://www.programfarmer.com/en-US/articles/2025/frontend-cross-browser-keyboard-event-composition ｜ https://github.com/nearai/ironclaw/issues/1139 ｜ https://bugs.webkit.org/show_bug.cgi?id=165004 ｜ https://www.stum.de/2016/06/24/handling-ime-events-in-javascript/ ｜ https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event
- 動畫：https://emilkowal.ski/ui/you-dont-need-animations ｜ https://emilkowal.ski/ui/great-animations ｜ https://emilkowal.ski/ui/7-practical-animation-tips ｜ https://www.ui-skills.com/skills/emilkowalski/review-animations ｜ https://github.com/Quegenx/agent-skills/blob/main/skills/web-ui/ui-animation/TIMING.md
- 無障礙：https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions ｜ https://www.sarasoueidan.com/blog/accessible-notifications-with-aria-live-regions-part-1/ ｜ https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion
