import React from 'react';
import { Dices, User, Scissors, Smile, Shirt, Palette, Eye, Sparkles } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { rerollsFor, type RerollPart, type Theme } from '../lib/randomSkin';

const THEMES: { id: Theme; label: string }[] = [
  { id: 'human', label: 'Human' },
  { id: 'mob', label: 'Any mob' },
  { id: 'zombie', label: 'Zombie' },
  { id: 'skeleton', label: 'Skeleton' },
  { id: 'creeper', label: 'Creeper' },
  { id: 'enderman', label: 'Enderman' },
  { id: 'spider', label: 'Spider' },
];

type RerollButton = { part: RerollPart; label: string; icon: typeof User };
const HUMAN_REROLLS: RerollButton[] = [
  { part: 'skin', label: 'Skin tone', icon: User },
  { part: 'hair', label: 'Hair', icon: Scissors },
  { part: 'face', label: 'Face', icon: Smile },
  { part: 'outfit', label: 'Outfit', icon: Shirt },
  { part: 'colors', label: 'Colors', icon: Palette },
];
// Mobs without clothes/hair get mob-specific labels
const MOB_REROLLS: RerollButton[] = [
  { part: 'face', label: 'Eyes', icon: Eye },
  { part: 'outfit', label: 'Variant', icon: Sparkles },
  { part: 'colors', label: 'Colors', icon: Palette },
];

const SkinRandomizer: React.FC = () => {
  const { randomize, randomSpec, wildColors, setWildColors, theme, setTheme } = useSkin();
  const allowed = rerollsFor(randomSpec);
  const plainMob = randomSpec?.mob && randomSpec.mob.kind !== 'zombie';
  const buttons = plainMob ? MOB_REROLLS : HUMAN_REROLLS;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-1 overflow-x-auto -mx-1 px-1 pb-0.5 lg:flex-wrap lg:overflow-visible" role="radiogroup" aria-label="Skin theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            role="radio"
            aria-checked={theme === t.id}
            onClick={() => setTheme(t.id)}
            className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 lg:py-1 rounded-full text-[11px] font-semibold border transition-colors ${
              theme === t.id
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => randomize('all')}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white text-sm font-bold shadow-lg shadow-indigo-900/30 transition-all"
        >
          <Dices size={18} /> {theme === 'human' ? 'Random skin' : theme === 'mob' ? 'Random mob' : `Random ${THEMES.find((t) => t.id === theme)!.label.toLowerCase()}`}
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
        <div className={`grid gap-1 ${buttons.length === 5 ? 'grid-cols-5' : 'grid-cols-3'}`}>
          {buttons.map(({ part, label, icon: Icon }) => (
            <button
              key={part}
              onClick={() => randomize(part)}
              disabled={!allowed.includes(part)}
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
