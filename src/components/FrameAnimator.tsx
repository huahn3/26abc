import React, { useRef, useEffect, useState } from 'react';

export interface SpriteSheetDef {
  src: string;
  frameWidth: number;
  frameHeight: number;
  cols: number;
  totalFrames: number;
  fps: number;
}

interface FrameAnimatorProps {
  sheet: SpriteSheetDef;
  loop?: boolean;
  onComplete?: () => void;
  onError?: () => void;
  onFrame?: (frame: number) => void;
  className?: string;
}

export const elsaAnimations: Record<string, SpriteSheetDef> = {
  idle: {
    src: '/videos/elsa_idle.png',
    frameWidth: 200,
    frameHeight: 268,
    cols: 11,
    totalFrames: 121,
    fps: 15,
  },
  success: {
    src: '/videos/elsa_success.png',
    frameWidth: 200,
    frameHeight: 369,
    cols: 8,
    totalFrames: 48,
    fps: 15,
  },
  wrong: {
    src: '/videos/elsa_wrong.png',
    frameWidth: 200,
    frameHeight: 346,
    cols: 8,
    totalFrames: 48,
    fps: 15,
  },
};

export default function FrameAnimator({ sheet, loop = true, onComplete, onError, onFrame, className }: FrameAnimatorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const frameRef = useRef(0);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef(0);
  const completedRef = useRef(false);

  useEffect(() => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setLoaded(true);
    };
    img.onerror = () => {
      onError?.();
    };
    img.src = sheet.src;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [sheet.src]);

  useEffect(() => {
    if (!loaded) return;
    frameRef.current = 0;
    completedRef.current = false;
    lastTimeRef.current = 0;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frameW = sheet.frameWidth;
    const frameH = sheet.frameHeight;
    const cols = sheet.cols;
    const total = sheet.totalFrames;
    const frameDuration = 1000 / sheet.fps;
    const img = imgRef.current!;

    let rowPadding = 1;
    let colPadding = 1;
    let margin = 1;

    const tick = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const delta = timestamp - lastTimeRef.current;

      if (delta >= frameDuration) {
        lastTimeRef.current = timestamp - (delta % frameDuration);

        const parent = canvas.parentElement;
        if (parent) {
          const dpr = window.devicePixelRatio || 1;
          const rect = parent.getBoundingClientRect();
          const cw = rect.width;
          const ch = rect.height;
          if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
            canvas.width = cw * dpr;
            canvas.height = ch * dpr;
            canvas.style.width = `${cw}px`;
            canvas.style.height = `${ch}px`;
          }

          ctx.clearRect(0, 0, canvas.width, canvas.height);

          let sx: number, sy: number, sw: number, sh: number;
          const srcAspect = frameW / frameH;
          const dstAspect = cw / ch;

          if (srcAspect > dstAspect) {
            sh = frameH;
            sw = frameH * dstAspect;
            sx = (frameW - sw) / 2;
            sy = 0;
          } else {
            sw = frameW;
            sh = frameW / dstAspect;
            sx = 0;
            sy = (frameH - sh) / 2;
          }

          const col = frameRef.current % cols;
          const row = Math.floor(frameRef.current / cols);
          const srcX = margin + col * (frameW + colPadding) + sx;
          const srcY = margin + row * (frameH + rowPadding) + sy;

          ctx.drawImage(img, srcX, srcY, sw, sh, 0, 0, canvas.width, canvas.height);

          onFrame?.(frameRef.current);

          if (!loop && !completedRef.current) {
            if (frameRef.current >= total - 1) {
              completedRef.current = true;
              onComplete?.();
            } else {
              frameRef.current++;
            }
          } else if (loop) {
            frameRef.current = (frameRef.current + 1) % total;
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [loaded, sheet, loop, onComplete]);

  return (
    <div ref={containerRef} className={className}>
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
}
