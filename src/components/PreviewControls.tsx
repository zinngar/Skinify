import React, { useState } from 'react';
import { Link2, Check, Star } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { shareUrl } from '../lib/library';
import type { ArmModel } from '../lib/armModel';

/** Under the 3D preview: classic/slim arms, favorite and share. */
const PreviewControls: React.FC = () => {
  const { armModel, setArmModel, skinData, isFavorite, toggleFavorite } = useSkin();
  const [copied, setCopied] = useState<'copied' | 'failed' | null>(null);

  const share = async () => {
    const url = shareUrl(skinData, armModel);
    try {
      await navigator.clipboard.writeText(url);
      setCopied('copied');
    } catch {
      // no clipboard access (e.g. an embedded page): fall back to the system share sheet
      try {
        if (!navigator.share) throw new Error('no share');
        await navigator.share({ title: 'My Minecraft skin', url });
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        setCopied('failed');
      }
    }
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-semibold text-zinc-500 shrink-0">Arms</span>
      <div className="flex-1 grid grid-cols-2 p-0.5 rounded-lg bg-zinc-900 border border-zinc-800" role="radiogroup" aria-label="Arms">
        {([['classic', 'Classic'], ['slim', 'Slim']] as [ArmModel, string][]).map(([m, text]) => (
          <button
            key={m}
            role="radio"
            aria-checked={armModel === m}
            onClick={() => setArmModel(m)}
            title={m === 'classic' ? '4 pixels wide (Steve)' : '3 pixels wide (Alex)'}
            className={`py-1.5 lg:py-1 rounded-md text-[11px] font-bold transition-colors ${
              armModel === m ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
      <button
        onClick={toggleFavorite}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        className={`w-9 h-9 lg:w-8 lg:h-8 shrink-0 flex items-center justify-center rounded-lg border transition-colors ${
          isFavorite ? 'bg-amber-500/15 border-amber-500/60 text-amber-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
        }`}
      >
        <Star size={15} fill={isFavorite ? 'currentColor' : 'none'} />
      </button>
      <button
        onClick={share}
        aria-label="Copy share link"
        title="Copy a link that opens this skin"
        className={`h-9 lg:h-8 shrink-0 flex items-center gap-1.5 px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
          copied === 'copied' ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-300' : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:text-white'
        }`}
      >
        {copied === 'copied' ? <Check size={14} /> : <Link2 size={14} />}
        {copied === 'copied' ? 'Copied' : copied === 'failed' ? 'Failed' : 'Share'}
      </button>
    </div>
  );
};

export default PreviewControls;
