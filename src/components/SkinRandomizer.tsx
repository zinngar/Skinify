import React from 'react';
import { Dices, User, Scissors, Smile, Shirt, Palette } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import type { RerollPart } from '../lib/randomSkin';

const REROLLS: { part: RerollPart; label: string; icon: typeof User }[] = [
  { part: 'skin', label: 'Skin tone', icon: User },
  { part: 'hair', label: 'Hair', icon: Scissors },
  { part: 'face', label: 'Face', icon: Smile },
  { part: 'outfit', label: 'Outfit', icon: Shirt },
  { part: 'colors', label: 'Colors', icon: Palette },
];

const SkinRandomizer: React.FC = () => {
  const { randomize, randomSpec, wildColors, setWildColors } = useSkin();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          onClick={() => randomize('all')}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white text-sm font-bold shadow-lg shadow-indigo-900/30 transition-all"
        >
          <Dices size={18} /> Random skin
        </button>
        <label className="flex items-center gap-1.5 px-2 py-2 text-[11px] font-semibold text-zinc-400 cursor-pointer select-none" title="Allow fantasy skin tones and bright hair/eye colors">
          <input
            type="checkbox"
            checked={wildColors}
            onChange={(e) => setWildColors(e.target.checked)}
            className="w-4 h-4 accent-fuchsia-500"
          />
          Wild
        </label>
      </div>

      <div>
        <p className="text-[10px] text-zinc-500 uppercase font-bold mb-1.5">
          {randomSpec ? 'Re-roll just the…' : 'Roll a skin to re-roll parts of it'}
        </p>
        <div className="grid grid-cols-5 gap-1">
          {REROLLS.map(({ part, label, icon: Icon }) => (
            <button
              key={part}
              onClick={() => randomize(part)}
              disabled={!randomSpec}
              title={`New ${label.toLowerCase()}`}
              className="flex flex-col items-center gap-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 disabled:opacity-35 disabled:pointer-events-none text-zinc-300 transition-colors"
            >
              <Icon size={15} />
              <span className="text-[9px] font-semibold leading-none">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SkinRandomizer;
