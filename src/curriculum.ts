import encoded from '../data/dictionary.json' with { type: 'json' }
import frequencyRows from '../data/common.json' with { type: 'json' }
import observedShapes from '../data/handbook-forms.json' with { type: 'json' }

export type Item = { id: string; glyph: string; codes: string[]; note?: string; prompt?: string }
export type Lesson = {
  id: string
  stage: number
  title: string
  objective: string
  body: string[]
  items: Item[]
  exam?: boolean
  diagram?: { src: string; alt: string }
}

export const dictionary: Record<string, string[]> = encoded
export const commonFrequency = new Map(frequencyRows as [string, number | null][])
export const lessons: Lesson[] = []
const letters = 'abcdefghijklmnopqrstuvwy'
const roots = '日月金木水火土竹戈十大中一弓人心手口尸廿山女田卜'
const families = ['哲理', '筆畫', '人體', '字形']
const clusters = ['日月金木水火土', '竹戈十大中一弓', '人心手口', '尸廿山女田卜']
const rootFor = (key: string) => (key === 'x' ? '難' : roots[letters.indexOf(key)])
const keyFor = (glyph: string) => letters[roots.indexOf(glyph)]
const keyNames = (code: string) => [...code].map(rootFor).join('')
export const character = (glyph: string): Item => {
  const codes = dictionary[glyph]
  if (!codes) throw new Error('未收錄的教材例字：' + glyph)
  return { id: 'char:' + glyph, glyph, codes }
}
const rootItem = (glyph: string): Item => ({
  id: 'root:' + keyFor(glyph),
  glyph,
  codes: [keyFor(glyph)],
})
function add(
  id: string,
  stage: number,
  title: string,
  objective: string,
  body: string[],
  items: Item[],
  exam = false,
) {
  const lesson: Lesson = { id, stage, title, objective, body, items, exam }
  lessons.push(lesson)
  return lesson
}
function testedCode(glyph: string, code: string) {
  if (!dictionary[glyph]?.includes(code))
    throw new Error('示例與五代碼表不符：' + glyph + ' ' + code)
}

// Teach the alphabet by family, preserving Y for 卜. X is taught in whole-character context.
for (const [index, group] of clusters.entries()) {
  const chunks = group.length <= 4 ? [group] : [group.slice(0, 4), group.slice(4)]
  for (const [part, chunk] of chunks.entries()) {
    const goal = [...chunk].map((g) => g + ' ' + keyFor(g).toUpperCase()).join('、')
    add(
      'root-' + (index + 1) + '-' + (part + 1),
      1,
      families[index] + '類・' + chunk,
      '看到字根就能按出對應的英文字母。',
      [
        goal + '。',
        '先指著螢幕上的字根念一次，再把手放回鍵盤。每個字根只按一鍵，按完就看下一個字。',
      ],
      [...chunk].map(rootItem),
    )
  }
  add(
    'root-review-' + index,
    1,
    families[index] + '類複習',
    '打亂順序後，仍能從形狀想起鍵位。',
    [
      '先遮住鍵盤上的字根標示，逐一回想。',
      [...group].map((g) => g + ' → ' + keyFor(g).toUpperCase()).join('　'),
    ],
    [...group].map(rootItem),
  )
}
add(
  'root-exam',
  1,
  '字根階段測驗',
  '在四類字根之間切換鍵位。',
  ['混合哲理、筆畫、人體、字形四類。按鍵後直接進入下一題。'],
  [...roots].map(rootItem),
  true,
)
add(
  'root-mixed',
  1,
  '鍵盤橫排綜合測驗',
  '離開字母排列，依鍵盤橫排回想全部字根。',
  ['先在心中走過 QWERTY 三排鍵位。卜在 Y，X 的難字規則會在漢字分割課出現。'],
  [...'qwertyuiopasdfghjklcvbnm'].map((k) => rootItem(rootFor(k))),
  true,
)

// Each marked letter locates the trained part in an attested full code. These are independent
// descriptions and original study prompts. The table of published families is cited in DATA_SOURCES.
type Shape = [key: string, observation: string, examples: string]
const shapes: Shape[] = [
  [
    'a',
    '日形可以壓扁成曰，也可以側轉。在「巴」先找橫躺的日形，再取向上收筆。',
    '書:lgA 冒:Abu 巴:Au 眉:Ahbu',
  ],
  [
    'b',
    '月形包含直立的肉旁、冂、冖、斜月與爫。「骨」上方的疊框和下方的肉月都用到月鍵。',
    '胃:wB 用:Bq 冠:Bmui 骨:Bbb 炙:Bf 采:Bd',
  ],
  [
    'c',
    '金旁以外，兩筆分開時有八、丷及伸向兩側的變體。看「只」下方與「弟」上方，兩處方向不同。',
    '只:rC 弟:Cnlh 谷:Cor 四:wC',
  ],
  [
    'd',
    '把木想成相交的枝幹。「才」先取橫與豎鉤形成的骨架；「子」最後取相交部分，「皮」則從起首辨認。',
    '材:Ddh 才:Dh 子:nD 皮:Dhe 五:mDm',
  ],
  [
    'e',
    '除了氵，水還可收成字底的小點筆；在「支」底部，又形合取水。「犀」尸下的散筆是五代水形。',
    '江:Em 各:hEr 支:jE 求:ijE 康:ilE 犀:sEhq',
  ],
  [
    'f',
    '注意灬、小形與倒置的分點。米的上半部與示的下半部都用火；看見火旁時也可直接取火。',
    '灰:kF 照:arF 尚:Fbr 米:Fd 示:mmF 不:mF',
  ],
  [
    'g',
    '分清士與土的橫畫長短；「吉」頂端和「仕」右側都可作土形取 G。部件的寫法與整字的輸入可能不同。',
    '吉:Gr 仕:oG 里:wG',
  ],
  [
    'h',
    '竹字頭、向左的單撇和相連的斜撇可用竹鍵。比較白字的第一筆與反字左上的斜形。',
    '竺:Hmm 白:Ha 牛:Hq 反:He 后:Hmr',
  ],
  [
    'i',
    '戈鍵也表示小點、厶及廣字內側上方的广。「台」由厶到口，「庫」先取广再進入車。',
    '台:Ir 庫:Ijwj 之:Ino 刃:shI',
  ],
  [
    'j',
    '橫豎交會是十。三筆屋頂宀也歸十；注意屋頂上有一點，和冖有所區別。',
    '古:Jr 安:Jv 守:Jdi 宋:Jd',
  ],
  [
    'k',
    '斜向交叉、乂形、疒形與右字的左上起勢都屬大鍵系列。看病字，先取左上整個病旁。',
    '右:Kr 文:yK 父:cK 病:Kmob',
  ],
  [
    'l',
    '直豎、豎穿多橫的肅筆輪廓與衣旁衤可取中鍵。在川字中從左向右觀察三筆，在被字中先看左旁。',
    '川:Lll 引:nL 書:Lga 盡:Lmfbt 被:Ldhe',
  ],
  [
    'm',
    '一鍵涵蓋橫畫、提、廠字的厂形與工形。石先取上方覆住口的形狀；空最後以工形收尾。',
    '旦:aM 刁:sM 原:Mhaf 石:Mr 空:jcM',
  ],
  [
    'n',
    '弓鍵有直鉤、橫折、魚字頭的刀形與几形等變體。色由刀形開頭，亢用收腳的几形結尾。',
    '丁:mN 今:oiN 色:Nau 乞:oN 亢:yhN',
  ],
  [
    'o',
    '單人旁、人字頭、臥人和向右伸展的捺筆都可能對應人。比較「知」的起筆和「尺」的收筆。',
    '仁:Omm 知:Okr 尺:sO 之:inO 兆:lmuO',
  ],
  [
    'p',
    '豎心旁、心字底、勹、匕形及伸出的斜鉤可取心。觀察慕的底部、代的右側及勺的外框。',
    '怕:Pha 慕:takP 旨:Pa 世:Pt 代:oiP 勺:Pi',
  ],
  [
    'q',
    '扌、豎穿兩橫與韋字下方的折形都屬手鍵。比較打字的手旁、夫字的上半和年字最後一碼。',
    '打:Qmn 夫:Qo 羊:tQ 降:nlheQ 年:oQ',
  ],
  [
    'r',
    '口鍵取小口形。巳的上方也以口起碼；注意圍住其他部件的大囗形通常取田。',
    '吹:Rno 官:jRlr 巳:Ru',
  ],
  [
    's',
    '認出尸、橫折、匚、耳首與長字頭形。五代在「乍」下部及「面」中採用橫豎帶短橫的尸形。',
    '己:Su 司:Smr 區:Srrr 長:Smv 耳:Sj 乍:oS 面:mwSl',
  ],
  [
    't',
    '廿、艹、並列直筆與皿的下緣都能形成廿形。豆底的兩點一橫也由廿鍵收束。',
    '昔:Ta 草:Taj 曲:Tw 虛:ypTm 皿:bT 豆:mrT',
  ],
  [
    'u',
    '山鍵可以是凵、向上彎的收筆或逆字中向上突出的部分。比較凶的外框及孔的末筆。',
    '凶:Uk 孔:ndU 逆:ytU 出:Uu',
  ],
  [
    'v',
    '女鍵包含巛、彎折、收字左側、鼠尾與衣腳。在巡字辨出三道折流，在表字找最下方的衣腳。',
    '巡:yVvv 亡:yV 收:Vlok 鼠:hxVyv 表:qmV 互:mVnm',
  ],
  [
    'w',
    '田形有外框囗、橫倒或壓扁的方框、母字外側的輪廓。先看框內有無別的部件，再處理內部。',
    '國:Wirm 黑:Wgf 母:Wyi 毋:Wj',
  ],
  [
    'y',
    '卜鍵變化成亠、上下兩點或辶。冬的末兩點與連字左下方的走之都可以用卜鍵表示。',
    '下:mY 充:Yihu 冬:heY 斗:Yj 連:Yjwj',
  ],
]

const shapeItems = new Map<string, Item[]>()
type LocatedShape = [page: number, glyph: string, markedCode: string, prompt: string]
function handbookEntries(key: string): LocatedShape[] {
  const input: unknown = Object.getOwnPropertyDescriptor(observedShapes, key)?.value
  if (!Array.isArray(input)) throw new Error('輔形表缺鍵：' + key)
  return input.map((entry: unknown) => {
    if (!Array.isArray(entry) || entry.length !== 4) throw new Error('輔形表欄位數有誤：' + key)
    const [page, glyph, marked, prompt] = entry
    if (
      !Number.isInteger(page) ||
      page < 34 ||
      page > 41 ||
      typeof glyph !== 'string' ||
      [...glyph].length !== 1 ||
      typeof marked !== 'string' ||
      !/^[a-yA-Y]{1,5}$/.test(marked) ||
      typeof prompt !== 'string' ||
      !prompt.trim() ||
      prompt.length > 240
    ) {
      throw new Error('輔形表資料有誤：' + key)
    }
    return [page, glyph, marked, prompt]
  })
}
const locatedItems = new Map<string, Item[]>()
for (const [key, observation, examples] of shapes) {
  const notes = []
  const items = []
  for (const pair of examples.split(' ')) {
    const [glyph, marked] = pair.split(':')
    const code = marked.toLowerCase()
    testedCode(glyph, code)
    const position = marked.indexOf(key.toUpperCase())
    if (position === -1) throw new Error('輔形例字缺少定位：' + pair)
    const note =
      glyph +
      ' → ' +
      [...code].map((k, i) => (i === position ? '【' + rootFor(k) + '】' : rootFor(k))).join('') +
      '（' +
      code.toUpperCase() +
      '）'
    notes.push(note)
    items.push({ ...character(glyph), note })
  }
  shapeItems.set(key, items)
  const locators = handbookEntries(key).map(([page, glyph, marked, prompt], index) => {
    const code = marked.toLowerCase()
    testedCode(glyph, code)
    if (marked.replace(/[a-z]/g, '') !== key.toUpperCase())
      throw new Error('觀察碼位不符：' + glyph)
    const position = marked.indexOf(key.toUpperCase())
    const parts = [...code]
      .map((value, n) => (n === position ? '【' + rootFor(value) + '】' : rootFor(value)))
      .join('')
    return {
      id: 'aux:handbook:' + key + (index + 1),
      glyph,
      prompt,
      codes: [key],
      note:
        glyph +
        ' → ' +
        parts +
        '（' +
        code.toUpperCase() +
        '）。觀察部位是第 ' +
        (position + 1) +
        ' 碼，見五代手冊第 ' +
        page +
        ' 頁。',
    }
  })
  locatedItems.set(key, locators)
  add(
    'shape-' + key,
    2,
    rootFor(key) + '鍵・字形應用',
    '在完整漢字裡找出「' + rootFor(key) + '」鍵的變形。',
    [
      observation,
      '括號標出本課觀察的部位。練習時請輸入例字的完整倉頡碼。',
      ...notes,
      ...locators.map((item) => '形體對照　' + item.glyph + '：' + item.prompt + ' ' + item.note),
    ],
    items,
  )
}
// Isolated symbols below are specifically *component* questions. For example 八 alone
// is HO, whereas the spread pair at the foot of 只 contributes C.
type Form = [key: string, form: string, anchor: string, position: number]
const componentTests: Form[][] = [
  [
    ['a', '曰', '書', 2],
    ['b', '冂', '用', 0],
    ['b', '冖', '冠', 0],
    ['b', '爫', '采', 0],
    ['c', '八', '只', 1],
    ['c', '丷', '弟', 0],
    ['e', '氵', '江', 0],
    ['e', '又', '支', 1],
    ['f', '灬', '照', 2],
    ['g', '士', '吉', 0],
  ],
  [
    ['h', '丿', '白', 0],
    ['h', '⺮', '竺', 0],
    ['i', '广', '庫', 0],
    ['i', '厶', '台', 0],
    ['j', '宀', '安', 0],
    ['k', '疒', '病', 0],
    ['l', '丨', '引', 1],
    ['l', '衤', '被', 0],
    ['m', '厂', '原', 0],
    ['m', '工', '空', 2],
    ['n', '几', '亢', 2],
  ],
  [
    ['o', '亻', '仁', 0],
    ['p', '忄', '怕', 0],
    ['p', '勹', '勺', 0],
    ['p', '⺗', '慕', 3],
    ['q', '扌', '打', 0],
    ['r', '口', '吹', 0],
  ],
  [
    ['s', '匚', '區', 0],
    ['t', '艹', '草', 0],
    ['u', '凵', '凶', 0],
    ['v', '巛', '巡', 1],
    ['w', '囗', '國', 0],
    ['y', '亠', '充', 0],
    ['y', '辶', '連', 0],
  ],
]
const allForms: Item[] = []
for (const [index, forms] of componentTests.entries()) {
  const items = forms.map(([key, glyph, anchor, position]) => {
    if (!dictionary[anchor].some((code) => code[position] === key))
      throw new Error('輔形與例字不符：' + glyph)
    return {
      id: 'aux:' + key + ':' + glyph,
      glyph,
      codes: [key],
      note: '在「' + anchor + '」中作部件時，取' + rootFor(key) + '（' + key.toUpperCase() + '）。',
    }
  })
  allForms.push(...items)
  add(
    'shape-recall-' + index,
    2,
    families[index] + '類・部件辨識',
    '只輸入畫面所示部件的單鍵。',
    [
      '請把每個字形視為漢字裡的一個部件。部件獨立成字時，全碼可能不同。',
      ...items.map((item) => item.glyph + '　' + item.note),
    ],
    items,
  )
}
add(
  'shape-pairs',
  2,
  '相似字形辨析',
  '比較外框、屋頂、點筆與交叉的位置。',
  [
    '口是小口，囗是國字的外圍。冂有兩條長側邊，宀的頂端多一點。',
    '八是往外分的兩筆，氵是左偏旁的三點。把近似的形狀放在一起時，先看筆數與開口方向。',
  ],
  allForms.filter((item) => '口囗冂冖宀八丷氵灬亠丨丿'.includes(item.glyph)),
)
for (const [index, cluster] of clusters.entries()) {
  const items = [...cluster].flatMap((glyph) => locatedItems.get(keyFor(glyph)) ?? [])
  add(
    'shape-locate-' + (index + 1),
    2,
    families[index] + '類・在字中認形',
    '依照觀察指令，只輸入指定部位所屬的鍵。',
    [
      '每一題都給一個完整的例字。先找題目指定的位置，再按一個對應鍵。',
      '每種手冊輔形各有一題。位置相近的筆畫請看是否帶鉤、開口朝向及上下相接處。',
    ],
    items,
  )
}
const locatedExam = [...locatedItems.values()].flatMap((items) =>
  items.length ? [items[items.length - 1]] : [],
)
add(
  'shape-locate-exam',
  2,
  '字中辨形綜合測驗',
  '從不同鍵族的例字回憶已學部位。',
  ['每題只按指定部位的對應鍵。R 在五代手冊只有主根，本測驗其餘 23 個鍵族各取一題。'],
  locatedExam,
  true,
)
add(
  'shape-exam',
  2,
  '輔助字形測驗',
  '看到獨立部件即可回憶鍵位。',
  ['本次只考部件鍵，不輸入獨體字的全碼。'],
  allForms,
  true,
)
add(
  'shape-applied-exam',
  2,
  '例字綜合測驗',
  '把剛辨認的輔形組回完整字碼。',
  ['每個題目都要輸入完整漢字的編碼。'],
  Array.from(shapeItems.values(), (examples) => examples[0]),
  true,
)

type SplitExample = [glyph: string, labels: string, groups: string]
type SplitLesson = [slug: string, title: string, principle: string, examples: SplitExample[]]
const division: SplitLesson[] = [
  [
    'left',
    '左右分割',
    '先找左右分開的形塊。左塊取完，才移到右塊。兩側形狀相同也要各打一次。',
    [
      ['明', '日 月', 'a b'],
      ['林', '木 木', 'd d'],
      ['休', '亻 木', 'o d'],
      ['朋', '月 月', 'b b'],
      ['好', '女 子', 'v nd'],
    ],
  ],
  [
    'above',
    '上下分割',
    '找能把字分成上下兩層的空隙。從上層開始，每一層保留自己的取碼方向。',
    [
      ['昌', '日 日', 'a a'],
      ['杏', '木 口', 'd r'],
      ['旦', '日 一', 'a m'],
      ['志', '士 心', 'g p'],
      ['苗', '艹 田', 't w'],
      ['苔', '艹 台', 't ir'],
    ],
  ],
  [
    'outside',
    '先外後內',
    '囗作字首時先按田，再輸入框裡的字身。書寫時最後補上的封口橫畫，這裡已包含在外框裡。',
    [
      ['困', '囗 木', 'w d'],
      ['囚', '囗 人', 'w o'],
      ['回', '囗 口', 'w r'],
      ['因', '囗 大', 'w k'],
      ['固', '囗 古', 'w jr'],
    ],
  ],
  [
    'connected',
    '整體字的四碼上限',
    '交錯連成一體時，依序找可保留的字形。通常最多四碼；超過四個取碼位置時，留下第一、第二、第三及末位。',
    [
      ['央', '豎 外框 大', 'l b k'],
      ['束', '木形 中豎', 'd l'],
      ['申', '豎 田形 豎', 'l w l'],
      ['事', '開頭 中豎 中形 收鉤', 'j l l n'],
      ['焉', '橫 上部 直豎 下點', 'm y l f'],
    ],
  ],
  [
    'feature',
    '精簡與完整',
    '一組筆畫可由完整字形涵蓋時，避免把它切成過多碎片。可行拆法同樣長時，先保留前面較完整的字形。',
    [
      ['王', '一 土', 'm g'],
      ['共', '廿 八', 't c'],
      ['卅', '廿 十', 't j'],
      ['夫', '手形 人形', 'q o'],
      ['青', '手形 橫 月', 'q m b'],
    ],
  ],
  [
    'head',
    '字首超過兩碼',
    '分體字的字首最多兩碼。「言」獨立輸入是 YMMR，成為字首時只留 YR。虫從 LMI 縮為 LI。',
    [
      ['語', '言 吾', 'yr mmr'],
      ['詩', '言 寺', 'yr gdi'],
      ['蝴', '虫 胡', 'li jrb'],
      ['蜻', '虫 青', 'li qmb'],
    ],
  ],
  [
    'body',
    '連體字身的三碼上限',
    '字身連在一起時最多三碼，過長就留首、次、尾。以埂字為例，更本身是 MLWK；放在土的右側，省去第三碼 W，保留 MLK。',
    [
      ['訴', '言 斥', 'yr hmy'],
      ['埂', '土 更', 'g mlk'],
      ['茅', '艹 矛', 't nih'],
      ['蟬', '虫 單', 'li rrj'],
    ],
  ],
  [
    'divided-body',
    '字身還可再分',
    '字身分成兩塊時仍只有三碼可用。第一塊只占一碼，後塊便能取首尾；第一塊已用兩碼，就從後塊取末碼。',
    [
      ['堤', '土 日 疋下形', 'g a mo'],
      ['靖', '立 青上 青下', 'yt qm b'],
      ['咐', '口 亻 寸', 'r o di'],
      ['揉', '扌 矛 木', 'q nh d'],
    ],
  ],
  [
    'inside',
    '包含省略',
    '遇到收碼上限，而且原本的尾碼被特定外框包住時，改取外框為尾。先判斷字首或字身是否真的需要省碼。',
    [
      ['耐', '而 寸', 'mb di'],
      ['需', '雨 而', 'mb mbl'],
      ['尊', '酋 寸', 'tw di'],
      ['船', '舟 右半', 'hy hnr'],
    ],
  ],
  [
    'compound',
    '複合字首',
    '有些看似可繼續切分的形體，在字首位置慣例上視為一個單位。合取人口，辰取一女，厭取一大。',
    [
      ['拿', '合 手', 'or q'],
      ['盒', '合 皿', 'or bt'],
      ['蜃', '辰 虫', 'mv lmi'],
      ['壓', '厭 土', 'mk g'],
    ],
  ],
  [
    'difficult',
    '難字鍵的固定位置',
    'X 代替指定形體中難以用普通字根表達的部分。從「臼」記住 HX，再觀察它在其他字中的位置。「難」字本身仍照字形取碼。',
    [
      ['臼', '起筆 難形', 'h x'],
      ['身', '起筆 難形 收筆', 'h x h'],
      ['齊', '頂 難形', 'y x'],
      ['鹿', '广 難形 匕形', 'i x p'],
      ['盥', '臼形 皿', 'hx bt'],
      ['難', '左部 隹', 'to og'],
    ],
  ],
  [
    'variants',
    '同字異碼',
    '地區字形、上游相容形式會使同一個字有數種可接受的編碼。先選一個能與所見字形對上的拆法。字典列出本平台接受的其他形式。',
    [
      ['四', '囗 分筆', 'w c'],
      ['海', '氵 臥人 母形', 'e o wy'],
      ['龜', '刀頭 難形 收尾', 'n x u'],
      ['船', '舟 右上 口', 'hy c r'],
    ],
  ],
]
const divisionItems: Item[] = []
const diagrams: Record<string, NonNullable<Lesson['diagram']>> = {
  left: {
    src: new URL('../data/left-right.svg', import.meta.url).href,
    alt: '明字由左向右分割，日 A 加上月 B 得 AB。',
  },
  above: {
    src: new URL('../data/top-bottom.svg', import.meta.url).href,
    alt: '杏字由上而下，木 D 加上口 R 得 DR。',
  },
  outside: {
    src: new URL('../data/outside-inside.svg', import.meta.url).href,
    alt: '困字先取外框囗 W，再取裡面的木 D，得到 WD。',
  },
}
const illustratedExample: Record<string, string> = {
  connected: '申',
  feature: '王',
  head: '語',
  body: '埂',
  'divided-body': '靖',
  inside: '需',
  compound: '拿',
  difficult: '鹿',
  variants: '海',
}
// The captions come from the audited curriculum literals. The branches link each visual
// component to its contribution in this word, including shortened heads and bodies.
function partDiagram([glyph, labels, groups]: SplitExample) {
  const parts = labels.split(' ')
  const codes = groups.toUpperCase().split(' ')
  const positions = parts.map((_, index) => 188 + (index + 0.5) * (320 / parts.length))
  const blocks = positions
    .map((x, i) => {
      const fill = i === 0 ? '#244640' : '#9c4b32'
      return `<path d="M95 65H140L${x} 31" fill="none" stroke="#9a9e92"/>
      <rect x="${x - 37}" y="18" width="74" height="28" fill="#f6f2e8"/>
      <text x="${x}" y="38" fill="${fill}" font-size="17">${parts[i]}</text>
      <path d="M${x} 49v12" stroke="${fill}"/><text x="${x}" y="81" fill="${fill}" font-family="monospace" font-size="24">${codes[i]}</text>`
    })
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 120"><rect width="620" height="120" fill="#f6f2e8"/>
    <g font-family="sans-serif" text-anchor="middle"><text x="62" y="82" fill="#283d38" font-size="51">${glyph}</text>${blocks}
    <text x="548" y="69" fill="#283d38" font-family="monospace" font-size="23">${codes.join('')}</text></g></svg>`
  const alt =
    glyph +
    '的取碼順序為' +
    parts.map((name, i) => name + ' ' + codes[i]).join('、') +
    '，全碼 ' +
    codes.join('') +
    '。'
  return { src: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg), alt }
}
for (const [slug, title, principle, examples] of division) {
  const items = examples.map(([glyph, labels, groups]) => {
    const names = labels.split(' ')
    const codes = groups.split(' ')
    if (names.length !== codes.length) throw new Error('分割例字標籤有誤：' + glyph)
    testedCode(glyph, codes.join(''))
    const parts = names.map((name, i) => name + '〔' + codes[i].toUpperCase() + '〕')
    return {
      ...character(glyph),
      note: glyph + ' → ' + parts.join(' ＋ ') + ' → ' + keyNames(codes.join('')),
    }
  })
  const lesson = add(
    'divide-' + slug,
    3,
    title,
    '依「' + title + '」說明，獨立完成整字取碼。',
    [principle, ...items.map((item) => item.note)],
    items,
  )
  const example = examples.find(([glyph]) => glyph === illustratedExample[slug])
  lesson.diagram = diagrams[slug] ?? (example && partDiagram(example))
  divisionItems.push(...items)
}
for (const [role, index] of [
  ['字首', 0],
  ['字身', 1],
] as const) {
  const items: Item[] = []
  for (const [, , , examples] of division.filter(([slug]) =>
    ['head', 'body', 'compound'].includes(slug),
  )) {
    for (const [glyph, labels, groups] of examples) {
      const code = groups.split(' ')[index]
      items.push({
        id: 'part:' + glyph + ':' + role,
        glyph,
        codes: [code],
        note:
          '本題只輸入' +
          role +
          '「' +
          labels.split(' ')[index] +
          '」在此處的編碼 ' +
          code.toUpperCase() +
          '。',
      })
    }
  }
  add(
    'part-' + index,
    3,
    role + '部位複習',
    '畫面顯示整字，只輸入其中的' + role + '碼。',
    [
      '每題只問' + role + '，先在心中劃出分割線。',
      ...items.slice(0, 3).map((item) => item.glyph + '　' + item.note),
    ],
    items,
  )
}
add(
  'divide-exam',
  3,
  '分割與取碼測驗',
  '自行選擇方向、分割點及省略位置。',
  ['從已學的結構題混合出題，每字輸入全碼後按空白鍵。'],
  [...new Map(divisionItems.map((item) => [item.id, item])).values()],
  true,
)

// Frequency bands preserve an auditable partition of the core. Within each band, shorter
// codes and single-code characters come first; ties retain descending corpus frequency.
const rankedGlyphs = [...commonFrequency.keys()]
export const bandSize = 160
for (let start = 0; start < rankedGlyphs.length; start += bandSize) {
  const band = Math.floor(start / bandSize) + 1
  // Fold the final eight characters into their own meaningful lesson.
  const members = rankedGlyphs.slice(start, start + bandSize)
  members.sort(
    (a, b) =>
      dictionary[a][0].length - dictionary[b][0].length ||
      Number(dictionary[a].length > 1) - Number(dictionary[b].length > 1),
  )
  const bandItems: Item[] = []
  for (let offset = 0; offset < members.length;) {
    const target = dictionary[members[offset]][0].length >= 4 ? 16 : 20
    const remaining = members.length - offset
    const count = remaining < target + 6 ? remaining : target
    const subset = members.slice(offset, offset + count)
    const items = subset.map(character)
    const lengths = items.map((item) => item.codes[0].length)
    const range =
      Math.min(...lengths) === Math.max(...lengths)
        ? lengths[0] + ' 碼'
        : Math.min(...lengths) + '～' + Math.max(...lengths) + ' 碼'
    const alternatives = items.filter((item) => item.codes.length > 1)
    const sample = items
      .slice(0, 3)
      .map(
        (item) =>
          item.glyph + ' → ' + keyNames(item.codes[0]) + '（' + item.codes[0].toUpperCase() + '）',
      )
    add(
      'common-' + band + '-' + offset,
      4,
      '常用字・' + subset.slice(0, 3).join('、'),
      '熟悉本組 ' + count + ' 個常用字的 ' + range + '取碼。',
      [
        '台灣語料中的常用字第 ' +
          (start + 1) +
          '～' +
          (start + members.length) +
          ' 位區間，同區間由較短的主要編碼開始。' +
          (members.some((g) => commonFrequency.get(g) === null)
            ? ' 本組包含語料未觀測到的教育部常用字，統一放在末段。'
            : ''),
        ...sample,
        alternatives.length
          ? '異碼對照　' +
            alternatives
              .slice(0, 3)
              .map((i) => i.glyph + ' ' + i.codes.map((c) => c.toUpperCase()).join('／'))
              .join('　')
          : '先在心中拆出字形，再一次送出全碼。',
      ],
      items,
    )
    bandItems.push(...items)
    offset += count
  }
  if (bandItems.length >= 32) {
    const review = bandItems.filter((_, i) => i % 7 === (band - 1) % 7)
    add(
      'common-exam-' + band,
      4,
      '常用字第 ' + band + ' 組測驗',
      '交錯練習同一頻段的短碼、長碼與異碼字。',
      ['範圍限於本頻段已教字，每個字可使用任一個已收錄的編碼。'],
      review,
      true,
    )
  }
}
const allExamItems = rankedGlyphs.filter((_, i) => i % 113 === 0).map(character)
add(
  'final-exam',
  4,
  '全階段綜合測驗',
  '將字根、輔形、分割和難字規則應用在不同字頻的常用字。',
  ['題庫從教育部 4,808 字各頻段等距取樣。遇到錯字時先完成測驗，再到收藏複習。'],
  allExamItems,
  true,
)
