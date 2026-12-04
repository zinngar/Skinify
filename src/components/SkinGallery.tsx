import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckSquare, Download, Package, Square, Trash2, X } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { themeLabel } from '../lib/themeLabels';
import { figureView } from '../lib/thumbnail';
import { makeSkinPack } from '../lib/bedrock';
import { downloadBlob, makeZip } from '../lib/zip';
import type { SavedSkin } from '../lib/library';

const skinName = (s: SavedSkin) => s.name || (s.kind ? themeLabel(s.kind) : 'Mixed skin');

const pngBytes = (dataUrl: string) => Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
const fileName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'skin';

/** Front and back views of a saved skin, drawn big with crisp pixels. */
const Views: React.FC<{ skin: SavedSkin }> = ({ skin }) => {
  const [views, setViews] = useState<[string, string] | null>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setViews([figureView(img, skin.model, 'front', 4), figureView(img, skin.model, 'back', 4)]);
    img.src = skin.data;
  }, [skin.data, skin.model]);
  if (!views) return <div className="h-32" />;
  return (
    <div className="flex justify-center gap-3 h-32">
      {views.map((v, i) => <img key={i} src={v} alt={i ? 'Back' : 'Front'} className="h-full w-auto [image-rendering:pixelated]" />)}
    </div>
  );
};

/** All favorites in a big grid: open, rename, remove, and download one or many (PNG zip or Bedrock pack). */
const SkinGallery: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { favorites, openSaved, removeFavorite, renameFavorite, skinData } = useSkin();
  const [selected, setSelected] = useState<string[]>([]);
  const picked = favorites.filter((s) => selected.includes(s.id));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (id: string) => setSelected((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const names = (skins: SavedSkin[]) => {
    // unique file names: "knight", "knight-2", ...
    const seen = new Map<string, number>();
    return skins.map((s) => {
      const base = fileName(skinName(s));
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      return n > 1 ? `${base}-${n}` : base;
    });
  };
  const downloadOne = (s: SavedSkin) => {
    const a = document.createElement('a');
    a.href = s.data;
    a.download = `${fileName(skinName(s))}.png`;
    a.click();
  };
  const downloadZip = () => {
    const n = names(picked);
    downloadBlob(makeZip(picked.map((s, i) => ({ name: `${n[i]}${s.model === 'slim' ? '-slim' : ''}.png`, data: pngBytes(s.data) }))), 'skins.zip');
  };
  const downloadPack = () => downloadBlob(
    makeSkinPack(picked.map((s) => ({ name: skinName(s), png: pngBytes(s.data), slim: s.model === 'slim' })), 'Skin Studio skins'),
    'skin-studio-skins.mcpack',
  );

  const btn = 'flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 disabled:pointer-events-none';

  return createPortal(
    <div className="fixed inset-0 z-50 bg-zinc-950/95 backdrop-blur-sm flex flex-col" role="dialog" aria-modal="true" aria-label="Skin gallery">
      <div className="flex flex-wrap items-center gap-2 p-3 lg:p-4 border-b border-zinc-800">
        <h2 className="text-sm font-bold text-zinc-200 mr-2">Gallery <span className="text-zinc-500 font-medium">({favorites.length})</span></h2>
        <button onClick={() => setSelected(selected.length === favorites.length ? [] : favorites.map((s) => s.id))} className={`${btn} bg-zinc-800 hover:bg-zinc-700 text-zinc-300`} disabled={!favorites.length}>
          {selected.length === favorites.length && favorites.length ? <CheckSquare size={14} /> : <Square size={14} />}
          {selected.length === favorites.length && favorites.length ? 'Select none' : 'Select all'}
        </button>
        <button onClick={downloadZip} disabled={!picked.length} className={`${btn} bg-indigo-600 hover:bg-indigo-500 text-white`}>
          <Download size={14} /> PNGs (.zip){picked.length ? ` · ${picked.length}` : ''}
        </button>
        <button onClick={downloadPack} disabled={!picked.length} className={`${btn} bg-zinc-800 hover:bg-zinc-700 text-zinc-300`} title="One Bedrock skin pack with every selected skin">
          <Package size={14} /> Bedrock pack
        </button>
        <button onClick={onClose} className="ml-auto w-9 h-9 flex items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800" aria-label="Close gallery">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 lg:p-6">
        {!favorites.length && <p className="text-center text-sm text-zinc-500 mt-16">No favorites yet. Tap ☆ under the 3D preview to keep a skin.</p>}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3">
          {favorites.map((s) => {
            const on = selected.includes(s.id);
            return (
              <div key={s.id} className={`rounded-xl border p-2.5 flex flex-col gap-2 ${on ? 'border-blue-500 bg-blue-500/10' : s.data === skinData ? 'border-zinc-600 bg-zinc-900' : 'border-zinc-800 bg-zinc-900/60'}`}>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => toggle(s.id)} aria-pressed={on} aria-label={`Select ${skinName(s)}`} className={on ? 'text-blue-400' : 'text-zinc-500 hover:text-zinc-300'}>
                    {on ? <CheckSquare size={16} /> : <Square size={16} />}
                  </button>
                  <input
                    key={s.name ?? ''}
                    defaultValue={skinName(s)}
                    aria-label="Skin name"
                    maxLength={40}
                    onBlur={(e) => e.target.value.trim() !== skinName(s) && renameFavorite(s.id, e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                    className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-zinc-200 rounded px-1 py-0.5 border border-transparent hover:border-zinc-700 focus:border-blue-500 outline-none"
                  />
                  {s.model === 'slim' && <span className="text-[9px] text-zinc-500 uppercase">slim</span>}
                </div>
                <button onClick={() => { openSaved(s); onClose(); }} className="rounded-lg bg-zinc-950/60 py-2 hover:bg-zinc-950" title="Open in the editor">
                  <Views skin={s} />
                </button>
                <div className="flex gap-1.5">
                  <button onClick={() => { openSaved(s); onClose(); }} className="flex-1 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-200">Open</button>
                  <button onClick={() => downloadOne(s)} className="w-8 flex items-center justify-center rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300" aria-label={`Download ${skinName(s)}`} title="Download PNG">
                    <Download size={13} />
                  </button>
                  <button
                    onClick={() => { removeFavorite(s.id); setSelected((l) => l.filter((x) => x !== s.id)); }}
                    className="w-8 flex items-center justify-center rounded-md bg-zinc-800 hover:bg-red-900/60 text-zinc-400 hover:text-red-300"
                    aria-label={`Remove ${skinName(s)}`}
                    title="Remove from favorites"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default SkinGallery;
