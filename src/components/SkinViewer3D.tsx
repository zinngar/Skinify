import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  SkinViewer, IdleAnimation, WalkingAnimation, RunningAnimation, WaveAnimation, CrouchAnimation, FlyingAnimation, HitAnimation,
  type PlayerAnimation,
} from 'skinview3d';
import { CanvasTexture, MOUSE, NearestFilter, Raycaster, SRGBColorSpace, TOUCH, Vector2, type Mesh, type Object3D } from 'three';
import { useSkin } from '../context/SkinContext';
import { fillRegion, linePoints, mirrorPoint, OUTLINE_TOLERANCE, outlineRegion, paintPattern, paintPoints, stampPoints, textPoints, type Point } from '../lib/paintOps';
import { Maximize2, RotateCcw, Pause, Play, Brush, Film, Loader2, Camera } from 'lucide-react';
import { CheerAnimation, CustomPose, DEFAULT_POSE, DanceAnimation, SitAnimation, SwingAnimation, type PoseAngles } from '../lib/poses';
import { encodeGif } from '../lib/gif';
import { wearArmour } from '../lib/armour';
import { hasGameArmour, wearGameArmour } from '../lib/gameArmour';
import { useGameAssets } from '../lib/useGameAssets';
import { SCENES, SCENE_IDS, sceneCanvas, type SceneId } from '../lib/scenes';
import { downloadBlob } from '../lib/zip';

const POSES: { id: string; label: string; make: () => PlayerAnimation | null }[] = [
  { id: 'idle', label: 'Idle', make: () => new IdleAnimation() },
  { id: 'walk', label: 'Walk', make: () => new WalkingAnimation() },
  { id: 'run', label: 'Run', make: () => new RunningAnimation() },
  { id: 'wave', label: 'Wave', make: () => new WaveAnimation('left') },
  { id: 'crouch', label: 'Sneak', make: () => new CrouchAnimation() },
  { id: 'hit', label: 'Punch', make: () => new HitAnimation() },
  { id: 'fly', label: 'Fly', make: () => new FlyingAnimation() },
  { id: 'dance', label: 'Dance', make: () => new DanceAnimation() },
  { id: 'swing', label: 'Swing', make: () => new SwingAnimation() },
  { id: 'cheer', label: 'Cheer', make: () => new CheerAnimation() },
  { id: 'sit', label: 'Sit', make: () => new SitAnimation() },
  { id: 'still', label: 'Still', make: () => null },
  { id: 'custom', label: 'My pose', make: () => null }, // made in the component (it reads the sliders)
];

const POSE_SLIDERS: { key: keyof PoseAngles; label: string; min: number; max: number }[] = [
  { key: 'headTurn', label: 'Head turn', min: -80, max: 80 },
  { key: 'headTilt', label: 'Head tilt', min: -40, max: 40 },
  { key: 'rightArm', label: 'Right arm', min: -60, max: 180 },
  { key: 'leftArm', label: 'Left arm', min: -60, max: 180 },
  { key: 'armSpread', label: 'Arms out', min: 0, max: 90 },
  { key: 'rightLeg', label: 'Right leg', min: -60, max: 90 },
  { key: 'leftLeg', label: 'Left leg', min: -60, max: 90 },
  { key: 'turn', label: 'Body turn', min: -180, max: 180 },
];

const SkinViewer3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<SkinViewer | null>(null);
  const {
    skinData, armModel, resetCameraCount,
    canvasRef: skinCanvasRef, cape, capeWear, armour, tool, brushColor, brushColor2, mirror, saveHistory, setBrushColor, layer, paintMask, stamp, pattern, text,
  } = useSkin();
  const game = useGameAssets();
  const [pose, setPose] = useState('idle');
  const [spinning, setSpinning] = useState(true);
  const [painting, setPainting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [scene, setScene] = useState<SceneId>('none');
  const [nameTag, setNameTag] = useState('');
  const [angles, setAngles] = useState<PoseAngles>(DEFAULT_POSE);
  const anglesRef = useRef<PoseAngles>(DEFAULT_POSE);
  const [shooting, setShooting] = useState(false);
  const swatches = useMemo(() => Object.fromEntries(SCENE_IDS.map((id) => [id, sceneCanvas(id).toDataURL()])), []);
  const stroke = useRef<{ id: number; last: Point | null; touched: Set<number>; changed: boolean } | null>(null);
  const pointers = useRef(new Set<number>());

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

    // The mouse wheel scrolls the side panel; Ctrl/⌘ + wheel (or a trackpad pinch) zooms the model.
    // The capture listener on the container runs before the controls' own wheel handler on the canvas.
    const gate = (e: WheelEvent) => {
      if (viewerRef.current) viewerRef.current.controls.enableZoom = e.ctrlKey || e.metaKey;
    };
    const restore = () => {
      if (viewerRef.current) viewerRef.current.controls.enableZoom = true; // keep pinch-zoom on touch
    };
    container?.addEventListener('wheel', gate, { capture: true, passive: true });
    container?.addEventListener('wheel', restore, { passive: true });

    return () => {
      ro.disconnect();
      container?.removeEventListener('wheel', gate, { capture: true });
      container?.removeEventListener('wheel', restore);
      if (viewerRef.current) {
        viewerRef.current.dispose();
        viewerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || !skinData) return;
    const model = armModel === 'slim' ? 'slim' : 'default';
    // Armour is drawn on a copy of the skin for the preview only, and hidden while painting on the model
    if (!armour || !armour.pieces.length || painting) {
      viewer.loadSkin(skinData, { model });
      return;
    }
    let live = true;
    const img = new Image();
    img.onload = () => {
      if (!live) return;
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const skin = ctx.getImageData(0, 0, 64, 64).data;
      const px = armour.game && game && hasGameArmour(game.armour, armour.material) ? wearGameArmour(skin, armour, armModel, game.armour) : wearArmour(skin, armour, armModel);
      ctx.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>, 64, 64), 0, 0);
      viewer.loadSkin(c, { model });
    };
    img.src = skinData;
    return () => { live = false; };
  }, [skinData, armModel, armour, painting, game]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    if (cape) viewer.loadCape(cape, { backEquipment: capeWear });
    else viewer.resetCape();
  }, [cape, capeWear]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    if (scene === 'none') { viewer.background = null; return; }
    const tex = new CanvasTexture(sceneCanvas(scene));
    tex.magFilter = NearestFilter;
    tex.minFilter = NearestFilter;
    tex.colorSpace = SRGBColorSpace;
    viewer.background = tex;
    return () => tex.dispose();
  }, [scene]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const tag = nameTag.trim();
    viewer.nameTag = tag || null;
    // step back a little so the tag above the head stays in the picture
    const z = tag ? 0.74 : 0.9;
    if (viewer.zoom !== z) viewer.zoom = z;
  }, [nameTag]);

  useEffect(() => {
    anglesRef.current = angles;
  }, [angles]);

  /** Saves a sharp still picture of the preview as it is now: three times the size on screen (at most 1500 px wide). */
  const savePhoto = async () => {
    const viewer = viewerRef.current;
    if (!viewer || shooting) return;
    setShooting(true);
    await new Promise((r) => setTimeout(r, 30));
    const { width, height } = viewer;
    const k = Math.max(1, Math.min(3, 1500 / width));
    const wasPaused = viewer.renderPaused;
    viewer.renderPaused = true;
    let url = '';
    try {
      viewer.setSize(Math.round(width * k), Math.round(height * k));
      viewer.render();
      url = viewer.canvas.toDataURL('image/png');
    } finally {
      viewer.setSize(width, height);
      viewer.renderPaused = wasPaused;
      viewer.render();
    }
    const a = document.createElement('a');
    a.download = 'skin-photo.png';
    a.href = url;
    a.click();
    setShooting(false);
  };

  /** Saves one full turn of the model, in the current pose, as a looping GIF. */
  const saveGif = async () => {
    const viewer = viewerRef.current;
    if (!viewer || recording) return;
    setRecording(true);
    await new Promise((r) => setTimeout(r, 30)); // let the button show it's working
    const W = 240, H = 300, FRAMES = 48;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d', { willReadFrequently: true })!;
    const wrapper = viewer.playerWrapper;
    const startY = wrapper.rotation.y;
    const wasPaused = viewer.renderPaused;
    viewer.renderPaused = true;
    const frames: Uint8ClampedArray[] = [];
    try {
      const src = viewer.canvas;
      // Fit the model's canvas into the GIF, keeping its shape
      const k = Math.min(W / src.width, H / src.height);
      const dw = src.width * k, dh = src.height * k;
      for (let i = 0; i < FRAMES; i++) {
        wrapper.rotation.y = startY + (i / FRAMES) * Math.PI * 2;
        viewer.animation?.update(viewer.playerObject, 1 / 20);
        viewer.render();
        ctx.fillStyle = '#18181b';
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
        frames.push(ctx.getImageData(0, 0, W, H).data);
      }
    } finally {
      wrapper.rotation.y = startY;
      viewer.renderPaused = wasPaused;
    }
    downloadBlob(encodeGif(frames, W, H, 5), 'skin-turntable.gif');
    setRecording(false);
  };

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    viewer.animation = pose === 'custom' ? new CustomPose(anglesRef) : POSES.find((p) => p.id === pose)?.make() ?? null;
  }, [pose]);

  // Paint mode: the left button / one finger paints; right-drag or two fingers turn the model.
  // The model holds still while painting.
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const c = viewer.controls;
    c.mouseButtons.LEFT = painting ? (-1 as MOUSE) : MOUSE.ROTATE;
    c.mouseButtons.RIGHT = painting ? MOUSE.ROTATE : MOUSE.PAN;
    c.touches.ONE = painting ? (-1 as TOUCH) : TOUCH.ROTATE;
    c.touches.TWO = painting ? TOUCH.DOLLY_ROTATE : TOUCH.DOLLY_PAN;
    // a custom pose holds still and faces front, so the turn slider decides the angle
    viewer.autoRotate = spinning && !painting && pose !== 'custom';
    if (pose === 'custom') viewer.playerWrapper.rotation.y = 0;
    if (viewer.animation) viewer.animation.paused = painting;
  }, [painting, spinning, pose]);

  // Painting the inner layer only: hide the outer layer so the body underneath shows (and can be hit)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const skin = viewer.playerObject.skin;
    for (const p of [skin.head, skin.body, skin.rightArm, skin.leftArm, skin.rightLeg, skin.leftLeg]) p.outerLayer.visible = layer !== 'inner';
  }, [layer]);

  /** The skin pixel under the pointer: the outer layer where it is painted, else the base layer. */
  const pixelAt = (clientX: number, clientY: number): Point | null => {
    const viewer = viewerRef.current, canvas = canvasRef.current, ctx = skinCanvasRef.current?.getContext('2d', { willReadFrequently: true });
    if (!viewer || !canvas || !ctx) return null;
    const rect = canvas.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), viewer.camera);
    const skin = viewer.playerObject.skin;
    const parts = [skin.head, skin.body, skin.rightArm, skin.leftArm, skin.rightLeg, skin.leftLeg];
    const shown = (o: Object3D | null): boolean => !o || o === skin || (o.visible && shown(o.parent));
    const within = (o: Object3D | null, target: Object3D): boolean => !!o && (o === target || within(o.parent, target));
    const alpha = ctx.getImageData(0, 0, 64, 64).data;
    for (const hit of ray.intersectObject(skin, true)) {
      if (!hit.uv || !hit.face || !shown(hit.object)) continue;
      // keep the pixel inside the face that was hit (hits right on an edge can round outside it)
      const uv = (hit.object as Mesh).geometry.getAttribute('uv');
      const us = [hit.face.a, hit.face.b, hit.face.c].map((i) => uv.getX(i) * 64);
      const vs = [hit.face.a, hit.face.b, hit.face.c].map((i) => (1 - uv.getY(i)) * 64);
      const clamp = (n: number, lo: number, hi: number) => Math.max(Math.round(lo), Math.min(Math.round(hi) - 1, n));
      const x = clamp(Math.floor(hit.uv.x * 64), Math.min(...us), Math.max(...us));
      const y = clamp(Math.floor((1 - hit.uv.y) * 64), Math.min(...vs), Math.max(...vs));
      const outer = parts.some((p) => within(hit.object, p.outerLayer));
      if (layer === 'outer') {
        if (!outer) continue; // painting the outer layer only: see-through pixels can be painted too
      } else if (outer && !alpha[(y * 64 + x) * 4 + 3]) continue; // see-through outer pixel: paint what is behind it
      return { x, y };
    }
    return null;
  };

  const paintAtPointer = (e: React.PointerEvent) => {
    const s = stroke.current, viewer = viewerRef.current, skinCanvas = skinCanvasRef.current;
    const ctx = skinCanvas?.getContext('2d', { willReadFrequently: true });
    if (!s || !viewer || !skinCanvas || !ctx) return;
    const p = pixelAt(e.clientX, e.clientY);
    if (!p) { s.last = null; return; }
    if (tool === 'picker') {
      const d = ctx.getImageData(p.x, p.y, 1, 1).data;
      if (d[3]) setBrushColor('#' + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join(''));
      return;
    }
    if (tool === 'select') return; // selections are made on the flat texture
    if (tool === 'text') {
      if (s.changed || !text.trim()) return; // one line of text per tap
      paintPoints(ctx, textPoints(p, text), { mode: 'brush', color: brushColor, mirror: false, model: armModel, mask: paintMask });
      s.changed = true;
      viewer.loadSkin(skinCanvas, { model: armModel === 'slim' ? 'slim' : 'default' });
      return;
    }
    if (tool === 'outline') {
      if (s.changed) return; // one outline per tap
      const img = ctx.getImageData(0, 0, 64, 64);
      const region = fillRegion(img.data, p, paintMask, OUTLINE_TOLERANCE);
      const m = mirror ? mirrorPoint(p.x, p.y, armModel) : null;
      const other = m ? fillRegion(img.data, m, paintMask, OUTLINE_TOLERANCE) : [];
      outlineRegion(img.data, region);
      if (other.some((i) => !region.includes(i))) outlineRegion(img.data, other);
      ctx.putImageData(img, 0, 0);
      s.changed = true;
      viewer.loadSkin(skinCanvas, { model: armModel === 'slim' ? 'slim' : 'default' });
      return;
    }
    if (tool === 'stamp' || tool === 'pattern') {
      if (s.changed) return; // one stamp or fill per tap
      if (tool === 'stamp') paintPoints(ctx, stampPoints(p, stamp), { mode: 'brush', color: brushColor, mirror, model: armModel, mask: paintMask });
      else {
        const img = ctx.getImageData(0, 0, 64, 64);
        const region = fillRegion(img.data, p, paintMask);
        const m = mirror ? mirrorPoint(p.x, p.y, armModel) : null;
        if (m) region.push(...fillRegion(img.data, m, paintMask));
        paintPattern(img.data, region, pattern, brushColor, brushColor2);
        ctx.putImageData(img, 0, 0);
      }
      s.changed = true;
      viewer.loadSkin(skinCanvas, { model: armModel === 'slim' ? 'slim' : 'default' });
      return;
    }
    // join nearby hits so quick strokes have no gaps (far apart means another face: just a dot)
    const near = s.last && Math.abs(s.last.x - p.x) <= 3 && Math.abs(s.last.y - p.y) <= 3;
    const points = near ? linePoints(s.last!, p) : [p];
    const mode = tool === 'eraser' ? 'eraser' : tool === 'darken' || tool === 'lighten' || tool === 'noise' ? tool : 'brush';
    paintPoints(ctx, points, { mode, color: brushColor, mirror, model: armModel, touched: s.touched, mask: paintMask });
    s.last = p;
    s.changed = true;
    viewer.loadSkin(skinCanvas, { model: armModel === 'slim' ? 'slim' : 'default' });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    pointers.current.add(e.pointerId);
    if (!painting) return;
    if (pointers.current.size > 1) { endStroke(); return; } // second finger: turn the model instead
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    stroke.current = { id: e.pointerId, last: null, touched: new Set(), changed: false };
    paintAtPointer(e);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (stroke.current?.id === e.pointerId) paintAtPointer(e);
  };
  const endStroke = () => {
    if (stroke.current?.changed) saveHistory();
    stroke.current = null;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (stroke.current?.id === e.pointerId) endStroke();
  };

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.resetCameraPose();
    }
  }, [resetCameraCount]);

  return (
    <div ref={containerRef} className="relative border border-zinc-700 bg-zinc-900 rounded-xl overflow-hidden shadow-xl group">
      <canvas
        ref={canvasRef}
        title={painting ? undefined : 'Drag to turn • Ctrl + scroll to zoom'}
        className={`block touch-none ${painting ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={(e) => painting && e.preventDefault()}
      />
      {painting && (
        <div className="absolute bottom-2 left-2 right-2 px-2 py-1 text-center rounded-md bg-blue-600/90 text-[10px] font-semibold text-white pointer-events-none">
          Painting on the model. <span className="lg:hidden">Two fingers turn it.</span><span className="hidden lg:inline">Right-drag turns it.</span>
        </div>
      )}

      <div className="absolute top-2 right-2 flex gap-1">
        <button
          onClick={() => setPainting((p) => !p)}
          aria-pressed={painting}
          className={`p-2.5 lg:p-1.5 rounded transition-colors ${painting ? 'bg-blue-600 text-white' : 'bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white'}`}
          title={painting ? 'Stop painting on the model' : 'Paint on the model'}
          aria-label={painting ? 'Stop painting on the model' : 'Paint on the model'}
        >
          <Brush size={14} />
        </button>
      </div>
      <div className="absolute top-2 right-[3.25rem] lg:right-10 flex gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
        <button
          onClick={savePhoto}
          disabled={shooting}
          className="p-2.5 lg:p-1.5 bg-zinc-800/80 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white transition-colors"
          title="Save a picture"
          aria-label="Save a picture"
        >
          {shooting ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
        </button>
        <button
          onClick={saveGif}
          disabled={recording}
          className="p-2.5 lg:p-1.5 bg-zinc-800/80 hover:bg-zinc-700 rounded text-zinc-400 hover:text-white transition-colors"
          title="Save a spinning GIF"
          aria-label="Save a spinning GIF"
        >
          {recording ? <Loader2 size={14} className="animate-spin" /> : <Film size={14} />}
        </button>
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

      {!painting && (
        <div className="absolute top-2 left-2 hidden lg:flex items-center gap-1.5 px-2 py-1 bg-zinc-950/50 rounded-md backdrop-blur-sm pointer-events-none">
          <Maximize2 size={12} className="text-zinc-500" />
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">3D Preview</span>
        </div>
      )}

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
      {pose === 'custom' && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 px-2.5 pb-2">
          {POSE_SLIDERS.map((sl) => (
            <label key={sl.key} className="flex flex-col text-[10px] text-zinc-400">
              <span className="flex justify-between"><span>{sl.label}</span><span className="tabular-nums text-zinc-500">{angles[sl.key]}°</span></span>
              <input
                type="range"
                min={sl.min}
                max={sl.max}
                value={angles[sl.key]}
                onChange={(e) => setAngles((a) => ({ ...a, [sl.key]: +e.target.value }))}
                className="w-full accent-blue-500"
              />
            </label>
          ))}
          <button onClick={() => setAngles(DEFAULT_POSE)} className="col-span-2 mt-1 py-1 rounded-md bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-300 hover:text-white">Reset pose</button>
        </div>
      )}
      <div className="flex items-center gap-1.5 px-1.5 pb-1.5">
        <div className="flex gap-1 overflow-x-auto" role="radiogroup" aria-label="Background">
          {SCENE_IDS.map((id) => (
            <button
              key={id}
              role="radio"
              aria-checked={scene === id}
              aria-label={SCENES[id]}
              title={SCENES[id]}
              onClick={() => setScene(id)}
              className={`shrink-0 w-6 h-6 rounded border-2 bg-cover ${scene === id ? 'border-blue-500' : 'border-zinc-700 hover:border-zinc-500'}`}
              style={{ backgroundImage: `url(${swatches[id]})`, imageRendering: 'pixelated' }}
            />
          ))}
        </div>
      </div>
      <div className="px-1.5 pb-1.5">
        <input
          value={nameTag}
          onChange={(e) => setNameTag(e.target.value.slice(0, 16))}
          placeholder="Name tag (optional)"
          aria-label="Name tag"
          className="w-full px-2 py-1 rounded-md bg-zinc-800 border border-zinc-700 text-base lg:text-[11px] text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-blue-500"
        />
      </div>
    </div>
  );
};

export default SkinViewer3D;
