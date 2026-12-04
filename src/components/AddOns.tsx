import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useSkinPixels } from '../hooks/useSkinPixels';
import type { AddonEntry } from '../context/SkinContext';
import { useSkin } from '../context/SkinContext';
import { ADDON_GROUPS } from '../lib/addons';

/** Accessories that paint onto whatever skin is loaded: uploaded, drawn or generated. */
const AddOns: React.FC = () => {
  const { addAddon, brushColor, addonHistory, removeAddon, skinData } = useSkin();
  const [useBrush, setUseBrush] = useState(false);
  const px = useSkinPixels(skinData);
  const labels = new Map<string, string>(ADDON_GROUPS.flatMap((g) => g.items.map((i) => [i.id, i.label] as [string, string])));
  /** Is this add-on still on the skin (most of what it painted is still there)? */
  const onSkin = (e: AddonEntry) => {
    if (!px) return false;
    let changed = 0, kept = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (e.before[i] === e.after[i] && e.before[i + 1] === e.after[i + 1] && e.before[i + 2] === e.after[i + 2] && e.before[i + 3] === e.after[i + 3]) continue;
      changed++;
      if (px[i] === e.after[i] && px[i + 1] === e.after[i + 1] && px[i + 2] === e.after[i + 2] && px[i + 3] === e.after[i + 3]) kept++;
    }
    return changed > 0 && kept >= changed / 2;
  };
  const current = addonHistory.filter(onSkin).reverse();

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11px] text-zinc-500 leading-snug">
        Add things to any skin, including one you imported. Tap again for another color. Added something by mistake? Tap it under "On this skin" to take it off.
      </p>
      <label className="flex items-center gap-2 text-[11px] font-semibold text-zinc-400 cursor-pointer select-none">
        <input type="checkbox" checked={useBrush} onChange={(e) => setUseBrush(e.target.checked)} className="w-4 h-4 accent-blue-500" />
        Use my brush color
        <span className="w-4 h-4 rounded border border-zinc-600" style={{ backgroundColor: brushColor }} />
      </label>
      {current.length > 0 && (
        <div className="p-2 rounded-lg border border-zinc-800 bg-zinc-900/40">
          <h3 className="text-[10px] text-zinc-500 uppercase font-bold mb-1.5">On this skin (tap × to remove)</h3>
          <div className="flex flex-wrap gap-1">
            {current.map((e) => (
              <button
                key={e.key}
                onClick={() => removeAddon(e.key)}
                aria-label={`Remove ${labels.get(e.id) ?? e.id}`}
                className="flex items-center gap-1 pl-2.5 pr-2 py-1.5 lg:py-1 rounded-full text-[11px] font-semibold border bg-blue-600/20 border-blue-500/50 text-blue-100 hover:bg-red-600/30 hover:border-red-500/60 active:scale-95 transition-all"
              >
                {labels.get(e.id) ?? e.id}
                <X size={12} />
              </button>
            ))}
          </div>
        </div>
      )}
      {ADDON_GROUPS.map((g) => (
        <div key={g.label}>
          <h3 className="text-[10px] text-zinc-500 uppercase font-bold mb-1.5">{g.label}</h3>
          <div className="flex flex-wrap gap-1">
            {g.items.map((item) => (
              <button
                key={item.id}
                onClick={() => addAddon(item.id, useBrush ? brushColor : undefined)}
                className="flex items-center gap-1 px-2.5 py-1.5 lg:py-1 rounded-full text-[11px] font-semibold border bg-zinc-800 border-zinc-700 text-zinc-300 hover:text-white hover:border-zinc-500 active:scale-95 transition-all"
              >
                <Plus size={11} className="text-zinc-500" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default AddOns;
