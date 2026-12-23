const softwareRenderer = /swiftshader|llvmpipe|softpipe|basic render/i;

function hasSoftwareWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const software = Boolean(gl && softwareRenderer.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))));
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return software;
  } catch {
    return false;
  }
}

let allowed = false;

/**
 * Sem placa de vídeo, o navegador desenha WebGL pelo processador, e o vidro e os fundos travam a interface.
 * Recusar o WebGL nesse caso leva cada componente ao visual simples que ele já tem. Chamar antes da primeira pintura.
 */
export function avoidSoftwareWebGL() {
  if (!hasSoftwareWebGL()) return;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
    return type.startsWith('webgl') && !allowed ? null : getContext.call(this, type, ...rest);
  } as typeof getContext;
}

/** Libera o WebGL durante a chamada. As caixas e chaves não têm visual alternativo e, pequenas, não pesam. */
export function withWebGL<T>(create: () => T): T {
  allowed = true;
  try { return create(); } finally { allowed = false; }
}
