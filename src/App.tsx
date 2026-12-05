import { Suspense, lazy, useState } from 'react';
import { SkinProvider, useSkin } from './context/SkinContext';
import ToolBar from './components/ToolBar';
import { TOOLS, exportSkin } from './lib/tools';
import PixelEditor from './components/PixelEditor';
import ReferenceManager from './components/ReferenceManager';
import SkinSearch from './components/SkinSearch';
import PreviewControls from './components/PreviewControls';
import CapeDesigner from './components/CapeDesigner';
import ComparePanel from './components/ComparePanel';
import ArmourPanel from './components/ArmourPanel';
import TotemPanel from './components/TotemPanel';

// The 3D viewer (three.js) and the randomizer (all the skin generators) are the heavy parts,
// so they load separately and the editor appears first.
const SkinViewer3D = lazy(() => import('./components/SkinViewer3D'));
const SkinRandomizer = lazy(() => import('./components/SkinRandomizer'));
const SkinLibrary = lazy(() => import('./components/SkinLibrary'));

const Loading = ({ className }: { className: string }) => (
  <div className={`${className} rounded-xl border border-zinc-800 bg-zinc-900/60 animate-pulse`} aria-label="Loading" />
);

/** The 3D preview with its arms / favorite / share row. */
const Preview = ({ viewerClass = '' }: { viewerClass?: string }) => (
  <div className="space-y-2">
    <div className={viewerClass}>
      <Suspense fallback={<Loading className="aspect-[4/5]" />}>
        <SkinViewer3D />
      </Suspense>
    </div>
    <PreviewControls />
    <ArmourPanel />
    <CapeDesigner />
    <ComparePanel />
    <TotemPanel />
  </div>
);
const Randomizer = () => (
  <Suspense fallback={<Loading className="h-56" />}>
    <SkinRandomizer />
  </Suspense>
);
const Library = ({ className = '' }: { className?: string }) => (
  <Suspense fallback={null}>
    <div className={className}>
      <SkinLibrary />
    </div>
  </Suspense>
);
import { useIsDesktop } from './hooks/useMediaQuery';
import { Undo, Redo, Download, Box, Image as ImageIcon, X, Search, Dices } from 'lucide-react';

function DesktopLayout() {
  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-zinc-950 text-zinc-100 selection:bg-blue-500/30">
      {/* Left Sidebar - Tools */}
      <ToolBar className="w-80 h-full border-r border-zinc-800" />

      {/* Main Content - Editor */}
      <main className="relative flex-1 min-w-0 flex flex-col items-center p-8 pt-6 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900 to-zinc-950">
        <header className="flex flex-col items-center gap-2 mb-6">
          <h1 className="text-3xl font-black tracking-tighter bg-gradient-to-br from-white via-blue-400 to-indigo-600 bg-clip-text text-transparent italic uppercase">
            Skin Studio
          </h1>
          <p className="text-zinc-600 text-[10px] font-bold uppercase tracking-[0.3em] bg-zinc-900 px-3 py-1 rounded-full border border-zinc-800">
            Java Edition • Reference-Ready
          </p>
        </header>

        <PixelEditor />

        <footer className="mt-4 text-[10px] text-zinc-700 font-medium">
          Click and drag to draw • Ctrl + scroll to zoom
        </footer>
      </main>

      {/* Right Sidebar - Preview & References */}
      <aside className="w-80 shrink-0 min-h-0 overflow-y-auto custom-scrollbar border-l border-zinc-800 bg-zinc-900">
        <div className="p-5 space-y-4 border-b border-zinc-800 bg-zinc-950/30">
          <Preview />
          <Randomizer />
        </div>
        <Library className="p-5 pb-0 empty:hidden" />
        <div className="border-b border-zinc-800">
          <SkinSearch />
        </div>
        <ReferenceManager />
      </aside>
    </div>
  );
}

type Sheet = 'color' | 'preview' | 'refs' | 'search' | null;

function MobileLayout() {
  const { tool, setTool, brushColor, undo, redo, canvasRef, randomize } = useSkin();
  const [sheet, setSheet] = useState<Sheet>(null);

  const toggle = (s: Exclude<Sheet, null>) => setSheet((cur) => (cur === s ? null : s));

  const navBtn = (active: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 flex-1 min-w-0 h-14 rounded-lg transition-colors ${
      active ? 'bg-blue-600 text-white' : 'text-zinc-400 active:bg-zinc-800'
    }`;

  return (
    <div className="flex flex-col h-[100dvh] w-screen overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Top bar */}
      <header className="flex items-center gap-1.5 min-[400px]:gap-2 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] border-b border-zinc-800 bg-zinc-900">
        <h1 className="flex-1 min-w-0 text-lg min-[400px]:text-xl font-black tracking-tighter bg-gradient-to-br from-white via-blue-400 to-indigo-600 bg-clip-text text-transparent italic uppercase truncate">
          Skin Studio
        </h1>
        <button
          onClick={() => { randomize('all'); setSheet('preview'); }}
          aria-label="Random skin"
          className="w-9 h-9 min-[400px]:w-10 min-[400px]:h-10 shrink-0 flex items-center justify-center rounded-lg bg-zinc-800 active:bg-zinc-700 text-zinc-300"
        >
          <Dices size={18} />
        </button>
        <button onClick={() => toggle('search')} aria-label="Search skins" className={`w-9 h-9 min-[400px]:w-10 min-[400px]:h-10 shrink-0 flex items-center justify-center rounded-lg ${sheet === 'search' ? 'bg-blue-600 text-white' : 'bg-zinc-800 active:bg-zinc-700 text-zinc-300'}`}>
          <Search size={18} />
        </button>
        <button onClick={undo} aria-label="Undo" className="w-9 h-9 min-[400px]:w-10 min-[400px]:h-10 shrink-0 flex items-center justify-center rounded-lg bg-zinc-800 active:bg-zinc-700 text-zinc-300">
          <Undo size={18} />
        </button>
        <button onClick={redo} aria-label="Redo" className="w-9 h-9 min-[400px]:w-10 min-[400px]:h-10 shrink-0 flex items-center justify-center rounded-lg bg-zinc-800 active:bg-zinc-700 text-zinc-300">
          <Redo size={18} />
        </button>
        <button onClick={() => exportSkin(canvasRef.current)} aria-label="Export skin" className="w-9 h-9 min-[400px]:w-10 min-[400px]:h-10 shrink-0 flex items-center justify-center rounded-lg bg-indigo-600 active:bg-indigo-500 text-white">
          <Download size={18} />
        </button>
      </header>

      {/* Editor */}
      <main className="relative flex-1 min-h-0 flex flex-col p-2 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900 to-zinc-950">
        <PixelEditor />

        {/* Bottom sheet */}
        {sheet && (
          <div className="absolute inset-x-0 bottom-0 max-h-[75%] flex flex-col bg-zinc-900 border-t border-zinc-700 rounded-t-2xl shadow-2xl z-20">
            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                {{ color: 'Tools & Color', preview: '3D Preview & Randomizer', refs: 'References', search: 'Skin Search' }[sheet]}
              </span>
              <button onClick={() => setSheet(null)} aria-label="Close" className="w-9 h-9 flex items-center justify-center rounded-lg text-zinc-400 active:bg-zinc-800">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {sheet === 'color' && <ToolBar />}
              {sheet === 'preview' && (
                <div className="p-4 space-y-4 max-w-sm mx-auto">
                  <Preview viewerClass="max-w-[180px] mx-auto" />
                  <Randomizer />
                  <Library />
                </div>
              )}
              {sheet === 'refs' && <ReferenceManager onStartMove={() => setSheet(null)} />}
              {sheet === 'search' && <SkinSearch />}
            </div>
          </div>
        )}
      </main>

      {/* Bottom nav */}
      <nav className="flex gap-1 px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] border-t border-zinc-800 bg-zinc-900">
        {TOOLS.map((t) => (
          <button key={t.id} onClick={() => setTool(t.id)} aria-label={t.label} className={navBtn(tool === t.id)}>
            <t.icon size={20} />
            <span className="text-[9px] font-semibold">{t.label}</span>
          </button>
        ))}
        <button onClick={() => toggle('color')} aria-label="Color and tools" className={navBtn(sheet === 'color')}>
          <span className="w-5 h-5 rounded-full border-2 border-zinc-300" style={{ backgroundColor: brushColor }} />
          <span className="text-[9px] font-semibold">Color</span>
        </button>
        <button onClick={() => toggle('preview')} aria-label="3D preview" className={navBtn(sheet === 'preview')}>
          <Box size={20} />
          <span className="text-[9px] font-semibold">3D</span>
        </button>
        <button onClick={() => toggle('refs')} aria-label="References" className={navBtn(sheet === 'refs')}>
          <ImageIcon size={20} />
          <span className="text-[9px] font-semibold">Refs</span>
        </button>
      </nav>
    </div>
  );
}

function App() {
  const isDesktop = useIsDesktop();
  return <SkinProvider>{isDesktop ? <DesktopLayout /> : <MobileLayout />}</SkinProvider>;
}

export default App;
