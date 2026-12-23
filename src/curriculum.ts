import encoded from '../data/dictionary.json' with { type: 'json' }
import frequencyRows from '../data/common.json' with { type: 'json' }
import observedShapes from '../data/handbook-forms.json' with { type: 'json' }
import auxGroups from '../data/aux-groups.json' with { type: 'json' }

export type Item = { id: string; glyph: string; codes: string[]; note?: string; prompt?: string }
export type Lesson = {
  id: string
  stage: number
  title: string
  objective: string
  body: string[]
  items: Item[]
  exam?: boolean
  section?: string
  diagram?: { src: string; alt: string }
}

export const dictionary: Record<string, string[]> = encoded
export const commonFrequency = new Map(frequencyRows as [string, number | null][])
export const lessons: Lesson[] = []
// Lessons are grouped under the section that was current when add() ran.
let section = ''
const letters = 'abcdefghijklmnopqrstuvwy'
const roots = '日月金木水火土竹戈十大中一弓人心手口尸廿山女田卜'
const families = ['哲理', '筆畫', '人體', '字形']
const clusters = ['日月金木水火土', '竹戈十大中一弓', '人心手口', '尸廿山女田卜']
const rootFor = (key: string) => (key === 'x' ? '難' : roots[letters.indexOf(key)])
const keyNames = (code: string) => [...code].map(rootFor).join('')
export const character = (glyph: string): Item => {
  const codes = dictionary[glyph]
  if (!codes) throw new Error('未收錄的教材例字：' + glyph)
  return { id: 'char:' + glyph, glyph, codes }
}
function add(
  id: string,
  stage: number,
  title: string,
  objective: string,
  body: string[],
  items: Item[],
  exam = false,
) {
  const lesson: Lesson = { id, stage, title, objective, body, items, exam, section }
  lessons.push(lesson)
  return lesson
}
function testedCode(glyph: string, code: string) {
  if (!dictionary[glyph]?.includes(code))
    throw new Error('示例與五代碼表不符：' + glyph + ' ' + code)
}

// Stage one follows the workbook rhythm: two new keys per lesson, a review after each pair of
// lessons, a review and an exam per family, and cumulative exams across families. Whole
// characters only use keys that are already taught and come from the MOE common list, in
// Taiwan corpus frequency order.
const rootKey = (key: string): Item => ({ id: 'root:' + key, glyph: rootFor(key), codes: [key] })
const rankedCommon = [...commonFrequency.keys()]
function wordsFor(
  learned: Set<string>,
  focus: Set<string>,
  count: number,
  skip = new Set<string>(),
) {
  const picked: Item[] = []
  for (const glyph of rankedCommon) {
    if (picked.length >= count) break
    if (roots.includes(glyph) || skip.has(glyph)) continue
    const fits = (dictionary[glyph] ?? []).find(
      (code) =>
        code.length >= 2 &&
        !code.startsWith('x') &&
        [...code].every((k) => learned.has(k)) &&
        [...code].some((k) => focus.has(k)),
    )
    if (fits) {
      skip.add(glyph)
      picked.push({
        ...character(glyph),
        note: glyph + ' → ' + keyNames(fits) + '（' + fits.toUpperCase() + '）',
      })
    }
  }
  return picked
}
type RootStep = [id: string, title: string, kind: 'learn' | 'review' | 'exam', keys: string]
const rootPlan: [string, RootStep[]][] = [
  [
    '哲理類：日月金木水火土',
    [
      ['root-1-1', '哲理 1：日月', 'learn', 'ab'],
      ['root-1-2', '哲理 2：金木', 'learn', 'cd'],
      ['root-1-r1', '複習日月金木', 'review', 'abcd'],
      ['root-1-3', '哲理 3：水火', 'learn', 'ef'],
      ['root-1-4', '哲理 4：土', 'learn', 'g'],
      ['root-1-r2', '複習水火土', 'review', 'efg'],
      ['root-1-review', '哲理複習', 'review', 'abcdefg'],
      ['root-1-exam', '哲理考試', 'exam', 'abcdefg'],
    ],
  ],
  [
    '筆畫類：竹戈十大中一弓',
    [
      ['root-2-1', '筆畫 1：竹戈', 'learn', 'hi'],
      ['root-2-2', '筆畫 2：十大', 'learn', 'jk'],
      ['root-2-r1', '複習竹戈十大', 'review', 'hijk'],
      ['root-2-3', '筆畫 3：中一', 'learn', 'lm'],
      ['root-2-4', '筆畫 4：弓', 'learn', 'n'],
      ['root-2-r2', '複習中一弓', 'review', 'lmn'],
      ['root-2-review', '筆畫複習', 'review', 'hijklmn'],
      ['root-2-exam', '筆畫考試', 'exam', 'hijklmn'],
      ['root-12-exam', '哲理、筆畫綜合考試', 'exam', 'abcdefghijklmn'],
    ],
  ],
  [
    '人體類：人心手口',
    [
      ['root-3-1', '人體 1：人心', 'learn', 'op'],
      ['root-3-2', '人體 2：手口', 'learn', 'qr'],
      ['root-3-review', '人體複習', 'review', 'opqr'],
      ['root-3-exam', '人體考試', 'exam', 'opqr'],
      ['root-123-exam', '哲理、筆畫、人體綜合考試', 'exam', 'abcdefghijklmnopqr'],
    ],
  ],
  [
    '字形類：尸廿山女田卜',
    [
      ['root-4-1', '字形 1：尸廿', 'learn', 'st'],
      ['root-4-2', '字形 2：山女', 'learn', 'uv'],
      ['root-4-3', '字形 3：田卜', 'learn', 'wy'],
      ['root-4-r1', '複習尸廿山女田卜', 'review', 'stuvwy'],
      ['root-4-review', '字形複習', 'review', 'stuvwy'],
      ['root-4-exam', '字形考試', 'exam', 'stuvwy'],
      ['root-all-exam', '四類字根綜合考試', 'exam', letters],
    ],
  ],
  [
    '特殊鍵：難',
    [
      ['root-x', '難字鍵 X', 'learn', 'x'],
      ['root-exam', '字根總考試', 'exam', letters + 'x'],
    ],
  ],
]
const familyOf = (key: string) =>
  families[clusters.findIndex((c) => c.includes(rootFor(key)))] ?? '特殊'
const learned = new Set<string>()
const usedWords = new Set<string>()
const taught = new Map<string, Item>()
for (const [heading, steps] of rootPlan) {
  section = heading
  for (const [id, title, kind, keyList] of steps) {
    const keys = [...keyList]
    const focus = new Set(keys)
    if (kind === 'learn') keys.forEach((k) => learned.add(k))
    const radicals = keys.map(rootKey)
    const goal = keys.map((k) => rootFor(k) + ' ' + k.toUpperCase()).join('、')
    if (kind === 'learn') {
      const words = wordsFor(learned, focus, 6, usedWords)
      const body =
        id === 'root-x'
          ? [
              '難 X：X 代替某些難以用一般字根表達的形體，例如「臼」取 HX、「齊」取 YX。「難」字本身仍依字形取碼。',
              '先記住幾個常見位置，在漢字分割課會再說明完整規則。',
            ]
          : [
              '本課新鍵：' + goal + '。這些是' + familyOf(keys[0]) + '類字根。',
              '先看字根按一鍵；後半段用已學的字根組成常用字，打完全碼後按空白鍵。',
            ]
      add(
        id,
        1,
        title,
        '看到字根就能按出對應的英文字母，並用已學字根打出常用字。',
        [...body, ...words.map((w) => w.note!)],
        [...radicals, ...words],
      )
      words.forEach((w) => taught.set(w.id, w))
    } else {
      const words =
        kind === 'exam'
          ? [...taught.values()]
              .filter((w) => w.codes.some((c) => [...c].some((k) => focus.has(k))))
              .slice(-10)
          : wordsFor(learned, focus, 8, new Set())
      words.forEach((w) => taught.set(w.id, w))
      add(
        id,
        1,
        title,
        kind === 'exam' ? '不看提示，在打亂的順序下回想鍵位。' : '打亂順序後，仍能從形狀想起鍵位。',
        kind === 'exam'
          ? ['範圍：' + keys.map(rootFor).join('') + '。測驗不顯示答案，結束後再看錯題。']
          : ['範圍：' + goal + '。', '先遮住鍵盤上的字根標示，逐一回想，再用已學字根打出常用字。'],
        [...radicals, ...words],
        kind === 'exam',
      )
    }
  }
}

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
    '國:Wirm 黑:Wgf 母:Wyi 毋:Wjh',
  ],
  [
    'y',
    '卜鍵變化成亠、上下兩點或辶。冬的末兩點與連字左下方的走之都可以用卜鍵表示。',
    '下:mY 充:Yihu 冬:heY 斗:Yj 連:Yjwj',
  ],
]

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

const observations = new Map<string, string>()
const curated = new Map<string, Item>()
const locatedItems = new Map<string, Item[]>()
const markedNote = (glyph: string, code: string, key: string) =>
  glyph +
  ' → ' +
  [...code].map((k) => (k === key ? '【' + rootFor(k) + '】' : rootFor(k))).join('') +
  '（' +
  code.toUpperCase() +
  '）'
for (const [key, observation, examples] of shapes) {
  observations.set(key, observation)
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
    curated.set(key + glyph, { ...character(glyph), note })
  }
  locatedItems.set(
    key,
    handbookEntries(key).map(([page, glyph, marked, prompt], index) => {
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
    }),
  )
}
const formItems = new Map<string, Item[]>()
for (const [key, glyph, anchor, position] of componentTests.flat()) {
  if (!dictionary[anchor].some((code) => code[position] === key))
    throw new Error('輔形與例字不符：' + glyph)
  formItems.set(key, [
    ...(formItems.get(key) ?? []),
    {
      id: 'aux:' + key + ':' + glyph,
      glyph,
      codes: [key],
      note: '在「' + anchor + '」中作部件時，取' + rootFor(key) + '（' + key.toUpperCase() + '）。',
    },
  ])
}
const chineseNumber = (n: number) => '一二三四五六七八'[n - 1] ?? String(n)
// Example rows per key follow the order of the forms table in the reference notes; each row
// becomes one lesson. A, with only two rows, splits its first row as the workbook does.
const groupsFor = (key: string): string[] => {
  const rows: string[] = Object.getOwnPropertyDescriptor(auxGroups, key)?.value ?? []
  if (!rows.length) throw new Error('輔形分組缺鍵：' + key)
  if (key === 'a') return [rows[0].slice(0, 3), rows[0].slice(3), ...rows.slice(1)]
  return rows
}
const auxByKey = new Map<string, Item[]>()
for (const key of letters) {
  const name = rootFor(key)
  section = name + '字輔助字形'
  const rows = groupsFor(key)
  const located = [...(locatedItems.get(key) ?? [])]
  const forms = [...(formItems.get(key) ?? [])]
  const extras = [...curated.entries()].filter(([k]) => k[0] === key).map(([, item]) => item)
  const all: Item[] = []
  rows.forEach((row, index) => {
    const glyphs = [...row]
    const words = glyphs.map((glyph) => {
      const own = curated.get(key + glyph)
      if (own) return own
      const code = dictionary[glyph].find((c) => c.includes(key))!
      return { ...character(glyph), note: markedNote(glyph, code, key) }
    })
    const last = index === rows.length - 1
    const take = <T extends Item>(list: T[], fits: (item: T) => boolean) => {
      const chosen = list.filter((item) => last || fits(item))
      for (const item of chosen) list.splice(list.indexOf(item), 1)
      return chosen
    }
    const shapesHere = take(forms, (item) =>
      glyphs.some((g) => item.note?.includes('「' + g + '」')),
    )
    const locHere = take(located, (item) => glyphs.includes(item.glyph))
    const curatedHere = take(extras, (item) => glyphs.includes(item.glyph))
    const items = [
      ...shapesHere,
      ...words,
      ...curatedHere.filter((item) => !words.includes(item)),
      ...locHere,
    ]
    if (index === 0 && forms.length) items.unshift(...forms.splice(0, 1))
    all.push(...items)
    add(
      'aux-' + key + '-' + (index + 1),
      2,
      name + '字輔助字形（' + chineseNumber(index + 1) + '）',
      '在完整漢字裡認出「' + name + '」的變形，輸入整字的倉頡碼。',
      [
        observations.get(key) ?? '',
        '【】標出本課觀察的字根位置。整字題請輸入完整倉頡碼並按空白鍵；單一部件題只按一鍵。',
        ...items.map(
          (item) =>
            (item.prompt ? '形體對照　' + item.glyph + '：' + item.prompt + ' ' : '') + item.note,
        ),
      ],
      items,
    )
  })
  auxByKey.set(key, all)
  add(
    'aux-' + key + '-exam',
    2,
    name + '字輔助字形測驗',
    '不看提示，辨認「' + name + '」的各種變形。',
    ['範圍：本組各課的例字與部件。測驗不顯示答案，結束後再看錯題。'],
    [...new Map(all.map((item) => [item.id, item])).values()],
    true,
  )
}
// Six stroke families that learners often confuse, then a mixed exam.
section = '易混淆的輔助字形'
const confusable: [slug: string, title: string, keys: string, hint: string][] = [
  ['vertical', '豎與豎鉤', 'ln', '直豎取中 L；末端帶鉤的豎多取弓 N。先看收筆有沒有鉤。'],
  ['slant', '撇與斜筆', 'hkv', '單獨的撇取竹 H；交叉的斜筆多屬大 K；轉折的斜筆則看是否屬於女 V。'],
  ['dot', '點與捺', 'iyo', '小點取戈 I；字頂的點或亠取卜 Y；向右下伸展的捺常屬人 O。'],
  ['turn', '橫折', 'nsb', '橫折鉤取弓 N；方正的橫折取尸 S；兩側下垂的框形取月 B。'],
  ['hook', '彎鉤', 'nv', '向下彎的鉤多取弓 N；連續彎折的筆形取女 V。'],
  ['stroke', '撇、點、橫', 'him', '撇取竹 H、點取戈 I、橫取一 M。三者常一起出現在字頭。'],
]
const confusableItems: Item[] = []
for (const [slug, title, keys, hint] of confusable) {
  const items = [...keys].flatMap((key) => [
    ...(formItems.get(key) ?? []),
    ...(locatedItems.get(key) ?? []).slice(0, 3),
    ...(auxByKey.get(key) ?? []).filter((item) => item.id.startsWith('char:')).slice(0, 2),
  ])
  const unique = [...new Map(items.map((item) => [item.id, item])).values()]
  confusableItems.push(...unique)
  add(
    'aux-diff-' + slug,
    2,
    '辨析：' + title,
    '分辨外形相近、卻屬於不同字根的筆形。',
    [
      hint,
      ...unique.map(
        (item) => (item.prompt ? item.glyph + '：' + item.prompt + ' ' : '') + item.note,
      ),
    ],
    unique,
  )
}
add(
  'aux-diff-exam',
  2,
  '易混淆字形測驗',
  '在不同字中判斷相近筆形所屬的鍵。',
  ['範圍：前六課的例字與部件。測驗不顯示答案。'],
  [...new Map(confusableItems.map((item) => [item.id, item])).values()],
  true,
)

// Stage three. Each example lists the parts in input order and the code each part contributes;
// the joined code must be one of the dictionary's codes for the character.
type SplitExample = [glyph: string, labels: string, groups: string]
type SplitLesson = [slug: string, title: string, principle: string, examples: SplitExample[]]
const splitPlan: [string, SplitLesson[], string][] = [
  [
    '組合字：字首與字身',
    [
      [
        'left',
        '左右形',
        '能從中間切成左右兩塊的字，左塊是字首，右塊是字身。字首最多取兩碼（首、尾），字身最多取三碼（首、次、尾）。兩塊形狀相同也要各打一次。',
        [
          ['明', '日 月', 'a b'],
          ['林', '木 木', 'd d'],
          ['好', '女 子', 'v nd'],
          ['休', '亻 木', 'o d'],
          ['地', '土 也', 'g pd'],
          ['語', '言 吾', 'yr mmr'],
          ['詩', '言 寺', 'yr gdi'],
        ],
      ],
      [
        'above',
        '上下形',
        '能切成上下兩層的字，上層是字首，下層是字身，取碼次序由上而下。',
        [
          ['昌', '日 日', 'a a'],
          ['杏', '木 口', 'd r'],
          ['早', '日 十', 'a j'],
          ['志', '士 心', 'g p'],
          ['苗', '艹 田', 't w'],
          ['字', '宀 子', 'j nd'],
        ],
      ],
      [
        'extend-l',
        '延伸分割（L 形）',
        '辶、廴這類從左下托住整個字的部件，作為字首先取，再取被托住的字身。',
        [
          ['道', '辶 首', 'y thu'],
          ['這', '辶 言', 'y ymr'],
          ['近', '辶 斤', 'y hml'],
          ['連', '辶 車', 'y jwj'],
          ['建', '廴 聿', 'nk lq'],
        ],
      ],
      [
        'extend-tl',
        '延伸分割（厂 形）',
        '厂、广、疒、户這類蓋住左上方的部件是字首，裡面右下方的部分是字身。',
        [
          ['原', '厂 泉形', 'm haf'],
          ['店', '广 占', 'i yr'],
          ['床', '广 木', 'i d'],
          ['病', '疒 丙', 'k mob'],
          ['房', '户 方', 'hs yhs'],
        ],
      ],
      [
        'extend-tr',
        '延伸分割（勹 形）',
        '勹、𠃌這類從右上方包住的部件先取，再取被包住的部分。',
        [
          ['句', '勹 口', 'p r'],
          ['勾', '勹 厶', 'p i'],
          ['包', '勹 巳', 'p ru'],
          ['司', '𠃌形 口', 'sm r'],
          ['可', '丁形 口', 'mn r'],
        ],
      ],
      [
        'enclose-r',
        '三面包圍（匚 形）',
        '開口向右的匚取尸 S，先取外框，再取框內的部分。',
        [
          ['區', '匚 品', 's rrr'],
          ['匠', '匚 斤', 's hml'],
          ['匹', '匚 儿', 's c'],
        ],
      ],
      [
        'enclose-d',
        '三面包圍（冂 形）',
        '開口向下的冂取月 B，先取外框，再取框內的部分。門字框也是先外後內。',
        [
          ['同', '冂 一口', 'b mr'],
          ['周', '冂 吉', 'b gr'],
          ['岡', '冂 山形', 'b tu'],
          ['問', '門 口', 'an r'],
        ],
      ],
      [
        'enclose-u',
        '三面包圍（凵 形）',
        '開口向上的凵取山 U，先取外框，再取框內的部分。',
        [
          ['凶', '凵 乂', 'u k'],
          ['函', '凵形 內部', 'u ne'],
          ['出', '凵 凵', 'u u'],
        ],
      ],
      [
        'enclose-m',
        '山形包圍',
        '外框像山字一樣從下方與兩側圍住內部時，先取外框，再取內部。',
        [['幽', '山形 幺幺', 'u vii']],
      ],
      [
        'outside',
        '四面包圍（囗 形）',
        '四面圍住的囗取田 W。先取外框，再取框內的部分；書寫時最後補上的底橫已包含在外框裡。',
        [
          ['困', '囗 木', 'w d'],
          ['回', '囗 口', 'w r'],
          ['因', '囗 大', 'w k'],
          ['國', '囗 或', 'w irm'],
          ['園', '囗 袁', 'w grv'],
        ],
      ],
    ],
    '組合字測驗（字首與字身）',
  ],
  [
    '組合字：次字首與次字身',
    [
      [
        'divided-lr',
        '字身為左右形',
        '字身還能再分成左右兩塊時，前一塊是次字首、後一塊是次字身。字身仍只有三碼可用：次字首取首尾兩碼，次字身只取末碼。',
        [
          ['謝', '言 身 寸', 'yr hh i'],
          ['湖', '氵 古 月', 'e jr b'],
          ['樹', '木 壴形 寸', 'd gt i'],
        ],
      ],
      [
        'divided-tb',
        '字身為上下形',
        '字身可再分成上下兩層時，同樣由上層取首尾、下層取末碼。次字首只有一碼時，次字身就能取首尾兩碼。',
        [
          ['晴', '日 龶 月', 'a qm b'],
          ['靖', '立 龶 月', 'yt qm b'],
          ['堤', '土 日 疋', 'g a mo'],
        ],
      ],
      [
        'divided-ex',
        '字身為延伸形',
        '字身本身是延伸形（例如廴包住聿）時，也照次字首、次字身的順序取碼。',
        [
          ['健', '亻 廴 聿', 'o nk q'],
          ['挺', '扌 廴 壬', 'q nk g'],
          ['誕', '言 廴 正', 'yr nk m'],
        ],
      ],
    ],
    '次字首與次字身測驗',
  ],
  [
    '整體字',
    [
      [
        'whole',
        '什麼是整體字',
        '筆畫互相交錯、切不開的字是整體字，最多取四碼：首、次、三、尾。',
        [
          ['申', '豎 田形 豎', 'l w l'],
          ['央', '豎 冂形 大', 'l b k'],
          ['東', '木 田形', 'd w'],
          ['本', '木 一', 'd m'],
          ['事', '十形 豎 中形 鉤', 'j l l n'],
        ],
      ],
      [
        'whole-dot',
        '點的相連',
        '點與其他筆畫相連時一起視為整體，依字形由上而下、由左而右取碼。',
        [
          ['太', '大 點', 'k i'],
          ['犬', '點 大', 'i k'],
          ['主', '點 土', 'y g'],
          ['玉', '一 土 點', 'm g i'],
          ['丸', '九形 點', 'kn i'],
        ],
      ],
      [
        'whole-stroke',
        '橫、撇的相連',
        '橫與撇交接成一體時，常見的組合取大 K，例如左、右、有、在、布的起筆。',
        [
          ['左', '大形 工形', 'k m'],
          ['右', '大形 口', 'k r'],
          ['有', '大形 月', 'k b'],
          ['在', '大形 豎 土', 'k l g'],
          ['石', '一形 口', 'm r'],
        ],
      ],
      [
        'whole-up',
        '向上相連（八字形）',
        '下方的八字向上連到上半部時，整個字視為一體；八字形取金 C。',
        [
          ['共', '廿 八', 't c'],
          ['其', '廿 一 一 八', 't m m c'],
          ['典', '廿形 冂形 八', 't b c'],
          ['六', '亠 八', 'y c'],
        ],
      ],
      [
        'whole-down',
        '向下相連與蓋形分離',
        '橫畫向下連到其他筆畫時是整體字；宀、冖這類蓋在上面但不相連的部件，則當成字首分開取碼。',
        [
          ['不', '一 火形', 'm f'],
          ['下', '一 卜', 'm y'],
          ['天', '一 大', 'm k'],
          ['安', '宀 女', 'j v'],
          ['冠', '冖 元 寸', 'b mu i'],
        ],
      ],
      [
        'whole-solid',
        '完整個體字',
        '字形本身就是字根，或只由一兩個完整字根構成時，直接取那些字根。',
        [
          ['王', '一 土', 'm g'],
          ['目', '月 山', 'b u'],
          ['井', '廿 廿', 't t'],
          ['果', '田 木', 'w d'],
          ['母', '田形 卜 戈', 'w y i'],
        ],
      ],
    ],
    '整體字測驗',
  ],
  [
    '取碼原則',
    [
      [
        'simple',
        '簡單原則',
        '同一組筆畫有多種拆法時，選碼數最少的拆法。',
        [
          ['王', '一 土', 'm g'],
          ['夫', '手形 人形', 'q o'],
          ['天', '一 大', 'm k'],
          ['井', '廿 廿', 't t'],
        ],
      ],
      [
        'complex',
        '繁碼優先',
        '碼數相同時，前面的字根盡量包含較多筆畫。',
        [
          ['生', '竹 手 一', 'h q m'],
          ['失', '竹 手 人', 'h q o'],
          ['午', '人形 十', 'o j'],
          ['矢', '人形 大', 'o k'],
        ],
      ],
      [
        'feature',
        '保留完整字型',
        '能拆出完整字根的，不把它切成碎片；被貫穿的部分也盡量保留成完整字形。',
        [
          ['東', '木 田形', 'd w'],
          ['未', '十形 木', 'j d'],
          ['末', '木 十形', 'd j'],
          ['共', '廿 八', 't c'],
        ],
      ],
      [
        'corner',
        '轉角分則',
        '筆畫在轉角處相連時，於轉角處分開，前段與後段各取一個字根。',
        [
          ['己', '尸形 山形', 's u'],
          ['巴', '日形 山形', 'a u'],
          ['互', '一 女形 弓 一', 'm v n m'],
        ],
      ],
      [
        'symmetry',
        '對稱分則',
        '左右對稱的字，依由左而右、由上而下的順序，左右兩側對應的筆形各自取碼。',
        [
          ['兆', '中形 一 山形 人形', 'l m u o'],
          ['坐', '人 人 土', 'o o g'],
          ['乖', '竹 十 中 心形', 'h j l p'],
          ['非', '中形 一 尸 卜', 'l m s y'],
        ],
      ],
      [
        'cross',
        '交叉貫穿',
        '一筆貫穿幾個部件時，貫穿的部分保持完整，依由上而下、由左而右的順序取碼。例如「串」視為兩個中，「史」先取中再取大。',
        [
          ['串', '中 中', 'l l'],
          ['史', '中 大', 'l k'],
          ['書', '中形 土形 日', 'l g a'],
          ['事', '十形 豎 中形 鉤', 'j l l n'],
        ],
      ],
      [
        'omit',
        '部分省略',
        '超出取碼上限的部分要省略。字首只留首尾兩碼，字身只留首、次、尾三碼。例如「言」單獨是 YMMR，作字首只取 YR；「更」單獨是 MLWK，在「埂」裡省去 W。',
        [
          ['語', '言 吾', 'yr mmr'],
          ['蝴', '虫 胡', 'li jrb'],
          ['埂', '土 更', 'g mlk'],
          ['茅', '艹 矛', 't nih'],
          ['蟬', '虫 單', 'li rrj'],
        ],
      ],
      [
        'inside',
        '包含省略',
        '外框包住的內部若超出碼數，取外框的首尾，內部只取需要的碼；被包住的筆畫可以省略。',
        [
          ['耐', '而 寸', 'mb di'],
          ['需', '雨 而', 'mb mbl'],
          ['尊', '酋 寸', 'tw di'],
          ['圖', '囗 啚形', 'w ryw'],
        ],
      ],
    ],
    '',
  ],
]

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

const illustratedExample: Record<string, string> = {
  whole: '申',
  'whole-solid': '王',
  omit: '埂',
  'divided-tb': '靖',
  inside: '需',
  'extend-tl': '原',
}
for (const [heading, plan, examTitle] of splitPlan) {
  section = heading
  const sectionItems: Item[] = []
  for (const [slug, title, principle, examples] of plan) {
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
      '依「' + title + '」的原則，獨立完成整字取碼。',
      [principle, ...items.map((item) => item.note)],
      items,
    )
    const example = examples.find(([glyph]) => glyph === illustratedExample[slug])
    lesson.diagram = diagrams[slug] ?? partDiagram(example ?? examples[0])
    sectionItems.push(...items)
  }
  if (examTitle)
    add(
      'divide-exam-' + plan[0][0],
      3,
      examTitle,
      '自行判斷分割方式與取碼上限。',
      ['範圍：本組各課的例字。每字輸入全碼後按空白鍵，測驗不顯示答案。'],
      [...new Map(sectionItems.map((item) => [item.id, item])).values()],
      true,
    )
}

// Stage four: the 1,000 most frequent MOE common characters in Taiwan corpus order, ten per
// lesson with an exam after every hundred, as in the workbook. The remaining common characters
// stay available as larger extension lessons so the whole 4,808-character core is covered.
const tens = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
const lessonName = (n: number) => '第' + tens[n - 1] + '課'
export const coreCount = 1000
for (let start = 0; start < coreCount; start += 100) {
  section = '常用字 ' + (start + 1) + '–' + (start + 100)
  const block: Item[] = []
  for (let offset = 0; offset < 100; offset += 10) {
    const glyphs = rankedCommon.slice(start + offset, start + offset + 10)
    const items = glyphs.map((glyph) => {
      const code = dictionary[glyph][0]
      return {
        ...character(glyph),
        note: glyph + ' → ' + keyNames(code) + '（' + code.toUpperCase() + '）',
      }
    })
    block.push(...items)
    add(
      'common-' + (start + offset + 1) + '-' + (start + offset + 10),
      4,
      lessonName(offset / 10 + 1) + '：' + glyphs.join(''),
      '熟悉台灣常用字第 ' + (start + offset + 1) + '～' + (start + offset + 10) + ' 位的倉頡碼。',
      [
        '依台灣語料字頻排列的教育部常用字。先拆出字形，再一次送出全碼；有異碼的字，任一個收錄的碼都算對。',
        ...items.map((item) => item.note),
      ],
      items,
    )
  }
  add(
    'common-' + (start + 1) + '-' + (start + 100) + '-exam',
    4,
    '測驗：常用字 ' + (start + 1) + '–' + (start + 100),
    '一次輸入這一百個字，檢驗學習成果。',
    ['範圍：本組十課的一百個字。測驗不顯示答案，結束後再看錯題。'],
    block,
    true,
  )
}
export const extensionSize = 100
for (let start = coreCount; start < rankedCommon.length; start += 500) {
  section = '延伸常用字 ' + (start + 1) + '–' + Math.min(start + 500, rankedCommon.length)
  for (
    let offset = start;
    offset < Math.min(start + 500, rankedCommon.length);
    offset += extensionSize
  ) {
    const glyphs = rankedCommon.slice(offset, offset + extensionSize)
    add(
      'extend-' + (offset + 1) + '-' + (offset + glyphs.length),
      4,
      '常用字 ' + (offset + 1) + '–' + (offset + glyphs.length),
      '延伸練習較少用的教育部常用字。',
      [
        '每次練習從本課隨機抽出一部分字，多練幾次就能涵蓋全部。字頻同分時依教育部字號排列，語料未觀測到的字放在最後。',
      ],
      glyphs.map(character),
    )
  }
}
