import React from 'react';
import { AlertTriangle, CheckCircle2, Wrench, X } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { useSkinPixels } from '../hooks/useSkinPixels';
import { checkSkin, fixSkin, type IssueId } from '../lib/skinCheck';

/** Problems that would make the skin look wrong in the game, each with a one-tap fix. */
const SkinCheck: React.FC = () => {
  const { skinData, armModel, canvasRef, saveHistory, setCheckOpen } = useSkin();
  const px = useSkinPixels(skinData);
  const issues = px ? checkSkin(px, armModel) : [];

  const fix = (ids: IssueId[]) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    let d: Uint8ClampedArray = ctx.getImageData(0, 0, 64, 64).data;
    for (const id of ids) d = fixSkin(d, armModel, id);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(d), 64, 64), 0, 0);
    saveHistory();
  };

  return (
    <div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-2.5 space-y-2" role="region" aria-label="Skin check">
      <div className="flex items-center gap-2">
        {issues.length ? <AlertTriangle size={14} className="text-amber-400" /> : <CheckCircle2 size={14} className="text-emerald-400" />}
        <span className="text-xs font-semibold text-zinc-200">{issues.length ? `${issues.length} thing${issues.length > 1 ? 's' : ''} to check` : 'This skin looks good for the game'}</span>
        <button onClick={() => setCheckOpen(false)} className="ml-auto text-zinc-500 hover:text-zinc-200" aria-label="Close skin check"><X size={14} /></button>
      </div>
      {issues.map((i) => (
        <div key={i.id} className="space-y-1 border-t border-zinc-700/60 pt-2">
          <p className="text-[11px] font-semibold text-zinc-300">{i.title}</p>
          <p className="text-[10px] text-zinc-500">{i.detail}</p>
          <button onClick={() => fix([i.id])} className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300">
            <Wrench size={11} /> {i.fix}
          </button>
        </div>
      ))}
      {issues.length > 1 && (
        <button onClick={() => fix(issues.map((i) => i.id))} className="w-full py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold">
          Fix everything
        </button>
      )}
    </div>
  );
};

export default SkinCheck;
