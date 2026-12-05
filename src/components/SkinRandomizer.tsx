import GameTextures from './GameTextures';
import BlockPicker from './BlockPicker';
import DailySkin from './DailySkin';
import React, { useEffect, useState } from 'react';
import { Dices, User, Scissors, Smile, Shirt, Palette, Eye, Sparkles, Lock, LockOpen, Cpu, Shuffle } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { ALL_MOBS, COSTUME_GROUPS, MOB_GROUPS, isCreature, isMobKind, kindOf, rerollsFor, seasonName, type GenderChoice, type RerollPart, type Theme } from '../lib/randomSkin';
import { themeLabel as label } from '../lib/themeLabels';
import MixMatch from './MixMatch';
import AddOns from './AddOns';


const CATEGORIES: { id: string; label: string; group: Theme; kinds: Theme[] }[] = [
  { id: 'human', label: 'Human', group: 'human', kinds: [] },
  { id: 'mob', label: 'Mobs', group: 'mob', kinds: MOB_GROUPS.map((g) => `mob:${g.id}`) },
  ...COSTUME_GROUPS.map((g) => ({ id: g.id, label: g.label, group: g.id as Theme, kinds: g.kinds as Theme[] })),
  { id: 'any', label: 'Surprise me', group: 'any', kinds: [] },
];
const categoryOf = (t: Theme) =>
  CATEGORIES.find((c) => c.group === t || c.kinds.includes(t)) ?? (isMobKind(t) ? CATEGORIES[1] : CATEGORIES[0]);

/** What the big button says: "Random cow", "Random nether mob", "Random sci-fi"... */
const buttonText = (t: Theme) => {
  if (t === 'human') return 'Random skin';
  if (t === 'any') return 'Surprise me';
  if (t === 'mob') return 'Random mob';
  if (t.startsWith('mob:')) return t === 'mob:villagers' ? 'Random villager or golem' : t === 'mob:bosses' ? 'Random boss' : `Random ${label(t).toLowerCase()} mob`;
  if (['spooky', 'storybook', 'circus', 'outdoors', 'funny'].includes(t)) return `Random ${t} skin`;
  return `Random ${label(t).replace('Any ', '').toLowerCase()}`;
};

const ICONS: Record<RerollPart, typeof User> = { all: Dices, skin: User, hair: Scissors, face: Smile, outfit: Shirt, colors: Palette };

/** Button labels depend on what kind of skin it is. */
const partLabel = (part: RerollPart, kind: Theme, plainMob: boolean): { label: string; icon: typeof User } => {
  if (plainMob && part === 'face') return { label: 'Eyes', icon: Eye };
  if (plainMob && part === 'outfit') return { label: 'Variant', icon: Sparkles };
  if (kind === 'robot' && part === 'face') return { label: 'Face', icon: Cpu };
  if (kind === 'robot' && part === 'outfit') return { label: 'Model', icon: Sparkles };
  if (COSTUME_GROUPS.some((g) => (g.kinds as Theme[]).includes(kind)) && part === 'outfit') return { label: 'Costume', icon: Shirt };
  const base = { skin: 'Skin tone', hair: 'Hair', face: 'Face', outfit: 'Outfit', colors: 'Colors', all: 'All' }[part];
  return { label: base, icon: ICONS[part] };
};

const chip = (active: boolean) =>
  `shrink-0 whitespace-nowrap px-2.5 py-1.5 lg:py-1 rounded-full text-[11px] font-semibold border transition-colors ${
    active ? 'bg-blue-600 border-blue-500 text-white' : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
  }`;

const SkinRandomizer: React.FC = () => {
  const { randomize, randomSpec, wildColors, setWildColors, gender, setGender, theme, setTheme, locks, toggleLock, randomMode, setRandomMode, skinData, keepHeadRollRest, camoFromColor, camoBlock, brushColor } = useSkin();
  const [camoColor, setCamoColor] = useState<string | null>(null);
  // a head that was drawn or imported (not rolled here) can be kept while the rest is rolled
  const [headPainted, setHeadPainted] = useState(false);
  useEffect(() => {
    if (!skinData) return;
    let live = true;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d');
      if (!ctx || !live) return;
      ctx.drawImage(img, 0, 0);
      setHeadPainted(ctx.getImageData(8, 8, 8, 8).data.some((v, i) => i % 4 === 3 && v > 0));
    };
    img.src = skinData;
    return () => { live = false; };
  }, [skinData]);
  const ownHead = !randomSpec && !!skinData && headPainted;
  const category = categoryOf(theme);
  const kind: Theme = randomSpec ? kindOf(randomSpec) : 'human';
  const parts: RerollPart[] = randomSpec ? rerollsFor(randomSpec) : ['skin', 'hair', 'face', 'outfit', 'colors'];
  const creature = isCreature(randomSpec);
  const lockedNames = locks.map((p) => partLabel(p, kind, creature).label.toLowerCase());
  const mobPicked = isMobKind(theme);
  const season = seasonName();
  const wildToggle = (
    <label className="flex items-center gap-1.5 px-2 py-2 text-[11px] font-semibold text-zinc-400 cursor-pointer select-none" title="Allow fantasy skin tones and bright colors">
      <input type="checkbox" checked={wildColors} onChange={(e) => setWildColors(e.target.checked)} className="w-4 h-4 accent-fuchsia-500" />
      Wild
    </label>
  );
  const lookSwitch = (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-semibold text-zinc-500 w-8 shrink-0">Look</span>
      <div className="flex-1 grid grid-cols-3 p-0.5 rounded-lg bg-zinc-900 border border-zinc-800" role="radiogroup" aria-label="Look">
        {([['any', 'Any'], ['female', 'Female'], ['male', 'Male']] as [GenderChoice, string][]).map(([g, text]) => (
          <button
            key={g}
            role="radio"
            aria-checked={gender === g}
            onClick={() => setGender(g)}
            title={g === 'any' ? 'Either look; re-rolls keep the current one' : `${text} hair, face, clothes and costume versions`}
            className={`py-1.5 lg:py-1 rounded-md text-[11px] font-bold transition-colors ${
              gender === g ? (g === 'female' ? 'bg-pink-600 text-white' : g === 'male' ? 'bg-sky-600 text-white' : 'bg-zinc-700 text-white') : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
  const modeSwitch = (
    <div className="grid grid-cols-3 p-0.5 rounded-lg bg-zinc-900 border border-zinc-800" role="radiogroup" aria-label="Randomizer mode">
      {([['whole', 'Whole skin'], ['mix', 'Mix & match'], ['addons', 'Add-ons']] as const).map(([m, text]) => (
        <button
          key={m}
          role="radio"
          aria-checked={randomMode === m}
          onClick={() => setRandomMode(m)}
          className={`py-1.5 lg:py-1 rounded-md text-[11px] font-bold transition-colors ${
            randomMode === m ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );

  if (randomMode === 'addons') {
    return (
      <div className="flex flex-col gap-3">
        {modeSwitch}
        <AddOns />
      </div>
    );
  }
  if (randomMode === 'mix') {
    return (
      <div className="flex flex-col gap-3">
        {modeSwitch}
        <MixMatch wildToggle={wildToggle} lookSwitch={lookSwitch} />
      </div>
    );
  }
  const allLocked = !!randomSpec && parts.every((p) => locks.includes(p));

  return (
    <div className="flex flex-col gap-3">
      {modeSwitch}
      <DailySkin />
      {/* Theme: category, then a specific kind */}
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-1 overflow-x-auto -mx-1 px-1 pb-0.5 lg:flex-wrap lg:overflow-visible" role="radiogroup" aria-label="Theme category">
          {CATEGORIES.map((c) => (
            <button key={c.id} role="radio" aria-checked={category.id === c.id} onClick={() => setTheme(c.group)} className={chip(category.id === c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        {category.id === 'mob' && (
          <select
            aria-label="Pick a mob"
            value={mobPicked ? theme : ''}
            onChange={(e) => setTheme(e.target.value || 'mob')}
            className={`w-full px-2 py-1.5 lg:py-1 rounded-md text-base lg:text-[11px] font-medium border outline-none ${
              mobPicked ? 'bg-zinc-200 text-zinc-900 border-zinc-200' : 'bg-zinc-800 text-zinc-300 border-zinc-700'
            }`}
          >
            <option value="">Pick a mob… ({ALL_MOBS.length})</option>
            {MOB_GROUPS.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {ALL_MOBS.filter((m) => m.group === g.id).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </optgroup>
            ))}
          </select>
        )}
        {category.kinds.length > 0 && (
          <div className="flex gap-1 overflow-x-auto -mx-1 px-1 pb-0.5 lg:flex-wrap lg:overflow-visible" role="radiogroup" aria-label="Theme">
            {[category.group, ...category.kinds].map((t) => (
              <button
                key={t}
                role="radio"
                aria-checked={theme === t}
                onClick={() => setTheme(t)}
                className={`shrink-0 whitespace-nowrap px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  theme === t ? 'bg-zinc-200 text-zinc-900' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                }`}
              >
                {label(t)}
              </button>
            ))}
          </div>
        )}
      </div>

      {theme === 'any' && season && (
        <p className="-mt-1.5 text-[11px] text-emerald-400/90">
          {season === 'Holiday' ? '🎄' : season === 'Halloween' ? '🎃' : '🐰'} {season} season: surprises lean {season === 'Spring' ? 'springy' : 'festive'}.
        </p>
      )}

      {category.id === 'camo' && <BlockPicker current={randomSpec?.costume?.kind === 'blockCamo' ? randomSpec.costume.variant : ''} onPick={camoBlock} />}
      {category.id === 'camo' && <GameTextures />}

      {category.id === 'camo' && (
        <div className="flex items-center gap-2 p-2 rounded-lg border border-zinc-800 bg-zinc-900/40">
          <span className="text-[11px] text-zinc-400 shrink-0">Match my build</span>
          <input
            type="color"
            value={camoColor ?? brushColor.slice(0, 7)}
            onChange={(e) => setCamoColor(e.target.value)}
            aria-label="Colour to blend in with"
            title="Pick the main colour of your build (the brush colour to start with)"
            className="w-8 h-8 rounded bg-transparent border border-zinc-700 cursor-pointer shrink-0"
          />
          <button
            onClick={() => camoFromColor(camoColor ?? brushColor.slice(0, 7))}
            className="flex-1 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
          >
            Camo in this colour
          </button>
        </div>
      )}

      {category.id !== 'mob' && lookSwitch}

      <div className="flex items-center gap-2">
        <button
          onClick={() => randomize('all')}
          disabled={allLocked}
          title={allLocked ? 'Everything is locked' : undefined}
          className="disabled:opacity-40 disabled:pointer-events-none flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white text-sm font-bold shadow-lg shadow-indigo-900/30 transition-all"
        >
          <Dices size={18} />
          {buttonText(theme)}
        </button>
        {wildToggle}
      </div>
      {locks.length > 0 && (
        <p className="-mt-1.5 text-[11px] text-amber-400/90 flex items-center gap-1">
          <Lock size={11} /> Keeping {lockedNames.join(', ')}
        </p>
      )}

      {ownHead && (
        <button
          onClick={() => keepHeadRollRest()}
          title="Keep the head on the canvas and roll a new body, arms and legs (in Mix & match)"
          className="-mt-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-fuchsia-500/50 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-200 text-xs font-semibold transition-colors"
        >
          <Shuffle size={14} />
          Keep my head, roll the rest
        </button>
      )}

      <div>
        <p className="text-[10px] text-zinc-500 uppercase font-bold mb-1.5">
          {randomSpec ? 'Re-roll just the… (tap 🔒 to keep a part)' : 'Roll a skin to re-roll or lock parts'}
        </p>
        <div className={`grid gap-1 ${parts.length >= 5 ? 'grid-cols-5' : parts.length === 4 ? 'grid-cols-4' : parts.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {parts.map((part) => {
            const { label, icon: Icon } = partLabel(part, kind, creature);
            const locked = locks.includes(part);
            return (
              <div key={part} className={`relative rounded-lg border ${locked ? 'border-amber-500/70 bg-amber-500/10' : 'border-transparent'}`}>
                <button
                  onClick={() => randomize(part)}
                  disabled={!randomSpec || locked}
                  title={locked ? `${label} is locked` : `New ${label.toLowerCase()}`}
                  className="w-full flex flex-col items-center gap-1 pt-2 pb-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 disabled:bg-transparent disabled:text-zinc-500 disabled:pointer-events-none text-zinc-300 transition-colors"
                >
                  <Icon size={15} />
                  <span className="text-[9px] font-semibold leading-none">{label}</span>
                </button>
                {randomSpec && (
                  <button
                    onClick={() => toggleLock(part)}
                    aria-pressed={locked}
                    aria-label={`${locked ? 'Unlock' : 'Lock'} ${label.toLowerCase()}`}
                    title={locked ? 'Unlock' : 'Lock (keep when randomizing)'}
                    className={`absolute -top-1.5 -right-1.5 w-6 h-6 lg:w-5 lg:h-5 flex items-center justify-center rounded-full border shadow transition-colors ${
                      locked ? 'bg-amber-500 border-amber-400 text-zinc-950' : 'bg-zinc-900 border-zinc-700 text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    {locked ? <Lock size={11} /> : <LockOpen size={11} />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SkinRandomizer;
