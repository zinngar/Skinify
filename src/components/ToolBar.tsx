import HistoryStrip from './HistoryStrip';
import React, { useState } from 'react';
import { useSkin } from '../context/SkinContext';
import { MORE_TOOLS, TOOLS, exportSkin } from '../lib/tools';
import { loadImage, normalizeSkin } from '../lib/skin';
import { Undo, Redo, Download, Upload, Trash2, Camera, FlipHorizontal2, Shield, ArrowRight, ArrowLeftRight, ShieldCheck, Package, Columns2 } from 'lucide-react';
import StencilOptions from './StencilOptions';
import SkinCheck from './SkinCheck';
import { makeSkinPack } from '../lib/bedrock';
import { canvasPng, downloadBlob } from '../lib/zip';
import RecolorPanel from './RecolorPanel';
import PalettePanel from './PalettePanel';
import { BODY_PARTS, copySide, type LayerTarget } from '../lib/paintOps';
import { ColorPicker, ColorService, useColor } from 'react-color-palette';
import 'react-color-palette/css';

const ToolBar: React.FC<{ className?: string }> = ({ className = '' }) => {
  const {
    tool, setTool, undo, redo, brushColor, setBrushColor,
    loadSkin, canvasRef, clearCanvas, resetCamera, mirror, setMirror, brushSize, setBrushSize,
    layer, setLayer, protectedParts, toggleProtected, brushColor2, setBrushColor2, checkOpen, setCheckOpen, armModel, saveHistory
  } = useSkin();

  /** Copy one half of the skin onto the other, mirrored (undoable). */
  const copyHalf = (from: 'left' | 'right') => {
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const img = ctx.getImageData(0, 0, 64, 64);
    ctx.putImageData(new ImageData(copySide(img.data, from, armModel), 64, 64), 0, 0);
    saveHistory();
  };
  const [color, setColor] = useColor(brushColor);
  // follow brush colour changes made elsewhere (picker tool, palettes, gradient swap)
  const [synced, setSynced] = useState(brushColor);
  if (brushColor !== synced) {
    setSynced(brushColor);
    if (color.hex.slice(0, 7).toLowerCase() !== brushColor.toLowerCase()) setColor(ColorService.convert('hex', brushColor));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleColorChange = (newColor: any) => {
    setColor(newColor);
    setBrushColor(newColor.hex);
  };

  const handleDownload = () => exportSkin(canvasRef.current);
  const handleBedrock = async () => {
    if (!canvasRef.current) return;
    const png = await canvasPng(canvasRef.current);
    downloadBlob(makeSkinPack([{ name: 'My skin', png, slim: armModel === 'slim' }], 'Skin Studio skin'), 'skin-studio-skin.mcpack');
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    loadImage(url, false)
      .then(img => { loadSkin(normalizeSkin(img)); setCheckOpen(true); })
      .catch(() => alert('Could not read that image.'))
      .finally(() => URL.revokeObjectURL(url));
  };

  const tools = [...TOOLS, ...MORE_TOOLS];


  return (
    <div className={`flex flex-col gap-6 p-4 bg-zinc-900 overflow-y-auto ${className}`}>
      <div className="space-y-4">
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">Tools</h3>
        <div className="grid grid-cols-2 gap-2">
          {tools.map((t) => (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-lg transition-all ${
                tool === t.id
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40 translate-y-[-1px]'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              <t.icon size={16} />
              <span className="text-xs font-semibold">{t.label}</span>
            </button>
          ))}
        </div>
        {tool === 'gradient' && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-zinc-800/60 text-[11px] text-zinc-400">
            <span className="w-6 h-6 rounded border border-zinc-600" style={{ backgroundColor: brushColor }} title="Start: the brush colour" />
            <ArrowRight size={13} />
            <span className="w-6 h-6 rounded border border-zinc-600" style={{ backgroundColor: brushColor2 }} title="End colour" />
            <button onClick={() => setBrushColor2(brushColor)} className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200">Set end</button>
            <button
              onClick={() => { const a = brushColor; setBrushColor(brushColor2); setBrushColor2(a); }}
              className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200"
              aria-label="Swap gradient colours"
            >
              <ArrowLeftRight size={13} />
            </button>
          </div>
        )}
        {tool === 'gradient' && <p className="-mt-2 text-[10px] text-zinc-500 px-1">Drag across an area of one colour. "Set end" uses the current brush colour as the end.</p>}
        <StencilOptions />
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMirror(!mirror)}
            aria-pressed={mirror}
            title="Paint the matching pixel on the other side of the body too"
            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
              mirror ? 'bg-fuchsia-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
            }`}
          >
            <FlipHorizontal2 size={15} />
            Mirror {mirror ? 'on' : 'off'}
          </button>
          <div className="flex p-0.5 rounded-lg bg-zinc-800" role="radiogroup" aria-label="Brush size">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={brushSize === n}
                aria-label={`Brush size ${n}`}
                onClick={() => setBrushSize(n)}
                className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors ${brushSize === n ? 'bg-zinc-600' : 'hover:bg-zinc-700'}`}
              >
                <span className="bg-zinc-200 rounded-[1px]" style={{ width: 2 + n * 3, height: 2 + n * 3 }} />
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-zinc-500 px-1" title="Copy one half of the whole skin onto the other, mirrored (as seen from the front)">Copy side</span>
          <button onClick={() => copyHalf('left')} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold" title="Copy the left half (as you look at the front) onto the right">
            <Columns2 size={13} /> Left → right
          </button>
          <button onClick={() => copyHalf('right')} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold" title="Copy the right half (as you look at the front) onto the left">
            Right → left <Columns2 size={13} />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">Paint on</h3>
        <div className="flex p-0.5 rounded-lg bg-zinc-800" role="radiogroup" aria-label="Paint on layer">
          {([['both', 'Both layers'], ['inner', 'Inner'], ['outer', 'Outer']] as [LayerTarget, string][]).map(([id, text]) => (
            <button
              key={id}
              role="radio"
              aria-checked={layer === id}
              onClick={() => setLayer(id)}
              title={id === 'inner' ? 'Only the body itself (the outer layer is hidden in 3D)' : id === 'outer' ? 'Only the outer layer (hat, jacket, sleeves, pants)' : undefined}
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors ${layer === id ? 'bg-zinc-600 text-white' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              {text}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Protect body parts">
          <Shield size={13} className="text-zinc-500 shrink-0 mx-1" />
          {BODY_PARTS.map((part) => {
            const on = protectedParts.includes(part);
            return (
              <button
                key={part}
                onClick={() => toggleProtected(part)}
                aria-pressed={on}
                title={on ? `The ${part} can't be painted` : `Protect the ${part} from the brush`}
                className={`flex-1 py-1.5 rounded-md text-[11px] font-semibold capitalize border transition-colors ${
                  on ? 'bg-amber-500 border-amber-400 text-zinc-950' : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {part}
              </button>
            );
          })}
        </div>
        {(layer !== 'both' || protectedParts.length > 0) && (
          <p className="text-[10px] text-zinc-500 px-1">Darkened pixels can't be painted.</p>
        )}
      </div>

      <PalettePanel />

      <div className="space-y-4">
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">History & View</h3>
        <HistoryStrip />
        <div className="grid grid-cols-2 gap-2">
          <button onClick={undo} className="flex items-center justify-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-colors">
            <Undo size={16} />
            <span className="text-xs">Undo</span>
          </button>
          <button onClick={redo} className="flex items-center justify-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-colors">
            <Redo size={16} />
            <span className="text-xs">Redo</span>
          </button>
          <button onClick={clearCanvas} className="flex items-center justify-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-red-900/30 hover:text-red-400 rounded-lg text-zinc-400 transition-colors">
            <Trash2 size={16} />
            <span className="text-xs">Clear</span>
          </button>
          <button onClick={resetCamera} className="flex items-center justify-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-400 hover:text-white transition-colors">
            <Camera size={16} />
            <span className="text-xs">Camera</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">Color Picker</h3>
        <div className="rounded-xl overflow-hidden border border-zinc-800">
            <ColorPicker color={color} onChange={handleColorChange} hideInput={['rgb', 'hsv']} />
        </div>
      </div>

      <RecolorPanel />

      <div className="space-y-4 mt-auto">
        <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-1">Actions</h3>
        <div className="flex flex-col gap-2">
          <label className="flex items-center justify-center gap-2 px-3 py-2.5 bg-zinc-800 hover:bg-zinc-700 rounded-lg cursor-pointer text-zinc-300 transition-colors">
            <Upload size={16} />
            <span className="text-xs font-bold">Import Skin</span>
            <input type="file" className="hidden" accept="image/png" onChange={handleUpload} />
          </label>
          {checkOpen ? <SkinCheck /> : (
            <button onClick={() => setCheckOpen(true)} className="flex items-center justify-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 transition-colors">
              <ShieldCheck size={15} />
              <span className="text-xs font-bold">Check for problems</span>
            </button>
          )}
          <button onClick={handleDownload} className="flex items-center justify-center gap-2 px-3 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white font-bold transition-all shadow-lg shadow-indigo-900/20">
            <Download size={16} />
            <span className="text-xs">Export Skin (PNG)</span>
          </button>
          <button
            onClick={handleBedrock}
            title="A skin pack for Minecraft Bedrock on Windows, phones and tablets: open the file and Minecraft imports it"
            className="flex items-center justify-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-300 transition-colors"
          >
            <Package size={15} />
            <span className="text-xs font-bold">Export for Bedrock (.mcpack)</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ToolBar;
