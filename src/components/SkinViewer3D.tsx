import React, { useEffect, useRef } from 'react';
import { SkinViewer, IdleAnimation } from 'skinview3d';
import { useSkin } from '../context/SkinContext';
import { Maximize2, RotateCcw } from 'lucide-react';

const SkinViewer3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<SkinViewer | null>(null);
  const { skinData, resetCameraCount } = useSkin();

  useEffect(() => {
    if (canvasRef.current && !viewerRef.current) {
      viewerRef.current = new SkinViewer({
        canvas: canvasRef.current,
        width: 280,
        height: 360,
      });

      viewerRef.current.autoRotate = true;
      viewerRef.current.animation = new IdleAnimation();
    }

    // Size the viewer to its container (sidebar on desktop, bottom sheet on mobile)
    const container = containerRef.current;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (viewerRef.current && w > 0) {
        viewerRef.current.setSize(w, Math.round(w * 1.25));
      }
    });
    if (container) ro.observe(container);

    return () => {
      ro.disconnect();
      if (viewerRef.current) {
        viewerRef.current.dispose();
        viewerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (viewerRef.current && skinData) {
      viewerRef.current.loadSkin(skinData);
    }
  }, [skinData]);

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.resetCameraPose();
    }
  }, [resetCameraCount]);

  return (
    <div ref={containerRef} className="relative border border-zinc-700 bg-zinc-900 rounded-xl overflow-hidden shadow-xl group">
      <canvas ref={canvasRef} className="block touch-none cursor-grab active:cursor-grabbing" />

      <div className="absolute top-2 right-2 flex gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => viewerRef.current?.resetCameraPose()}
          className="p-2.5 lg:p-1.5 bg-zinc-800/80 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white transition-colors"
          title="Reset Camera"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2 py-1 bg-zinc-950/50 rounded-md backdrop-blur-sm">
        <Maximize2 size={12} className="text-zinc-500" />
        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">3D Preview</span>
      </div>
    </div>
  );
};

export default SkinViewer3D;
