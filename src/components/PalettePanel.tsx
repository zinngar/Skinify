import React, { useEffect, useState } from 'react';
import { Plus, X, Download } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { useSkinPixels } from '../hooks/useSkinPixels';
import { usedColors } from '../lib/colorOps';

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

type Tab = 'basic' | 'skin' | 'mine';

/** Colour swatches: a basic set, the colours on this skin, and the user's own saved palette. */
const PalettePanel: React.FC = () => {
  const { brushColor, setBrushColor, skinData } = useSkin();
  const [tab, setTab] = useState<Tab>('basic');
  const [mine, setMine] = useState<string[]>(loadMine);
  const [editing, setEditing] = useState(false);
  const px = useSkinPixels(skinData);
  const onSkin = px ? usedColors(px, null, 14).slice(0, 24).map((c) => c.hex) : [];

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* storage full or blocked */ }
  }, [mine]);

  const add = (colors: string[]) => setMine((m) => [...m, ...colors.map((c) => c.toLowerCase()).filter((c, i, a) => !m.includes(c) && a.indexOf(c) === i)].slice(0, MAX));

  const swatches = tab === 'basic' ? BASIC : tab === 'skin' ? onSkin : mine;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">Palette</h3>
        <div className="ml-auto flex p-0.5 rounded-lg bg-zinc-800" role="tablist" aria-label="Palette">
          {([['basic', 'Basic'], ['skin', 'This skin'], ['mine', 'Mine']] as [Tab, string][]).map(([id, text]) => (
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
