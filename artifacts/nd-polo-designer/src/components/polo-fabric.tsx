import { useEffect, useRef, useState } from 'react';
import type { CountryPattern } from '@/lib/country-patterns';

/** Remove the baked-in India band, using the adjacent fabric shade per column. */
export function clearHem(pixels: Uint8ClampedArray, width: number, height: number) {
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = Math.floor(height * .78); y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
      if (pixels[i + 3] > 200 && Math.max(...rgb) - Math.min(...rgb) > 45) {
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
  }
  if (left >= right) throw new Error('Hem pattern could not be located');
  const y1 = Math.max(0, top - 10), y2 = Math.min(height - 1, bottom + 10);
  for (let x = Math.max(0, left - 6); x <= Math.min(width - 1, right + 6); x++) {
    for (let y = y1 + 1; y < y2; y++) {
      const t = (y - y1) / (y2 - y1);
      for (let c = 0; c < 3; c++) {
        pixels[(y * width + x) * 4 + c] = Math.round(
          pixels[(y1 * width + x) * 4 + c] * (1 - t) + pixels[(y2 * width + x) * 4 + c] * t,
        );
      }
    }
  }
  return { left, right, top, bottom };
}

function drawHem(context: CanvasRenderingContext2D, bounds: ReturnType<typeof clearHem>, colors: string[]) {
  const { left, right, top, bottom } = bounds;
  const middle = (top + bottom) / 2, height = bottom - top, unit = (right - left) / 9;
  context.lineWidth = Math.max(2, height * .1);
  context.lineJoin = 'miter';
  for (let i = 0; i < 9; i++) {
    const x = left + unit * (i + .5);
    context.strokeStyle = colors[i % colors.length];
    context.beginPath();
    if (i % 2 === 0) {
      context.moveTo(x, top + 2); context.lineTo(x + unit * .36, middle);
      context.lineTo(x, bottom - 2); context.lineTo(x - unit * .36, middle);
      context.closePath();
    } else {
      for (const shift of [-.18, .18]) {
        context.moveTo(x + unit * (shift - .18), top + 3);
        context.lineTo(x + unit * (shift + .12), middle);
        context.lineTo(x + unit * (shift - .18), bottom - 3);
      }
    }
    context.stroke();
  }
}

/** Tint neutral fabric pixels only, preserving transparent edges and colorful hem embroidery. */
export function tintFabric(pixels: Uint8ClampedArray, hex: string) {
  if (hex === '#f8f7f1') return;
  const color = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    // Keep the saturated orange/green/blue cultural details in their original colors.
    if (Math.max(r, g, b) - Math.min(r, g, b) > 35) continue;
    const shade = (r * .2126 + g * .7152 + b * .0722) / 245;
    color.forEach((channel, c) => {
      pixels[i + c] = Math.round(Math.min(255, channel * shade));
    });
  }
}

export function PoloFabric({ src, color, label, pattern }: { src: string; color: string; label: string; pattern?: CountryPattern }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    setError(false);
    image.onload = () => {
      if (cancelled || !canvas.current) return;
      const context = canvas.current.getContext('2d');
      if (!context) { setError(true); return; }
      try {
        canvas.current.width = image.naturalWidth;
        canvas.current.height = image.naturalHeight;
        context.drawImage(image, 0, 0);
        const frame = context.getImageData(0, 0, image.naturalWidth, image.naturalHeight);
        const bounds = pattern?.name === 'India' ? null : clearHem(frame.data, image.naturalWidth, image.naturalHeight);
        tintFabric(frame.data, color);
        context.putImageData(frame, 0, 0);
        if (bounds) drawHem(context, bounds, pattern?.colors ?? ['#81878b']);
      } catch {
        setError(true);
      }
    };
    image.onerror = () => { if (!cancelled) setError(true); };
    image.src = src;
    return () => { cancelled = true; };
  }, [src, color, pattern]);
  return error ? (
    <p role="alert">The polo preview could not load. Please refresh to try again.</p>
  ) : (
    <canvas ref={canvas} className="polo-fabric" role="img" aria-label={label} data-testid="img-polo-preview" />
  );
}
