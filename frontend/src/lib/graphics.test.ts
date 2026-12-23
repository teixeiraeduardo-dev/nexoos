import { afterEach, expect, it } from 'vitest';
import { avoidSoftwareWebGL, withWebGL } from './graphics';

const original = HTMLCanvasElement.prototype.getContext;
afterEach(() => { HTMLCanvasElement.prototype.getContext = original; });

it.each([
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', false],
  ['ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)', false],
  ['ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)', true],
])('com %s, WebGL disponível: %s', (renderer, available) => {
  const context = { getExtension: () => null, getParameter: () => renderer };
  HTMLCanvasElement.prototype.getContext = (() => context) as never;
  avoidSoftwareWebGL();
  const canvas = document.createElement('canvas');
  expect(canvas.getContext('webgl2') !== null).toBe(available);
  expect(canvas.getContext('2d')).toBe(context);
  expect(withWebGL(() => canvas.getContext('webgl2'))).toBe(context);
  expect(canvas.getContext('webgl2') !== null).toBe(available);
});
