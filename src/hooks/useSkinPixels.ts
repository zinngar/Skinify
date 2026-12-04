import { useEffect, useState } from 'react';

/** The RGBA pixels of a skin data URL (decoded after each change), or null until ready. */
export function useSkinPixels(skinData: string): Uint8ClampedArray | null {
  const [px, setPx] = useState<Uint8ClampedArray | null>(null);
  useEffect(() => {
    if (!skinData) return;
    let live = true;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const ctx = c.getContext('2d');
      if (!ctx || !live) return;
      ctx.drawImage(img, 0, 0);
      setPx(ctx.getImageData(0, 0, 64, 64).data);
    };
    img.src = skinData;
    return () => { live = false; };
  }, [skinData]);
  return px;
}
