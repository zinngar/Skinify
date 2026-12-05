import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Download, Package, Sparkles } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { TOTEM_POSES, TOTEM_POSE_IDS, skinTotem, totemCanvas, totemPack, type TotemPose } from '../lib/totem';
import { downloadBlob } from '../lib/zip';

/** Turn the skin into a little 16 × 16 totem figure, and download it or a resource pack with it. */
const TotemPanel: React.FC = () => {
  const { skinData, armModel } = useSkin();
  const [open, setOpen] = useState(false);
  const [pose, setPose] = useState<TotemPose>('out');
  const [outline, setOutline] = useState(true);
  const [busy, setBusy] = useState(false);

  const [pixels, setPixels] = useState<Uint8ClampedArray | null>(null);
  useEffect(() => {
    if (!skinData || !open) return;
    let live = true;
    const img = new Image();
    img.onload = () => {
      if (!live) return;
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      setPixels(ctx.getImageData(0, 0, 64, 64).data);
    };
    img.src = skinData;
    return () => { live = false; };
  }, [skinData, open]);

  const totems = useMemo(
    () => (pixels ? Object.fromEntries(TOTEM_POSE_IDS.map((p) => [p, skinTotem(pixels, armModel, { pose: p, outline })])) as Record<TotemPose, Uint8ClampedArray<ArrayBuffer>> : null),
    [pixels, armModel, outline],
  );
  const urls = useMemo(
    () => (totems ? Object.fromEntries(TOTEM_POSE_IDS.map((p) => [p, totemCanvas(totems[p], 8).toDataURL()])) as Record<TotemPose, string> : null),
    [totems],
  );

  const savePicture = () => {
    if (!totems) return;
    totemCanvas(totems[pose], 16).toBlob((b) => b && downloadBlob(b, 'totem.png'), 'image/png');
  };
  const savePack = async () => {
    if (!totems) return;
    setBusy(true);
    try { downloadBlob(await totemPack(totems[pose]), 'totem-pack.zip'); } finally { setBusy(false); }
  };

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full flex items-center gap-2 px-3 py-2 text-[11px] font-bold text-zinc-300 hover:text-white">
        <Sparkles size={13} className="text-yellow-400" />
        Totem of your skin
        <ChevronDown size={14} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && urls && (
        <div className="px-3 pb-3 space-y-2">
          <div className="flex gap-3 items-center">
            <div
              className="w-24 h-24 shrink-0 rounded-lg border border-zinc-700 grid place-items-center"
              style={{ background: 'repeating-conic-gradient(#27272a 0% 25%, #1f1f23 0% 50%) 0 0 / 12px 12px' }}
            >
              <img src={urls[pose]} alt={`Totem, ${TOTEM_POSES[pose].toLowerCase()}`} className="w-20 h-20" style={{ imageRendering: 'pixelated' }} />
            </div>
            <div className="flex flex-col gap-1 flex-1 min-w-0" role="radiogroup" aria-label="Totem pose">
              {TOTEM_POSE_IDS.map((p) => (
                <button
                  key={p}
                  role="radio"
                  aria-checked={pose === p}
                  onClick={() => setPose(p)}
                  className={`flex items-center gap-2 px-1.5 py-1 rounded-md border text-[11px] font-bold ${pose === p ? 'border-yellow-500/70 bg-yellow-500/10 text-yellow-100' : 'border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200'}`}
                >
                  <img src={urls[p]} alt="" className="w-5 h-5" style={{ imageRendering: 'pixelated' }} />
                  {TOTEM_POSES[p]}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-[11px] text-zinc-400">
            <input type="checkbox" checked={outline} onChange={(e) => setOutline(e.target.checked)} className="accent-yellow-500" />
            Dark outline
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button onClick={savePicture} className="flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-bold">
              <Download size={13} /> Picture
            </button>
            <button onClick={savePack} disabled={busy} className="flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-zinc-950 text-[11px] font-bold">
              <Package size={13} /> Resource pack
            </button>
          </div>
          <p className="text-[10px] leading-snug text-zinc-500">
            The resource pack is for Java Edition: put the .zip in your <span className="text-zinc-400">resourcepacks</span> folder and turn it on, and the totem shows your skin.
          </p>
        </div>
      )}
    </div>
  );
};

export default TotemPanel;
