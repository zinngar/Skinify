import React, { useState } from 'react';
import { ChevronDown, Shield } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { useGameAssets } from '../lib/useGameAssets';
import { hasGameArmour } from '../lib/gameArmour';
import GameFilePicker from './GameFilePicker';
import { ARMOUR_MATERIALS, ARMOUR_MATERIAL_IDS, ARMOUR_PIECES, ARMOUR_PIECE_IDS, MATERIAL_COLORS, type ArmourMaterial, type ArmourPiece, type ArmourSet } from '../lib/armour';

const ALL: ArmourPiece[] = [...ARMOUR_PIECE_IDS];

/** Try armour on the 3D preview. It is never painted into the skin itself. */
const ArmourPanel: React.FC = () => {
  const { armour, setArmour, brushColor } = useSkin();
  const [open, setOpen] = useState(false);
  const game = useGameAssets();
  const gameArmour = !!game && game.armour.size > 0;
  // what to put back on after taking it off
  const [last, setLast] = useState<ArmourSet>({ material: 'iron', pieces: ALL, dye: '#8a5a32' });
  const on = !!armour && armour.pieces.length > 0;
  const update = (next: Partial<ArmourSet>) => {
    const set = { ...(armour ?? last), ...next };
    setLast(set);
    setArmour(set);
  };
  const current = armour ?? last;
  const togglePiece = (p: ArmourPiece) => {
    const pieces = on && current.pieces.includes(p) ? current.pieces.filter((q) => q !== p) : [...new Set([...(on ? current.pieces : []), p])];
    update({ pieces });
  };

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full flex items-center gap-2 px-3 py-2 text-[11px] font-bold text-zinc-300 hover:text-white">
        <Shield size={13} className={on ? 'text-sky-400' : 'text-zinc-500'} />
        Try on armour {on ? <span className="text-sky-400 font-semibold">· {ARMOUR_MATERIALS[current.material].toLowerCase()}</span> : <span className="text-zinc-500 font-semibold">· off</span>}
        <ChevronDown size={14} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label="Armour look">
            {([[false, 'Our designs'], [true, 'Game textures']] as const).map(([g, label]) => (
              <button
                key={label}
                role="radio"
                aria-checked={!!current.game === g}
                onClick={() => update({ game: g, pieces: on ? current.pieces : ALL })}
                className={`py-1.5 rounded-md border text-[11px] font-bold ${!!current.game === g ? 'border-blue-500 bg-blue-500/15 text-zinc-100' : 'border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}
              >
                {label}
              </button>
            ))}
          </div>
          {current.game && !gameArmour && (
            <div className="space-y-1">
              {game && <p className="text-[11px] text-amber-400">{game.file} has no armour textures. Showing our designs until you pick one that does.</p>}
              <GameFilePicker />
            </div>
          )}
          {current.game && gameArmour && !hasGameArmour(game!.armour, current.material) && (
            <p className="text-[11px] text-amber-400">{ARMOUR_MATERIALS[current.material]} isn't in {game!.file}, so it shows our design.</p>
          )}
          <div className="grid grid-cols-6 gap-1" role="radiogroup" aria-label="Armour material">
            {ARMOUR_MATERIAL_IDS.map((m: ArmourMaterial) => (
              <button
                key={m}
                role="radio"
                aria-checked={on && current.material === m}
                title={ARMOUR_MATERIALS[m]}
                onClick={() => update({ material: m, pieces: on ? current.pieces : ALL })}
                className={`flex flex-col items-center gap-0.5 p-1 rounded-md border text-[9px] font-bold ${on && current.material === m ? 'border-blue-500 bg-blue-500/15 text-zinc-100' : 'border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-500'}`}
              >
                <span className="w-4 h-4 rounded-sm border border-black/30" style={{ backgroundColor: m === 'leather' ? current.dye : MATERIAL_COLORS[m] }} />
                {ARMOUR_MATERIALS[m]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1">
            {ARMOUR_PIECE_IDS.map((p) => {
              const worn = on && current.pieces.includes(p);
              return (
                <button key={p} aria-pressed={worn} onClick={() => togglePiece(p)} className={`py-1.5 rounded-md border text-[11px] font-bold ${worn ? 'border-sky-500/70 bg-sky-500/10 text-sky-200' : 'border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>
                  {ARMOUR_PIECES[p]}
                </button>
              );
            })}
          </div>
          <div className="flex gap-1.5">
            {current.material === 'leather' && on && (
              <button onClick={() => update({ dye: brushColor })} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md border border-zinc-700 bg-zinc-800 text-[11px] font-bold text-zinc-300 hover:text-white">
                <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: brushColor }} /> Dye with brush colour
              </button>
            )}
            <button onClick={() => setArmour(null)} disabled={!on} className="flex-1 py-1.5 rounded-md border border-zinc-700 bg-zinc-800 text-[11px] font-bold text-zinc-300 hover:text-white disabled:opacity-40">
              Take it off
            </button>
          </div>
          <p className="text-[10px] text-zinc-500">Only on the preview: the armour is never added to your skin. It's hidden while you paint on the model.</p>
        </div>
      )}
    </div>
  );
};

export default ArmourPanel;
