import React from 'react';
import { Box, Dices } from 'lucide-react';
import { BLOCKS, BLOCK_MAP, DIMENSIONS, type Dimension } from '../lib/blockList';

const GROUPS = (() => {
  const out: { key: string; label: string; ids: string[] }[] = [];
  for (const b of BLOCKS) {
    const key = `${b.dim}/${b.group}`;
    let g = out.find((o) => o.key === key);
    if (!g) out.push((g = { key, label: `${DIMENSIONS[b.dim]} · ${b.group}`, ids: [] }));
    g.ids.push(b.id);
  }
  return out;
})();

const DIM_IDS = Object.keys(DIMENSIONS) as Dimension[];

/** A random block from one dimension (common blocks come up more often). */
const randomFrom = (dim: Dimension) => {
  const pool = BLOCKS.filter((b) => b.dim === dim);
  let t = Math.random() * pool.reduce((s, b) => s + b.weight, 0);
  for (const b of pool) if ((t -= b.weight) <= 0) return b.id;
  return pool[0].id;
};

/** Pick which block a block disguise is: any block from any dimension. Shows the current one. */
const BlockPicker: React.FC<{ current: string; onPick: (id: string) => void }> = ({ current, onPick }) => (
  <div className="flex flex-col gap-1.5 p-2 rounded-lg border border-zinc-800 bg-zinc-900/40">
    <div className="flex items-center gap-2">
      <Box size={14} className="text-emerald-400 shrink-0" />
      <select
        value={BLOCK_MAP[current] ? current : ''}
        onChange={(e) => e.target.value && onPick(e.target.value)}
        aria-label="Block to disguise as"
        className="flex-1 min-w-0 bg-zinc-800 border border-zinc-700 rounded-md px-2 py-1.5 text-base lg:text-[11px] text-zinc-200"
      >
        <option value="">Be a block… ({BLOCKS.length})</option>
        {GROUPS.map((g) => (
          <optgroup key={g.key} label={g.label}>
            {g.ids.map((id) => <option key={id} value={id}>{BLOCK_MAP[id].label}</option>)}
          </optgroup>
        ))}
      </select>
    </div>
    <div className="grid grid-cols-3 gap-1">
      {DIM_IDS.map((d) => (
        <button
          key={d}
          onClick={() => onPick(randomFrom(d))}
          title={`A random ${DIMENSIONS[d]} block`}
          className={`flex items-center justify-center gap-1 py-1 rounded-md border text-[11px] font-semibold ${
            d === 'nether' ? 'border-red-900/60 bg-red-950/40 text-red-200 hover:bg-red-900/40'
              : d === 'end' ? 'border-purple-900/60 bg-purple-950/40 text-purple-200 hover:bg-purple-900/40'
              : 'border-emerald-900/60 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-900/40'
          }`}
        >
          <Dices size={11} /> {DIMENSIONS[d].replace('The ', '')}
        </button>
      ))}
    </div>
  </div>
);

export default BlockPicker;
