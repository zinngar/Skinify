import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, ChevronDown, Pin, PinOff, Undo2 } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { figureView } from '../lib/thumbnail';
import type { ArmModel } from '../lib/armModel';

/** Front and back of a skin, drawn with crisp pixels. */
const Figures: React.FC<{ data: string; model: ArmModel; label: string }> = ({ data, model, label }) => {
  const [views, setViews] = useState<[string, string] | null>(null);
  useEffect(() => {
    if (!data) return;
    let live = true;
    const img = new Image();
    img.onload = () => { if (live) setViews([figureView(img, model, 'front', 3), figureView(img, model, 'back', 3)]); };
    img.src = data;
    return () => { live = false; };
  }, [data, model]);
  return (
    <figure className="flex-1 min-w-0 flex flex-col items-center gap-1">
      <div className="flex justify-center gap-1.5 h-24">
        {views?.map((v, i) => <img key={i} src={v} alt={`${label}, ${i ? 'back' : 'front'}`} className="h-full w-auto [image-rendering:pixelated]" />)}
      </div>
      <figcaption className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{label}</figcaption>
    </figure>
  );
};

/** Pin a skin, keep rolling or editing, and compare: go back to the pinned one or swap them. */
const ComparePanel: React.FC = () => {
  const { skinData, armModel, pinned, setPinned, openSaved } = useSkin();
  const [open, setOpen] = useState(false);
  const pinNow = () => setPinned({ data: skinData, model: armModel });
  const goBack = () => { if (pinned) openSaved({ id: 'pinned', data: pinned.data, model: pinned.model }); };
  const swap = () => {
    if (!pinned) return;
    const current = { data: skinData, model: armModel };
    openSaved({ id: 'pinned', data: pinned.data, model: pinned.model });
    setPinned(current);
  };
  const same = pinned?.data === skinData && pinned?.model === armModel;
  const btn = 'flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md border border-zinc-700 bg-zinc-800 text-[11px] font-bold text-zinc-300 hover:text-white disabled:opacity-40 disabled:pointer-events-none';

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full flex items-center gap-2 px-3 py-2 text-[11px] font-bold text-zinc-300 hover:text-white">
        <Pin size={13} className={pinned ? 'text-amber-400' : 'text-zinc-500'} />
        Compare {pinned ? <span className="text-amber-400 font-semibold">· pinned</span> : <span className="text-zinc-500 font-semibold">· pin a skin to compare</span>}
        <ChevronDown size={14} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          {pinned ? (
            <>
              <div className="flex gap-2 p-2 rounded-lg bg-zinc-950/50 border border-zinc-800">
                <Figures data={pinned.data} model={pinned.model} label="Pinned" />
                <div className="w-px bg-zinc-800" />
                <Figures data={skinData} model={armModel} label={same ? 'Now (same)' : 'Now'} />
              </div>
              <div className="flex gap-1.5">
                <button onClick={goBack} disabled={same} className={btn} title="Open the pinned skin (undo brings this one back)"><Undo2 size={13} /> Use pinned</button>
                <button onClick={swap} disabled={same} className={btn} title="Open the pinned skin and pin this one"><ArrowLeftRight size={13} /> Swap</button>
              </div>
              <div className="flex gap-1.5">
                <button onClick={pinNow} disabled={same} className={btn}><Pin size={13} /> Pin this instead</button>
                <button onClick={() => setPinned(null)} className={btn}><PinOff size={13} /> Unpin</button>
              </div>
            </>
          ) : (
            <>
              <button onClick={pinNow} disabled={!skinData} className={btn + ' w-full'}><Pin size={13} /> Pin this skin</button>
              <p className="text-[10px] text-zinc-500">Pin a skin you like, then keep rolling or editing. You'll see both side by side and can go back with one tap.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ComparePanel;
