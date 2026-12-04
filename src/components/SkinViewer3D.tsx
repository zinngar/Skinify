import React, { useEffect, useRef, useState } from 'react';
import {
  SkinViewer, IdleAnimation, WalkingAnimation, RunningAnimation, WaveAnimation, CrouchAnimation, FlyingAnimation, HitAnimation,
  type PlayerAnimation,
} from 'skinview3d';
import { useSkin } from '../context/SkinContext';
import { Maximize2, RotateCcw, Pause, Play } from 'lucide-react';

const POSES: { id: string; label: string; make: () => PlayerAnimation | null }[] = [
  { id: 'idle', label: 'Idle', make: () => new IdleAnimation() },
  { id: 'walk', label: 'Walk', make: () => new WalkingAnimation() },
  { id: 'run', label: 'Run', make: () => new RunningAnimation() },
  { id: 'wave', label: 'Wave', make: () => new WaveAnimation('left') },
  { id: 'crouch', label: 'Sneak', make: () => new CrouchAnimation() },
  { id: 'hit', label: 'Punch', make: () => new HitAnimation() },
  { id: 'fly', label: 'Fly', make: () => new FlyingAnimation() },
  { id: 'still', label: 'Still', make: () => null },
];

const SkinViewer3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<SkinViewer | null>(null);
  const { skinData, armModel, resetCameraCount } = useSkin();
  const [pose, setPose] = useState('idle');
  const [spinning, setSpinning] = useState(true);

  useEffect(() => {
    if (canvasRef.current && !viewerRef.current) {
      viewerRef.current = new SkinViewer({
        canvas: canvasRef.current,
        width: 280,
        height: 360,
      });

      viewerRef.current.autoRotate = true;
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
      viewerRef.current.loadSkin(skinData, { model: armModel === 'slim' ? 'slim' : 'default' });
    }
  }, [skinData, armModel]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    viewer.animation = POSES.find((p) => p.id === pose)?.make() ?? null;
  }, [pose]);

  useEffect(() => {
    if (viewerRef.current) viewerRef.current.autoRotate = spinning;
  }, [spinning]);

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
          onClick={() => setSpinning((s) => !s)}
          className="p-2.5 lg:p-1.5 bg-zinc-800/80 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white transition-colors"
          title={spinning ? 'Stop spinning' : 'Spin'}
          aria-label={spinning ? 'Stop spinning' : 'Spin'}
        >
          {spinning ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <button
          onClick={() => viewerRef.current?.resetCameraPose()}
          className="p-2.5 lg:p-1.5 bg-zinc-800/80 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white transition-colors"
          title="Reset Camera"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      <div className="absolute top-2 left-2 hidden lg:flex items-center gap-1.5 px-2 py-1 bg-zinc-950/50 rounded-md backdrop-blur-sm pointer-events-none">
        <Maximize2 size={12} className="text-zinc-500" />
        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">3D Preview</span>
      </div>

      <div className="flex lg:flex-wrap lg:justify-center gap-1 p-1.5 overflow-x-auto border-t border-zinc-800" role="radiogroup" aria-label="Pose">
        {POSES.map((p) => (
          <button
            key={p.id}
            role="radio"
            aria-checked={pose === p.id}
            onClick={() => setPose(p.id)}
            className={`shrink-0 px-2 py-1 rounded-md text-[10px] font-bold transition-colors ${
              pose === p.id ? 'bg-zinc-200 text-zinc-900' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SkinViewer3D;
