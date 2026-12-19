import type { Decomposition, HintState } from './decomposition'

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
            <title>{part.label + ' ' + part.key.toUpperCase()}</title>
            {part.strokes.map((s) => (
              <path key={s} d={entry.strokes[s]} />
            ))}
          </g>
        ))}
      </g>
    </svg>
  )
}

export function PartLegend({ entry }: { entry: Decomposition }) {
  return (
    <span className="part-legend">
      {entry.parts.map((part, i) => (
        <span
          key={i}
          className={'part-chip part-' + (i + 1)}
          tabIndex={0}
          data-tip={part.label + ' ' + part.key.toUpperCase()}
        >
          {part.label}
        </span>
      ))}
      {entry.omitted.length > 0 && <span className="part-chip part-omit">灰色：省略</span>}
    </span>
  )
}

export const partNumber = (i: number) => circled[i] ?? String(i + 1)
