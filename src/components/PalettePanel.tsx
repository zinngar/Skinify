import React, { useEffect, useRef, useState } from 'react';
import { Plus, X, Download, ImageUp, Wand2 } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { useSkinPixels } from '../hooks/useSkinPixels';
import { paletteFromPixels, recolorToPalette, usedColors, type RGB } from '../lib/colorOps';

const BASIC = [
  '#ff0000', '#ff8800', '#ffff00', '#00ff00',
  '#00ffff', '#0000ff', '#8800ff', '#ff00ff',
  '#ffffff', '#888888', '#444444', '#000000',
  '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3',
  '#d0e0e3', '#cfe2f3', '#d9d2e9', '#ead1dc',
];
const KEY = 'skinify.palette';
const MAX = 32;

const loadMine = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)).slice(0, MAX) : [];
  } catch {
    return [];
  }
};

type Tab = 'basic' | 'skin' | 'picture' | 'mine';

/** The skin tone: the most common colour on the cheeks (front of the head, below the eyes). */
const skinTone = (px: Uint8ClampedArray): RGB | null => {
  const counts = new Map<string, number>();
  for (let y = 13; y < 16; y++) for (let x = 8; x < 16; x++) {
    const i = (y * 64 + x) * 4;
    if (px[i + 3]) counts.set(`${px[i]},${px[i + 1]},${px[i + 2]}`, (counts.get(`${px[i]},${px[i + 1]},${px[i + 2]}`) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return top ? (top[0].split(',').map(Number) as RGB) : null;
};

/** Colour swatches: a basic set, the colours on this skin, and the user's own saved palette. */
const PalettePanel: React.FC = () => {
  const { brushColor, setBrushColor, skinData, canvasRef, saveHistory, paintMask } = useSkin();
  const [picture, setPicture] = useState<{ url: string; colors: string[] } | null>(null);
  const [keepTone, setKeepTone] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  /** Read a picture, shrink it, and take its main colours. */
  const onPicture = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 96 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k));
      c.height = Math.max(1, Math.round(img.height * k));
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      setPicture((old) => { if (old) URL.revokeObjectURL(old.url); return { url, colors: paletteFromPixels(ctx.getImageData(0, 0, c.width, c.height).data, 10) }; });
    };
    img.src = url;
  };

  const recolor = () => {
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
    if (!ctx || !picture) return;
    const img = ctx.getImageData(0, 0, 64, 64);
    if (recolorToPalette(img.data, picture.colors, keepTone ? skinTone(img.data) : null, paintMask)) {
      ctx.putImageData(img, 0, 0);
      saveHistory();
    }
  };
  const [tab, setTab] = useState<Tab>('basic');
  const [mine, setMine] = useState<string[]>(loadMine);
  const [editing, setEditing] = useState(false);
  const px = useSkinPixels(skinData);
  const onSkin = px ? usedColors(px, null, 14).slice(0, 24).map((c) => c.hex) : [];

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* storage full or blocked */ }
  }, [mine]);

  const add = (colors: string[]) => setMine((m) => [...m, ...colors.map((c) => c.toLowerCase()).filter((c, i, a) => !m.includes(c) && a.indexOf(c) === i)].slice(0, MAX));

  const swatches = tab === 'basic' ? BASIC : tab === 'skin' ? onSkin : tab === 'picture' ? picture?.colors ?? [] : mine;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">Palette</h3>
        <div className="ml-auto flex p-0.5 rounded-lg bg-zinc-800" role="tablist" aria-label="Palette">
          {([['basic', 'Basic'], ['skin', 'This skin'], ['picture', 'Picture'], ['mine', 'Mine']] as [Tab, string][]).map(([id, text]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => { setTab(id); setEditing(false); }}
              className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors ${tab === id ? 'bg-zinc-600 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-10 lg:grid-cols-8 gap-1.5">
        {swatches.map((c) => (
          <button
            key={c}
            onClick={() => (editing ? setMine((m) => m.filter((x) => x !== c)) : setBrushColor(c))}
            className={`relative w-full aspect-square rounded-sm border border-zinc-800 hover:scale-110 transition-transform ${!editing && brushColor.toLowerCase() === c ? 'ring-2 ring-blue-400' : ''}`}
            style={{ backgroundColor: c }}
            title={editing ? `Remove ${c}` : c}
          >
            {editing && <X size={12} className="absolute inset-0 m-auto text-white drop-shadow-[0_0_2px_#000]" />}
          </button>
        ))}
        {tab === 'mine' && !editing && mine.length < MAX && (
          <button
            onClick={() => add([brushColor])}
            className="w-full aspect-square rounded-sm border border-dashed border-zinc-600 text-zinc-400 hover:text-white flex items-center justify-center"
            title="Add the brush colour"
            aria-label="Add the brush colour to my palette"
          >
            <Plus size={14} />
          </button>
        )}
      </div>

      {tab === 'picture' && (
        <div className="space-y-2">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onPicture(e.target.files?.[0]); e.target.value = ''; }} aria-label="Choose a picture" />
          <div className="flex items-center gap-2">
            {picture && <img src={picture.url} alt="Your picture" className="w-12 h-12 object-cover rounded border border-zinc-700" />}
            <button onClick={() => fileRef.current?.click()} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-zinc-600 text-[11px] font-semibold text-zinc-300 hover:text-white hover:border-zinc-400">
              <ImageUp size={14} /> {picture ? 'Another picture' : 'Choose a picture'}
            </button>
          </div>
          {picture && (
            <>
              <button onClick={recolor} className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-gradient-to-br from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white text-[11px] font-bold">
                <Wand2 size={13} /> Recolour the skin with these
              </button>
              <div className="flex items-center gap-3 px-1 text-[11px]">
                <label className="flex items-center gap-1.5 text-zinc-400 cursor-pointer select-none">
                  <input type="checkbox" checked={keepTone} onChange={(e) => setKeepTone(e.target.checked)} className="accent-blue-500" /> Keep skin tone
                </label>
                <button onClick={() => { add(picture.colors); setTab('mine'); }} className="ml-auto flex items-center gap-1.5 text-blue-400 hover:text-blue-300">
                  <Download size={12} /> Save to my palette
                </button>
              </div>
            </>
          )}
          {!picture && <p className="text-[11px] text-zinc-600 px-1">Take the main colours from any picture: use them as a palette, or recolour the skin with them. The picture stays on your device.</p>}
        </div>
      )}
      {tab === 'skin' && !onSkin.length && <p className="text-[11px] text-zinc-600 px-1">The skin is empty.</p>}
      {tab === 'skin' && onSkin.length > 0 && (
        <button onClick={() => { add(onSkin); setTab('mine'); }} className="flex items-center gap-1.5 text-[11px] text-blue-400 hover:text-blue-300 px-1">
          <Download size={12} /> Save these to my palette
        </button>
      )}
      {tab === 'mine' && (
        <div className="flex items-center gap-3 px-1 text-[11px]">
          {!mine.length && <span className="text-zinc-600">Tap + to save the brush colour.</span>}
          {mine.length > 0 && (
            <button onClick={() => setEditing(!editing)} className="text-blue-400 hover:text-blue-300">
              {editing ? 'Done' : 'Remove colours'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default PalettePanel;
