import React, { useEffect, useRef } from 'react';
import { useSkin } from '../context/SkinContext';

/** Every step you can go back to, as small pictures of the texture: tap one to jump there. */
const HistoryStrip: React.FC = () => {
  const { timeline, jumpTo } = useSkin();
  const { steps, at } = timeline;
  const stripRef = useRef<HTMLDivElement>(null);

  // keep the current step in view
  useEffect(() => {
    const el = stripRef.current?.children[at] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [at, steps.length]);

  if (steps.length < 2) return null;
  return (
    <div className="space-y-1">
      <div className="flex justify-between px-1 text-[10px] text-zinc-500">
        <span>Timeline</span>
        <span>step {at + 1} of {steps.length}</span>
      </div>
      <div ref={stripRef} className="flex gap-1 overflow-x-auto pb-1" role="list" aria-label="Undo timeline">
        {steps.map((d, i) => (
          <button
            key={i}
            role="listitem"
            onClick={() => jumpTo(i)}
            title={i === at ? 'Now' : i === 0 ? 'Start' : `Step ${i + 1}`}
            aria-current={i === at ? 'step' : undefined}
            className={`shrink-0 w-10 h-10 rounded-md bg-zinc-950 border-2 p-0.5 transition-opacity ${
              i === at ? 'border-indigo-500' : i > at ? 'border-zinc-800 opacity-40 hover:opacity-80' : 'border-zinc-800 hover:border-zinc-600'
            }`}
          >
            <img src={d} alt="" className="w-full h-full" style={{ imageRendering: 'pixelated' }} />
          </button>
        ))}
      </div>
    </div>
  );
};

export default HistoryStrip;
