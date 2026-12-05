import React from 'react';
import { Dices, Lock, LockOpen, Shuffle } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { MIX_PARTS, type MixPart } from '../lib/mixSkin';
import { THEME_OPTION_GROUPS, themeLabel, themeOptionLabel } from '../lib/themeLabels';

const PART_LABELS: Record<MixPart, string> = { head: 'Head', body: 'Body', arms: 'Arms', legs: 'Legs', feet: 'Feet' };

/** Build a skin from parts of different random skins; locked parts keep what's on the canvas. */
const MixMatch: React.FC<{ wildToggle: React.ReactNode; lookSwitch: React.ReactNode }> = ({ wildToggle, lookSwitch }) => {
  const { mixThemes, setMixTheme, mixLocks, toggleMixLock, mixKinds, mix, matchTone, setMatchTone, favorites } = useSkin();
  /** A saved skin's name for "saved:<id>" themes, else the theme's own label. */
  const label = (t: string) => {
    if (!t.startsWith('saved:')) return themeLabel(t);
    const f = favorites.find((x) => `saved:${x.id}` === t);
    return f ? f.name || (f.kind ? `My ${themeLabel(f.kind).toLowerCase()}` : 'My skin') : 'A removed skin';
  };
  const savedOptions = favorites.map((f) => `saved:${f.id}`);
  const allLocked = mixLocks.length === MIX_PARTS.length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        {MIX_PARTS.map((part) => {
          const locked = mixLocks.includes(part);
          const kind = mixKinds[part];
          return (
            <div
              key={part}
              className={`flex items-center gap-1.5 rounded-lg border p-1 transition-colors ${
                locked ? 'border-amber-500/70 bg-amber-500/10' : 'border-zinc-800 bg-zinc-900/40'
              }`}
            >
              <div className="w-[3.75rem] shrink-0 pl-1 leading-tight">
                <div className="text-[11px] font-bold text-zinc-200">{PART_LABELS[part]}</div>
                <div className="text-[9px] text-zinc-500 truncate" title={kind ? label(kind) : undefined}>
                  {kind ? label(kind) : 'Canvas'}
                </div>
              </div>
              <select
                aria-label={`${PART_LABELS[part]} comes from`}
                value={mixThemes[part]}
                disabled={locked}
                onChange={(e) => setMixTheme(part, e.target.value)}
                className="flex-1 min-w-0 px-1.5 py-1 rounded-md text-base lg:text-[11px] font-medium bg-zinc-800 text-zinc-200 border border-zinc-700 outline-none disabled:opacity-50"
              >
                {savedOptions.length > 0 && (
                  <optgroup label="My favourites (as they are)">
                    {savedOptions.map((t) => <option key={t} value={t}>{label(t)}</option>)}
                  </optgroup>
                )}
                {mixThemes[part].startsWith('saved:') && !savedOptions.includes(mixThemes[part]) && <option value={mixThemes[part]}>A removed skin</option>}
                {THEME_OPTION_GROUPS.map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.options.map((t) => <option key={t} value={t}>{themeOptionLabel(t)}</option>)}
                  </optgroup>
                ))}
              </select>
              <button
                onClick={() => mix(part)}
                disabled={locked}
                aria-label={`New ${PART_LABELS[part].toLowerCase()}`}
                title={`New ${PART_LABELS[part].toLowerCase()}`}
                className="w-9 h-9 lg:w-7 lg:h-7 shrink-0 flex items-center justify-center rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-zinc-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <Dices size={15} />
              </button>
              <button
                onClick={() => toggleMixLock(part)}
                aria-pressed={locked}
                aria-label={`${locked ? 'Unlock' : 'Lock'} ${PART_LABELS[part].toLowerCase()}`}
                title={locked ? 'Unlock' : 'Lock (keep this part)'}
                className={`w-9 h-9 lg:w-7 lg:h-7 shrink-0 flex items-center justify-center rounded-md border transition-colors ${
                  locked ? 'bg-amber-500 border-amber-400 text-zinc-950' : 'bg-zinc-900 border-zinc-700 text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {locked ? <Lock size={13} /> : <LockOpen size={13} />}
              </button>
            </div>
          );
        })}
      </div>

      {lookSwitch}

      <div className="flex items-center gap-2">
        <button
          onClick={() => mix()}
          disabled={allLocked}
          title={allLocked ? 'Every part is locked' : undefined}
          className="disabled:opacity-40 disabled:pointer-events-none flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-gradient-to-br from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 active:scale-[0.98] text-white text-sm font-bold shadow-lg shadow-indigo-900/30 transition-all"
        >
          <Shuffle size={18} />
          {mixLocks.length ? 'Mix the rest' : 'Mix it up'}
        </button>
        {wildToggle}
      </div>
      <label className="flex items-center gap-2 text-[11px] text-zinc-400 cursor-pointer select-none" title="New people get the skin colour of the parts you keep, so a kept head matches its new hands">
        <input type="checkbox" checked={matchTone} onChange={(e) => setMatchTone(e.target.checked)} className="accent-fuchsia-500 w-4 h-4" />
        Match skin tone of kept parts
      </label>
      <p className="-mt-1.5 text-[11px] text-zinc-500">
        Choose where each part comes from. Locked parts stay as they are on the canvas, including ones you drew or imported.
      </p>
    </div>
  );
};

export default MixMatch;
