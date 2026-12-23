import '@testing-library/jest-dom';
import { vi } from 'vitest';

/* O jsdom não tem as APIs de layout que os componentes Liquid Glass observam. */
class InertObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
vi.stubGlobal('ResizeObserver', InertObserver);
vi.stubGlobal('IntersectionObserver', InertObserver);
if (!window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: query.includes('reduce'), media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  });
}
HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;
Element.prototype.getAnimations ??= () => [];
Element.prototype.animate ??= () => {
  const animation = {
    finished: Promise.resolve(), playState: 'finished', onfinish: null, currentTime: 0,
    cancel() {}, finish() {}, play() {}, pause() {}, commitStyles() {}, addEventListener() {}, removeEventListener() {},
  };
  return animation as unknown as Animation;
};
if (!window.CSS?.supports) vi.stubGlobal('CSS', { ...window.CSS, supports: () => false });
