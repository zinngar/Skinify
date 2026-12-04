import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { PATTERNS, PATTERN_IDS, STAMPS, STAMP_IDS, type PatternId, type StampId } from '../lib/paintOps';

const STAMP_NAMES: Record<StampId, string> = {
  star: 'Star', heart: 'Heart', diamond: 'Diamond', circle: 'Circle', smile: 'Smile', bolt: 'Lightning', skull: 'Skull', flower: 'Flower', cross: 'Plus', note: 'Music note',
};
const PATTERN_NAMES: Record<PatternId, string> = {
  stripes: 'Stripes', wide: 'Wide stripes', columns: 'Columns', checks: 'Checks', bigChecks: 'Big checks', diagonal: 'Diagonal', dots: 'Dots', zigzag: 'Zigzag', plaid: 'Plaid',
};

/** A tiny pixel preview: `on(x, y)` cells in colour a, the rest in b (or empty). */
const Preview: React.FC<{ size: number; on: (x: number, y: number) => boolean; a: string; b?: string }> = ({ size, on, a, b }) => (
  <span className="grid w-full aspect-square" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
    {Array.from({ length: size * size }, (_, i) => {
      const lit = on(i % size, Math.floor(i / size));
      return <span key={i} style={{ backgroundColor: lit ? a : b ?? 'transparent' }} />;
    })}
  </span>
);

/** Options for the stamp tool (which shape) and the pattern fill (which pattern, second colour). */
const StencilOptions: React.FC = () => {
  const { tool, stamp, setStamp, pattern, setPattern, brushColor, brushColor2, setBrushColor, setBrushColor2 } = useSkin();
  if (tool !== 'stamp' && tool !== 'pattern') return null;
  const cell = (active: boolean) => `p-1.5 rounded-md border transition-colors ${active ? 'border-blue-500 bg-blue-500/15' : 'border-zinc-700 bg-zinc-800 hover:border-zinc-500'}`;

  if (tool === 'stamp') {
    return (
      <div className="space-y-2">
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Stamp shape">
          {STAMP_IDS.map((id) => (
            <button key={id} role="radio" aria-checked={stamp === id} aria-label={STAMP_NAMES[id]} title={STAMP_NAMES[id]} onClick={() => setStamp(id)} className={cell(stamp === id)}>
              <Preview size={5} on={(x, y) => STAMPS[id][y][x] === '#'} a={brushColor} />
            </button>
          ))}
        </div>
        <p className="text-[10px] text-zinc-500 px-1">Tap to stamp the shape in the brush colour. Mirror stamps the other side too.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Pattern">
        {PATTERN_IDS.map((id) => (
          <button key={id} role="radio" aria-checked={pattern === id} aria-label={PATTERN_NAMES[id]} title={PATTERN_NAMES[id]} onClick={() => setPattern(id)} className={cell(pattern === id)}>
            <Preview size={8} on={PATTERNS[id]} a={brushColor} b={brushColor2} />
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-800/60 text-[11px] text-zinc-400">
        <span className="w-6 h-6 rounded border border-zinc-600" style={{ backgroundColor: brushColor }} title="Pattern: the brush colour" />
        <button
          onClick={() => { setBrushColor(brushColor2); setBrushColor2(brushColor); }}
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-700 text-zinc-300"
          aria-label="Swap pattern colours"
          title="Swap colours"
        >
          <ArrowLeftRight size={13} />
        </button>
        <span className="w-6 h-6 rounded border border-zinc-600" style={{ backgroundColor: brushColor2 }} title="Background colour" />
        <button onClick={() => setBrushColor2(brushColor)} className="ml-auto px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 font-semibold">Set background</button>
      </div>
      <p className="text-[10px] text-zinc-500 px-1">Tap an area of one colour to fill it with the pattern. "Set background" uses the brush colour.</p>
    </div>
  );
};

export default StencilOptions;
