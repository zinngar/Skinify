import React, { Suspense, lazy, useEffect, useState } from 'react';
import { History, LayoutGrid, Star, X } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { themeLabel } from '../lib/themeLabels';
import { frontView } from '../lib/thumbnail';
import type { SavedSkin } from '../lib/library';

const Thumb: React.FC<{ skin: SavedSkin }> = ({ skin }) => {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setSrc(frontView(img, `${skin.model}:${skin.data}`, skin.model));
    img.src = skin.data;
  }, [skin.data, skin.model]);
  return src ? <img src={src} alt="" className="h-full w-auto [image-rendering:pixelated]" /> : null;
};

const name = (skin: SavedSkin) => skin.name || (skin.kind ? themeLabel(skin.kind) : 'Mixed skin');
const SkinGallery = lazy(() => import('./SkinGallery'));

/** Recently generated skins and starred favorites, saved in this browser. */
const SkinLibrary: React.FC = () => {
  const { recent, favorites, openSaved, removeFavorite, skinData } = useSkin();
  const [gallery, setGallery] = useState(false);
  if (!recent.length && !favorites.length) return null;

  const row = (title: string, icon: React.ReactNode, skins: SavedSkin[], removable: boolean, empty: string) => (
    <div>
      <h3 className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
        {icon} {title}
        {removable && skins.length > 0 && (
          <button onClick={() => setGallery(true)} className="ml-auto flex items-center gap-1 normal-case tracking-normal text-[11px] font-semibold text-blue-400 hover:text-blue-300">
            <LayoutGrid size={11} /> Gallery
          </button>
        )}
      </h3>
      {skins.length ? (
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {skins.map((s) => (
            <div key={s.id} className="relative shrink-0 group/thumb">
              <button
                onClick={() => openSaved(s)}
                title={`Open: ${name(s)}`}
                aria-label={`Open ${name(s)}`}
                className={`h-16 w-11 flex items-center justify-center p-1 rounded-md border transition-colors ${
                  s.data === skinData ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-600'
                }`}
              >
                <Thumb skin={s} />
              </button>
              {removable && (
                <button
                  onClick={() => removeFavorite(s.id)}
                  aria-label={`Remove ${name(s)} from favorites`}
                  title="Remove from favorites"
                  className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center rounded-full bg-zinc-900 border border-zinc-700 text-zinc-500 hover:text-red-400 lg:opacity-0 lg:group-hover/thumb:opacity-100 transition-opacity"
                >
                  <X size={10} />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-zinc-600">{empty}</p>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {row('Favorites', <Star size={11} />, favorites, true, 'Tap ☆ under the preview to keep a skin here.')}
      {recent.length > 0 && row('Recent', <History size={11} />, recent, false, '')}
      {gallery && (
        <Suspense fallback={null}>
          <SkinGallery onClose={() => setGallery(false)} />
        </Suspense>
      )}
    </div>
  );
};

export default SkinLibrary;
