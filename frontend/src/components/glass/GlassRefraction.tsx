import { useEffect, useId, useState, type RefObject } from 'react';

function displacementMap(width: number, height: number, radius: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return;

  const map = context.createImageData(width, height);
  const bezel = 12;
  const halfWidth = width / 2;
  const halfHeight = height / 2;

  // Encode outward normals in R/G. A negative scale samples inward from the glass edge.
  const flatInset = Math.ceil(bezel + radius);
  new Uint32Array(map.data.buffer).fill(0xff008080);
  for (let y = 0; y < height; y++) {
    const dy = y + .5 - halfHeight;
    for (let x = 0; x < width; x++) {
      if (x === flatInset && y >= flatInset && y < height - flatInset && width > 2 * flatInset) {
        x = width - flatInset;
      }
      const dx = x + .5 - halfWidth;
      const qx = Math.abs(dx) - halfWidth + radius;
      const qy = Math.abs(dy) - halfHeight + radius;
      const nx = Math.max(qx, 0);
      const ny = Math.max(qy, 0);
      const length = Math.hypot(nx, ny);
      const distance = length + Math.min(Math.max(qx, qy), 0) - radius;
      const t = Math.max(0, Math.min(1, 1 + distance / bezel));
      const amount = 127 * t * t * (3 - 2 * t);
      const horizontal = length ? nx / length : Number(qx >= qy);
      const vertical = length ? ny / length : Number(qx < qy);
      const index = (y * width + x) * 4;
      map.data[index] = 128 + Math.sign(dx) * horizontal * amount;
      map.data[index + 1] = 128 + Math.sign(dy) * vertical * amount;
    }
  }

  context.putImageData(map, 0, 0);
  return canvas.toDataURL();
}

export function GlassRefraction({ surface }: { surface: RefObject<HTMLElement> }) {
  const id = `nexo-lens-${useId().replace(/[^a-z0-9-]/gi, '')}`;
  const [map, setMap] = useState<{ width: number; height: number; href: string }>();

  useEffect(() => {
    const element = surface.current;
    const enabled = window.matchMedia?.('(prefers-reduced-transparency: reduce), (prefers-contrast: more)');
    // Some engines parse URL filters without rendering displacement for backdrops.
    if (!element || !/\b(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent)
      || !window.CSS?.supports?.('backdrop-filter', 'url(#lens)') || typeof ResizeObserver === 'undefined') return;

    let timer: number | undefined;
    const update = () => {
      window.clearTimeout(timer);
      element.removeAttribute('data-refracting');
      if (enabled?.matches) return;
      // Wait for the sidebar or viewport to finish resizing before generating a new image.
      timer = window.setTimeout(() => {
        const width = element.clientWidth;
        const height = element.clientHeight;
        if (!width || !height) return;
        const radius = Number.parseFloat(getComputedStyle(element).borderTopRightRadius) || 0;
        const href = displacementMap(width, height, radius);
        if (href) setMap({ width, height, href });
      }, 90);
    };

    const observer = new ResizeObserver(update);
    observer.observe(element);
    enabled?.addEventListener('change', update);
    return () => {
      observer.disconnect();
      enabled?.removeEventListener('change', update);
      window.clearTimeout(timer);
      element.removeAttribute('data-refracting');
    };
  }, [surface]);

  useEffect(() => {
    if (!map) return;
    const element = surface.current;
    element?.style.setProperty('--glass-refraction', `url("#${id}")`);
    element?.setAttribute('data-refracting', '');
    return () => {
      element?.style.removeProperty('--glass-refraction');
      element?.removeAttribute('data-refracting');
    };
  }, [id, map, surface]);

  if (!map) return null;
  return (
    <svg className="glass-filter-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id={id} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage width={map.width} height={map.height} href={map.href} preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale={-18} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}
