import type { Decomposition, HintState } from './decomposition'

export const rootNames: Record<string, string> = Object.fromEntries(
  Array.from('abcdefghijklmnopqrstuvwxy', (key, i) => [
    key,
    '日月金木水火土竹戈十大中一弓人心手口尸廿山女田難卜'[i],
  ]),
)

const circled = '①②③④⑤'

// Each coloured part uses the same --part-N colour in the glyph and in its code cell.
// Omitted strokes keep a neutral colour. During input, finished parts stay solid, the
// next part is outlined, and a mismatched prefix highlights nothing.
export function GlyphFigure({
  entry,
  state,
  size = 'normal',
}: {
  entry: Decomposition
  state?: HintState
  size?: 'normal' | 'small'
}) {
  const active = state?.kind === 'progress' ? state.index : -1
  const done =
    state?.kind === 'complete' ? entry.parts.length : state?.kind === 'progress' ? state.index : 0
  const phase = (i: number) =>
    !state ? 'all' : i === active ? 'active' : i < done ? 'done' : 'waiting'
  return (
    <svg
      className={'glyph-figure glyph-' + size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={
        entry.glyph +
        '：' +
        entry.parts.map((p, i) => circled[i] + p.label + ' ' + p.key.toUpperCase()).join('、')
      }
      data-state={state?.kind ?? 'static'}
      style={entry.width ? { strokeWidth: entry.width } : undefined}
    >
      <g className="glyph-strokes">
        {entry.omitted.map((part, n) => (
          <g key={'o' + n} className="part-omit" data-part="omit">
            {part.strokes.map((s) => (
              <path key={s} d={entry.strokes[s]} />
            ))}
          </g>
        ))}
        {entry.parts.map((part, i) => (
          <g key={i} className={'part part-' + (i + 1)} data-part={i + 1} data-phase={phase(i)}>
            {part.strokes.map((s) => (
              <path key={s} d={entry.strokes[s]} />
            ))}
          </g>
        ))}
      </g>
    </svg>
  )
}

// The bubble a coloured example opens on hover or focus: the roots, then their letters.
export function PartTip({ entry }: { entry: Decomposition }) {
  const row = (text: (part: Decomposition['parts'][number]) => string) =>
    entry.parts.map((part, i) => (
      <span key={i} className={'part-' + (i + 1)}>
        {text(part)}
      </span>
    ))
  return (
    <span className="part-tip">
      <span className="part-tip-roots">{row((part) => rootNames[part.key] ?? part.label)}</span>
      <span className="part-tip-keys">{row((part) => part.key.toUpperCase())}</span>
    </span>
  )
}

export const partNumber = (i: number) => circled[i] ?? String(i + 1)
