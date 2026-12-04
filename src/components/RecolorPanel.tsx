import React, { useRef, useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { useSkinPixels } from '../hooks/useSkinPixels';
import { adjustColors, fromHex, replaceColor, usedColors } from '../lib/colorOps';

/** Swap one colour for the brush colour everywhere, or shift the colours of the whole skin. */
const RecolorPanel: React.FC = () => {
  const { canvasRef, skinData, setSkinData, saveHistory, brushColor, paintMask } = useSkin();
  const px = useSkinPixels(skinData);
  const colors = px ? usedColors(px, paintMask, 14).slice(0, 24) : [];
  const [from, setFrom] = useState<string | null>(null);
  const [tolerance, setTolerance] = useState(24);
  const [adj, setAdj] = useState({ hue: 0, sat: 0, light: 0 });
  // the skin as it was before the sliders moved, so the preview can be redone or cancelled
  const before = useRef<ImageData | null>(null);

  const ctx = () => canvasRef.current?.getContext('2d', { willReadFrequently: true }) ?? null;
  const show = () => canvasRef.current && setSkinData(canvasRef.current.toDataURL());

  const swap = () => {
    const c = ctx();
    if (!c || !from) return;
    const img = c.getImageData(0, 0, 64, 64);
    if (replaceColor(img.data, fromHex(from), fromHex(brushColor), tolerance, paintMask)) {
      c.putImageData(img, 0, 0);
      saveHistory();
    }
    setFrom(null);
  };

  const preview = (next: typeof adj) => {
    setAdj(next);
    const c = ctx();
    if (!c) return;
    before.current ??= c.getImageData(0, 0, 64, 64);
    const img = new ImageData(new Uint8ClampedArray(before.current.data), 64, 64);
    adjustColors(img.data, next.hue, next.sat, next.light, paintMask);
    c.putImageData(img, 0, 0);
    show();
  };
  const apply = () => {
    before.current = null;
    setAdj({ hue: 0, sat: 0, light: 0 });
    saveHistory();
  };
  const cancel = () => {
    const c = ctx();
    if (c && before.current) c.putImageData(before.current, 0, 0);
    before.current = null;
    setAdj({ hue: 0, sat: 0, light: 0 });
    show();
  };
  const changed = adj.hue !== 0 || adj.sat !== 0 || adj.light !== 0;

  const slider = (key: keyof typeof adj, label: string, min: number, max: number) => (
    <label className="flex items-center gap-2 text-[11px] text-zinc-400">
      <span className="w-16 shrink-0">{label}</span>
      <input
        type="range" min={min} max={max} value={adj[key]}
        onChange={(e) => preview({ ...adj, [key]: +e.target.value })}
        className="flex-1 accent-blue-500"
        aria-label={label}
      />
      <span className="w-8 text-right font-mono text-zinc-500">{adj[key]}</span>
    </label>
  );

  return (
    <div className="space-y-3">
      <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">Recolour</h3>
      {paintMask && <p className="text-[10px] text-amber-400/80 px-1 -mt-2">Only the pixels you can paint change.</p>}

      <div className="space-y-2">
        <p className="text-[11px] text-zinc-400 px-1">Swap a colour for the brush colour (tap one):</p>
        <div className="grid grid-cols-8 gap-1">
          {colors.map((c) => (
            <button
              key={c.hex}
              onClick={() => setFrom(from === c.hex ? null : c.hex)}
              title={`${c.hex} (${c.count} pixels)`}
              aria-label={`Swap ${c.hex}`}
              aria-pressed={from === c.hex}
              className={`aspect-square rounded border-2 ${from === c.hex ? 'border-white scale-110' : 'border-zinc-700'}`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
          {!colors.length && <span className="col-span-8 text-[11px] text-zinc-600">The skin is empty.</span>}
        </div>
        {from && (
          <div className="space-y-2 p-2 rounded-lg bg-zinc-800/60">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded border border-zinc-600" style={{ backgroundColor: from }} />
              <ArrowRight size={14} className="text-zinc-500" />
              <span className="w-7 h-7 rounded border border-zinc-600" style={{ backgroundColor: brushColor }} />
              <button onClick={swap} className="ml-auto px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold">
                Swap colour
              </button>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-zinc-400">
              <span className="shrink-0">Similar shades</span>
              <input type="range" min={0} max={80} value={tolerance} onChange={(e) => setTolerance(+e.target.value)} className="flex-1 accent-blue-500" aria-label="Similar shades" />
            </label>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] text-zinc-400 px-1">Shift all colours:</p>
        {slider('hue', 'Hue', -180, 180)}
        {slider('sat', 'Saturation', -100, 100)}
        {slider('light', 'Brightness', -50, 50)}
        {changed && (
          <div className="flex gap-2 pt-1">
            <button onClick={apply} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold">
              <Check size={13} /> Apply
            </button>
            <button onClick={cancel} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold">
              <RotateCcw size={13} /> Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecolorPanel;
