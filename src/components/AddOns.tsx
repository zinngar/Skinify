import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { ADDON_GROUPS } from '../lib/addons';

/** Accessories that paint onto whatever skin is loaded: uploaded, drawn or generated. */
const AddOns: React.FC = () => {
  const { addAddon, brushColor } = useSkin();
  const [useBrush, setUseBrush] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[11px] text-zinc-500 leading-snug">
        Add things to any skin, including one you imported. Tap again for another color; undo takes it off.
      </p>
      <label className="flex items-center gap-2 text-[11px] font-semibold text-zinc-400 cursor-pointer select-none">
        <input type="checkbox" checked={useBrush} onChange={(e) => setUseBrush(e.target.checked)} className="w-4 h-4 accent-blue-500" />
        Use my brush color
        <span className="w-4 h-4 rounded border border-zinc-600" style={{ backgroundColor: brushColor }} />
      </label>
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
