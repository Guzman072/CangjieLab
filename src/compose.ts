// Builds a coloured decomposition from a split such as 言|(五/口). The figure and the code come
// from the same tree: parts supply strokes per code letter, and the Cangjie limits decide which
// letters are typed. The result is only used when its code is one the dictionary accepts.
//
//   a|b   left and right      a/b   top and bottom     f(x)   x inside frame f
//   (x)   grouping            [x]   connected, not divided into head and body
//   a30|b the first part takes 30% of the width (or height)
export type PartOptions = {
  w?: number // default width when on the left
  r?: number // default width when on the right
  h?: number // default height when on top
  b?: number // default height when below
  fit?: [number, number] // allowed height / width
  in?: [number, number, number, number] // room for the enclosed part
  enc?: number // encloses on three sides or more
  tail?: number // letter that replaces an enclosed last letter
}
export type PartTable = Record<string, [spec: string, options: PartOptions]>
type Split =
  | { kind: 'leaf'; name: string }
  | { kind: 'unit'; child: Split }
  | { kind: 'frame'; name: string; child: Split }
  | { kind: 'pair'; across: boolean; share?: number; first: Split; rest: Split }
type Letter = { key: string; label: string; paths: string[] }
type Box = [x0: number, y0: number, x1: number, y1: number]
type Run = { letters: Letter[]; tail?: number }
export type Composed = {
  code: string
  structure: string
  width: number
  strokes: string[]
  parts: { key: string; label: string; role: string; strokes: number[] }[]
  omitted: { label: string; reason: string; strokes: number[] }[]
}

export function parseSplit(text: string): Split {
  const chars = Array.from(text)
  let at = 0
  const fail = (): never => {
    throw new Error('拆法格式有誤：' + text)
  }
  const close = (mark: string) => {
    if (chars[at++] !== mark) fail()
  }
  function atom(): { split: Split; share?: number } {
    let split: Split
    if (chars[at] === '(' || chars[at] === '[') {
      const unit = chars[at++] === '['
      const child = sequence()
      close(unit ? ']' : ')')
      split = unit ? { kind: 'unit', child } : child
    } else {
      let name = ''
      while (at < chars.length && !/[()[\]|/0-9]/.test(chars[at])) name += chars[at++]
      if (!name) fail()
      split = { kind: 'leaf', name }
      if (chars[at] === '(') {
        at++
        split = { kind: 'frame', name, child: sequence() }
        close(')')
      }
    }
    let digits = ''
    while (at < chars.length && /[0-9]/.test(chars[at])) digits += chars[at++]
    return { split, share: digits ? Number(digits) : undefined }
  }
  function sequence(across?: boolean): Split {
    const { split: first, share } = atom()
    const mark = chars[at]
    if (mark !== '|' && mark !== '/') return first
    if (across !== undefined && across !== (mark === '|')) fail()
    at++
    return { kind: 'pair', across: mark === '|', share, first, rest: sequence(mark === '|') }
  }
  const split = sequence()
  if (at !== chars.length) fail()
  return split
}

const letterCache = new WeakMap<PartTable, Map<string, Letter[]>>()
function lettersOf(table: PartTable, name: string) {
  let cache = letterCache.get(table)
  if (!cache) letterCache.set(table, (cache = new Map()))
  let letters = cache.get(name)
  if (!letters) {
    if (!Object.hasOwn(table, name)) throw new Error('沒有這個部件：' + name)
    letters = table[name][0].split(';').map((group) => {
      const [head, ...path] = group.split(' ')
      return {
        key: head[0],
        label: head.slice(1),
        paths: path
          .join(' ')
          .split(/(?=M)/)
          .map((p) => p.trim()),
      }
    })
    cache.set(name, letters)
  }
  return letters
}
export const partCode = (table: PartTable, name: string) =>
  lettersOf(table, name)
    .map((letter) => letter.key)
    .join('')

// Moves a path from the 0–100 square into the box.
function place(path: string, [x0, y0, x1, y1]: Box) {
  const x = (v: number) => Math.round((x0 + (v * (x1 - x0)) / 100) * 10) / 10
  const y = (v: number) => Math.round((y0 + (v * (y1 - y0)) / 100) * 10) / 10
  return path.replace(/([MLHVQCZ])([^MLHVQCZ]*)/g, (_, command: string, values: string) => {
    const numbers = values.match(/-?[\d.]+/g)?.map(Number) ?? []
    return (
      command +
      numbers
        .map((v, i) => (command === 'H' || (command !== 'V' && i % 2 === 0) ? x(v) : y(v)))
        .join(' ')
    )
  })
}

function fitted([x0, y0, x1, y1]: Box, fit?: [number, number]): Box {
  if (!fit) return [x0, y0, x1, y1]
  const width = x1 - x0
  const height = y1 - y0
  const h = Math.min(height, width * fit[1])
  const w = Math.min(width, h / fit[0])
  const left = x0 + (width - w) / 2
  const top = y0 + (height - h) / 2
  return [left, top, left + w, top + h]
}

function countStrokes(table: PartTable, split: Split): number {
  if (split.kind === 'unit') return countStrokes(table, split.child)
  if (split.kind === 'pair')
    return countStrokes(table, split.first) + countStrokes(table, split.rest)
  const own = lettersOf(table, split.name).reduce((sum, letter) => sum + letter.paths.length, 0)
  return split.kind === 'frame' ? own + countStrokes(table, split.child) : own
}

// Picks the letters typed for one section. When a last letter sits inside a frame, the frame
// replaces it, unless that would leave too few letters.
function take({ letters, tail }: Run, limit: number) {
  if (letters.length <= limit) return letters
  const last = tail !== undefined && tail >= limit - 1 ? tail : letters.length - 1
  return [...letters.slice(0, limit - 1), letters[last]]
}

export function composeGlyph(text: string, table: PartTable): Composed {
  const split = parseSplit(text)
  const count = countStrokes(table, split)
  const width = count <= 8 ? 7 : count <= 12 ? 6 : count <= 17 ? 5 : 4
  const gap = width + 4
  const strokes: string[] = []
  const owner = new Map<Letter, number[]>()
  const options = (item: Split): PartOptions => (item.kind === 'leaf' ? table[item.name][1] : {})

  // Lays the tree out and returns the letters in input order.
  function lay(item: Split, box: Box): Letter[] {
    if (item.kind === 'unit') return lay(item.child, box)
    if (item.kind === 'pair') {
      const [x0, y0, x1, y1] = box
      const [a, b] = [options(item.first), options(item.rest)]
      const other = item.across ? b.r : b.b
      const twins = JSON.stringify(item.first) === JSON.stringify(item.rest) ? 50 : undefined
      // A thin bottom stroke such as 一 decides the cut before the part above it does.
      const thin = other !== undefined && other < 20 ? 100 - other : undefined
      const share =
        item.share ??
        twins ??
        thin ??
        (item.across ? a.w : a.h) ??
        (other === undefined ? 50 : 100 - other)
      const cut = item.across ? x0 + ((x1 - x0) * share) / 100 : y0 + ((y1 - y0) * share) / 100
      // Nested sections sit closer together than the two halves of the character.
      const half = Math.min(gap, ((item.across ? x1 - x0 : y1 - y0) * gap) / 60) / 2
      const first = lay(
        item.first,
        item.across ? [x0, y0, cut - half, y1] : [x0, y0, x1, cut - half],
      )
      const rest = lay(item.rest, item.across ? [cut + half, y0, x1, y1] : [x0, cut + half, x1, y1])
      return [...first, ...rest]
    }
    const option = Object.hasOwn(table, item.name) ? table[item.name][1] : {}
    const area = item.kind === 'leaf' ? fitted(box, option.fit) : box
    const letters = lettersOf(table, item.name).map((letter) => {
      const own = { ...letter }
      owner.set(
        own,
        letter.paths.map((path) => strokes.push(place(path, area)) - 1),
      )
      return own
    })
    if (item.kind === 'leaf') return letters
    if (!option.in) throw new Error('這個部件不能包住其他部件：' + item.name)
    const [x0, y0, x1, y1] = area
    const inside = option.in.map((v, i) =>
      i % 2 === 0 ? x0 + ((x1 - x0) * v) / 100 : y0 + ((y1 - y0) * v) / 100,
    ) as Box
    return [...letters, ...lay(item.child, inside)]
  }

  const all = lay(split, [7, 7, 93, 93])
  // The letters of one subtree, found by its position in input order.
  function run(item: Split, start: number): Run {
    if (item.kind === 'unit') return run(item.child, start)
    if (item.kind === 'pair') {
      const first = run(item.first, start)
      const rest = run(item.rest, start + first.letters.length)
      return {
        letters: [...first.letters, ...rest.letters],
        tail: rest.tail === undefined ? undefined : first.letters.length + rest.tail,
      }
    }
    const option = table[item.name][1]
    const own = all.slice(start, start + lettersOf(table, item.name).length)
    if (item.kind === 'leaf') return { letters: own, tail: option.tail }
    const child = run(item.child, start + own.length)
    return {
      letters: [...own, ...child.letters],
      tail: option.enc
        ? own.length - 1
        : child.tail === undefined
          ? undefined
          : own.length + child.tail,
    }
  }
  const halves = (item: Split, start: number): [Run, Split, number] | undefined => {
    if (item.kind === 'pair') {
      const first = run(item.first, start)
      return [first, item.rest, start + first.letters.length]
    }
    if (item.kind !== 'frame') return undefined
    const size = lettersOf(table, item.name).length
    return [{ letters: all.slice(start, start + size) }, item.child, start + size]
  }
  const chosen: [Letter, string][] = []
  const add = (letters: Letter[], role: string) =>
    chosen.push(...letters.map((letter): [Letter, string] => [letter, role]))
  const top = halves(split, 0)
  if (!top) add(take(run(split, 0), 4), '整體字')
  else {
    const [head, body, start] = top
    add(take(head, 2), '字首')
    const inner = halves(body, start)
    if (!inner) add(take(run(body, start), 3), '字身')
    else {
      const [subhead, subbody, next] = inner
      const single = subhead.letters.length === 1
      add(take(subhead, 2), '次字首')
      add(take(run(subbody, next), single ? 2 : 1), '次字身')
    }
  }
  const typed = new Set(chosen.map(([letter]) => letter))
  const omitted = all
    .filter((letter) => !typed.has(letter))
    .map((letter) => ({
      label: letter.label,
      reason: '這個部分超過取碼上限，省略 ' + letter.key.toUpperCase() + '。',
      strokes: owner.get(letter)!,
    }))
  const shape =
    split.kind === 'pair'
      ? split.across
        ? '左右分體'
        : '上下分體'
      : split.kind === 'frame'
        ? '外內分體'
        : '整體字'
  return {
    code: chosen.map(([letter]) => letter.key).join(''),
    structure: shape + (omitted.length ? '，部分省略' : ''),
    width,
    strokes,
    parts: chosen.map(([letter, role]) => ({
      key: letter.key,
      label: letter.label,
      role,
      strokes: owner.get(letter)!,
    })),
    omitted,
  }
}
