const softwareRenderer = /swiftshader|llvmpipe|softpipe|basic render/i;
let software: boolean | undefined;

/** Verdadeiro quando o WebGL é desenhado pelo processador. Nesse caso, um fundo animado trava a interface inteira. */
export function hasSoftwareGraphics() {
  if (software !== undefined) return software;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    software = Boolean(gl && softwareRenderer.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))));
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    software = false;
  }
  return software;
}
