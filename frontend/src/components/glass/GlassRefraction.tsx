// WebKit and Gecko may parse URL backdrops without rendering displacement.
const supportsLens = /\b(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent)
  && globalThis.CSS?.supports('backdrop-filter', 'url(#lg-refract)');

export function GlassRefraction() {
  return (
    <svg className="glass-filter-defs" data-lens={supportsLens || undefined}
      width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {/* biome-ignore lint/correctness/useUniqueElementIds: one root filter is referenced by the stylesheet. */}
        <filter id="lg-refract" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".012 .018" numOctaves="2" seed="3" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="16" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}
