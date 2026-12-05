import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Dices, Download, Palette, X } from 'lucide-react';
import { useSkin } from '../context/SkinContext';
import { CAPE_DESIGNS, CAPE_DESIGN_IDS, capeDataUrl, capeFrontUrl, matchingCape, randomCape, type CapeDesign } from '../lib/capes';

type Source = 'match' | 'random';

/** Under the 3D preview: design a cape that matches the skin, see it on the model, download it. */
const CapeDesigner: React.FC = () => {
  const { skinData, cape, setCape, capeWear, setCapeWear } = useSkin();
  const [open, setOpen] = useState(false);
  const [design, setDesign] = useState<CapeDesign>('border');
  const [source, setSource] = useState<Source>('match');
  const [seed, setSeed] = useState(1);

  const [pixels, setPixels] = useState<Uint8ClampedArray | null>(null);
  useEffect(() => {
    if (!skinData) return;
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
  }, [skinData]);

  const specFor = (d: CapeDesign) => (source === 'match' ? matchingCape(pixels, seed, d) : randomCape(seed, d));
  const spec = specFor(design);
  const url = capeDataUrl(spec);
  const previews = useMemo(
    () => Object.fromEntries(CAPE_DESIGN_IDS.map((d) => [d, capeFrontUrl(source === 'match' ? matchingCape(pixels, seed, d) : randomCape(seed, d))])),
    [pixels, seed, source],
  );

  // While a cape is on, keep it in step with the design and the skin
  useEffect(() => {
    if (cape !== null && cape !== url) setCape(url);
  }, [url, cape, setCape]);

  const choose = (d: CapeDesign) => {
    setDesign(d);
    setCape(capeDataUrl(specFor(d)));
  };

  const download = () => {
    const a = document.createElement('a');
    a.download = 'cape.png';
    a.href = url;
    a.click();
  };

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/60">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center gap-2 px-3 py-2 text-[11px] font-bold text-zinc-300 hover:text-white"
      >
        <span className="w-3 h-4 rounded-sm border border-zinc-600" style={{ backgroundImage: cape ? `url(${previews[design]})` : undefined, backgroundSize: 'cover', imageRendering: 'pixelated' }} />
        {capeWear === 'elytra' ? 'Cape & elytra' : 'Cape'} {cape ? <span className="text-emerald-400 font-semibold">· on</span> : <span className="text-zinc-500 font-semibold">· off</span>}
        <ChevronDown size={14} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          <div className="flex p-0.5 rounded-lg bg-zinc-900 border border-zinc-800" role="radiogroup" aria-label="Wear it as">
            {(['cape', 'elytra'] as const).map((w) => (
              <button
                key={w}
                role="radio"
                aria-checked={capeWear === w}
                onClick={() => { setCapeWear(w); if (!cape) setCape(url); }}
                className={`flex-1 py-1 rounded-md text-[11px] font-bold transition-colors ${capeWear === w ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
                title={w === 'elytra' ? 'Wings that use the cape image' : 'A cape down the back'}
              >
                {w === 'cape' ? 'Cape' : 'Elytra'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Cape design">
            {CAPE_DESIGN_IDS.map((d) => (
              <button
                key={d}
                role="radio"
                aria-checked={cape !== null && design === d}
                aria-label={CAPE_DESIGNS[d]}
                title={CAPE_DESIGNS[d]}
                onClick={() => choose(d)}
                className={`p-1 rounded-md border transition-colors ${cape !== null && design === d ? 'border-blue-500 bg-blue-500/15' : 'border-zinc-700 bg-zinc-800 hover:border-zinc-500'}`}
              >
                <img src={previews[d]} alt="" className="w-full aspect-[10/16]" style={{ imageRendering: 'pixelated' }} />
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
            <button
              onClick={() => { setSource('match'); setSeed((s) => s + 1); setCape(capeDataUrl(matchingCape(pixels, seed + 1, design))); }}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md border ${source === 'match' ? 'border-blue-500/70 bg-blue-500/10 text-blue-200' : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:text-white'}`}
              title="Use the skin's colours"
            >
              <Palette size={13} /> Match skin
            </button>
            <button
              onClick={() => { setSource('random'); setSeed((s) => s + 1); setCape(capeDataUrl(randomCape(seed + 1, design))); }}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md border ${source === 'random' ? 'border-blue-500/70 bg-blue-500/10 text-blue-200' : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:text-white'}`}
              title="New random colours"
            >
              <Dices size={13} /> Surprise me
            </button>
            <button onClick={download} className="flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white">
              <Download size={13} /> Download cape
            </button>
            <button
              onClick={() => setCape(null)}
              disabled={cape === null}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-md border border-zinc-700 bg-zinc-800 text-zinc-300 hover:text-white disabled:opacity-40"
            >
              <X size={13} /> No cape
            </button>
          </div>
          <p className="text-[10px] text-zinc-500">A 64 × 32 cape image for launchers and mods that take custom capes. Elytra use the same image.</p>
        </div>
      )}
    </div>
  );
};

export default CapeDesigner;
