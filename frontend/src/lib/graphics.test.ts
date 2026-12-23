import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const useRenderer = (name: string | null) => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(name === null ? null : {
  getExtension: (extension: string) => extension === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 1 } : null,
  getParameter: () => name,
} as never);
beforeEach(() => { vi.resetModules(); localStorage.clear(); });
afterEach(() => vi.restoreAllMocks());

it.each([
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'off'],
  ['ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)', 'off'],
  ['ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)', 'on'],
  [null, 'on'],
])('com %s, o movimento dos fundos fica %s sem mudar a escolha salva', async (renderer, motion) => {
  useRenderer(renderer);
  const { applyAppearance } = await import('./appearance');
  applyAppearance({ intensity: 60, motion: true });
  expect(document.documentElement.dataset.fieldMotion).toBe(motion);
  expect(localStorage.getItem('nexoos:field-motion')).toBe('on');
});
