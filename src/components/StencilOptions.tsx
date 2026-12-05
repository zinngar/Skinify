import React from 'react';
import { ArrowLeftRight, Copy, FlipHorizontal2, Move, Trash2, X } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { PATTERNS, PATTERN_IDS, STAMPS, STAMP_IDS, TEXT_CHARS, flipRect, textPoints, type PatternId, type StampId } from '../lib/paintOps';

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

/** Options for the select tool: move or copy, flip, clear. */
const SelectOptions: React.FC = () => {
  const { selection, setSelection, selectCopy, setSelectCopy, canvasRef, saveHistory, paintMask } = useSkin();
  const edit = (fn: (px: Uint8ClampedArray) => void) => {
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
    if (!ctx || !selection) return;
    const img = ctx.getImageData(0, 0, 64, 64);
    const before = new Uint8ClampedArray(img.data);
    fn(img.data);
    // keep pixels the brush can't change (other layer, protected parts) as they were
    if (paintMask) for (let i = 0; i < 64 * 64; i++) if (!paintMask[i]) img.data.set(before.subarray(i * 4, i * 4 + 4), i * 4);
    ctx.putImageData(img, 0, 0);
    saveHistory();
  };
  const seg = (on: boolean) => `flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[11px] font-bold transition-colors ${on ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`;
  const act = 'flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-300 hover:text-white disabled:opacity-40 disabled:pointer-events-none';
  return (
    <div className="space-y-2">
      <div className="flex p-0.5 rounded-lg bg-zinc-900 border border-zinc-800" role="radiogroup" aria-label="Dragging the selection">
        <button role="radio" aria-checked={!selectCopy} onClick={() => setSelectCopy(false)} className={seg(!selectCopy)}><Move size={13} /> Move</button>
        <button role="radio" aria-checked={selectCopy} onClick={() => setSelectCopy(true)} className={seg(selectCopy)}><Copy size={13} /> Copy</button>
      </div>
      <div className="flex gap-1.5">
        <button disabled={!selection} onClick={() => edit((px) => flipRect(px, selection!))} className={act} title="Flip the selection left to right"><FlipHorizontal2 size={13} /> Flip</button>
        <button
          disabled={!selection}
          onClick={() => edit((px) => { const r = selection!; for (let y = r.y; y < r.y + r.h; y++) px.fill(0, (y * 64 + r.x) * 4, (y * 64 + r.x + r.w) * 4); })}
          className={act}
          title="Make the selection transparent"
        >
          <Trash2 size={13} /> Clear
        </button>
        <button disabled={!selection} onClick={() => setSelection(null)} className={act} aria-label="Deselect" title="Deselect"><X size={13} /></button>
      </div>
      <p className="text-[10px] text-zinc-500 px-1">
        {selection ? `${selection.w} × ${selection.h} selected. Drag inside it to ${selectCopy ? 'copy' : 'move'} it; tap outside to deselect.` : 'Drag a box on the texture to select an area.'}
      </p>
    </div>
  );
};

/** Options for the text tool: what to write, with a preview of how it comes out. */
const TextOptions: React.FC = () => {
  const { text, setText, brushColor } = useSkin();
  const pts = textPoints({ x: 0, y: 0 }, text);
  const w = Math.max(1, ...pts.map((p) => p.x + 1));
  const lit = new Set(pts.map((p) => p.y * 64 + p.x));
  const unknown = [...new Set([...text.toUpperCase()].filter((c) => !TEXT_CHARS.includes(c)))];
  return (
    <div className="space-y-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 16))}
        placeholder="Type a word"
        aria-label="Text to write"
        className="w-full px-2 py-1.5 rounded-md bg-zinc-800 border border-zinc-700 text-base lg:text-xs font-mono uppercase text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-blue-500"
      />
      {text.trim() && (
        <div className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 overflow-x-auto">
          <div className="grid gap-px" style={{ gridTemplateColumns: `repeat(${w}, 6px)` }} aria-hidden>
            {Array.from({ length: 5 * w }, (_, i) => (
              <span key={i} className="w-1.5 h-1.5" style={{ backgroundColor: lit.has(Math.floor(i / w) * 64 + (i % w)) ? brushColor : 'transparent' }} />
            ))}
          </div>
        </div>
      )}
      <p className="text-[10px] text-zinc-500 px-1">
        Tap where the top-left of the text should go. Letters are 3 × 5 pixels, {w} pixels wide in all.
        {unknown.length > 0 && ` Shown as "?": ${unknown.join(' ')}`}
      </p>
    </div>
  );
};

/** Options for the stamp tool (which shape), the pattern fill (which pattern, second colour), selections and outlines. */
const StencilOptions: React.FC = () => {
  const { tool, stamp, setStamp, pattern, setPattern, brushColor, brushColor2, setBrushColor, setBrushColor2 } = useSkin();
  if (tool === 'select') return <SelectOptions />;
  if (tool === 'text') return <TextOptions />;
  if (tool === 'outline') return <p className="text-[10px] text-zinc-500 px-1">Tap an area of one colour to darken its edge, like an outline. Mirror outlines the other side too.</p>;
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
