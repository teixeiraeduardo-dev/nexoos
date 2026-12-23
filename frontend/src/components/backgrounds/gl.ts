/**
 * Base dos fundos em WebGL2: matrizes, cubo com normais por face e um laço de quadros que
 * para com a aba oculta, desenha um quadro só com movimento reduzido e limita a densidade de pixels.
 */

export type Mat4 = Float32Array;
export type Vec3 = [number, number, number];

export function perspective(fovDeg: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan((fovDeg * Math.PI) / 360);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}

export function lookAt(eye: Vec3, target: Vec3, up: Vec3 = [0, 1, 0]): Mat4 {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1,
  ]);
}

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[col * 4 + k];
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

export function invert(m: Mat4): Mat4 | null {
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return null;
  det = 1 / det;
  return new Float32Array([
    (a11 * b11 - a12 * b10 + a13 * b09) * det, (a02 * b10 - a01 * b11 - a03 * b09) * det,
    (a31 * b05 - a32 * b04 + a33 * b03) * det, (a22 * b04 - a21 * b05 - a23 * b03) * det,
    (a12 * b08 - a10 * b11 - a13 * b07) * det, (a00 * b11 - a02 * b08 + a03 * b07) * det,
    (a32 * b02 - a30 * b05 - a33 * b01) * det, (a20 * b05 - a22 * b02 + a23 * b01) * det,
    (a10 * b10 - a11 * b08 + a13 * b06) * det, (a01 * b08 - a00 * b10 - a03 * b06) * det,
    (a30 * b04 - a31 * b02 + a33 * b00) * det, (a21 * b02 - a20 * b04 - a23 * b00) * det,
    (a11 * b07 - a10 * b09 - a12 * b06) * det, (a00 * b09 - a01 * b07 + a02 * b06) * det,
    (a31 * b01 - a30 * b03 - a32 * b00) * det, (a20 * b03 - a21 * b01 + a22 * b00) * det,
  ]);
}

function transform(m: Mat4, x: number, y: number, z: number): Vec3 {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [
    (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
    (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
    (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
  ];
}

/** Ponto do chão (y = height) sob o ponteiro, em coordenadas do mundo. */
export function pointerOnGround(inverseViewProj: Mat4, ndcX: number, ndcY: number, height = 0): [number, number] | null {
  const near = transform(inverseViewProj, ndcX, ndcY, -1);
  const far = transform(inverseViewProj, ndcX, ndcY, 1);
  const dy = far[1] - near[1];
  if (Math.abs(dy) < 1e-6) return null;
  const t = (height - near[1]) / dy;
  if (t < 0) return null;
  return [near[0] + (far[0] - near[0]) * t, near[2] + (far[2] - near[2]) * t];
}

/** Cubo unitário centrado na origem: posição, normal (24 vértices) e índices. */
export function cube() {
  // Em cada face u × v = n: os vértices giram no sentido anti-horário vistos de fora.
  const faces: Array<[Vec3, Vec3, Vec3]> = [
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ];
  const data: number[] = [];
  const index: number[] = [];
  faces.forEach(([n, u, v], face) => {
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      data.push(
        (n[0] + u[0] * su + v[0] * sv) / 2, (n[1] + u[1] * su + v[1] * sv) / 2, (n[2] + u[2] * su + v[2] * sv) / 2,
        n[0], n[1], n[2],
      );
    }
    const base = face * 4;
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return { vertices: new Float32Array(data), indices: new Uint16Array(index) };
}

export function hexToRgb(hex: string): Vec3 {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map(c => c + c).join('') : value;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader');
    return shader;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'program');
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const u = (name: string) => {
    if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(p, name));
    return uniforms.get(name)!;
  };
  return { program: p, u };
}

/** Liga o cubo instanciado a um VAO. `instance` recebe os atributos por instância a partir da posição 2. */
export function cubeVao(gl: WebGL2RenderingContext, instance: Float32Array, perInstance: number[]) {
  const { vertices, indices } = cube();
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const inst = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  gl.bufferData(gl.ARRAY_BUFFER, instance, gl.STATIC_DRAW);
  const stride = perInstance.reduce((a, b) => a + b, 0) * 4;
  let offset = 0;
  perInstance.forEach((size, i) => {
    gl.enableVertexAttribArray(2 + i);
    gl.vertexAttribPointer(2 + i, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(2 + i, 1);
    offset += size * 4;
  });
  gl.bindVertexArray(null);
  return { vao, count: indices.length, instances: instance.length / (stride / 4) };
}

/** Vértices de um triângulo que cobre a tela, para cenas feitas só no fragment shader. Desenhar com `drawArrays(TRIANGLES, 0, 3)`. */
export const fullscreenVertex = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

export interface PointerState {
  /** Coordenadas normalizadas do ponteiro sobre o canvas, de -1 a 1. */
  x: number;
  y: number;
  /** 0 a 1: suaviza a entrada e a saída do ponteiro. */
  presence: number;
  inside: boolean;
  /** Último clique (x, y normalizados e o instante, em segundos). */
  click: { x: number; y: number; time: number } | null;
}

export interface FrameInfo {
  gl: WebGL2RenderingContext;
  width: number;
  height: number;
  time: number;
  delta: number;
  pointer: PointerState;
}

export interface SceneOptions {
  /** Repassa cliques (o canvas fica atrás da interface, sem eventos próprios). */
  clicks?: boolean;
  /** Multiplica a velocidade; 0 congela. */
  speed?: () => number;
  /** Fração da resolução desenhada, de 0 a 1. Cenas suaves não perdem nada com menos pixels. */
  resolution?: number;
}

/** Cria o contexto e roda `frame` a cada quadro. Devolve a função de limpeza, ou null sem WebGL2. */
export function runScene(
  canvas: HTMLCanvasElement,
  setup: (gl: WebGL2RenderingContext) => (info: FrameInfo) => void,
  options: SceneOptions = {},
): (() => void) | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  let frame: (info: FrameInfo) => void;
  try {
    frame = setup(gl);
  } catch (error) {
    console.warn('Fundo animado indisponível:', error);
    return null;
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer: PointerState = { x: 0, y: 0, presence: 0, inside: false, click: null };
  let width = 0, height = 0, raf = 0, last = performance.now(), time = 0, running = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * (options.resolution ?? 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (w === width && h === height) return;
    width = w; height = h;
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
    if (!running) draw(0);
  };

  const draw = (delta: number) => {
    pointer.presence += ((pointer.inside ? 1 : 0) - pointer.presence) * Math.min(1, delta * 4);
    frame({ gl, width, height, time, delta, pointer });
  };

  const still = () => reduce.matches || document.documentElement.dataset.fieldMotion === 'off' || (options.speed?.() ?? 1) === 0;

  const tick = (now: number) => {
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += delta * (options.speed?.() ?? 1);
    draw(delta);
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (running || document.hidden) return;
    if (still()) {
      // Sem animação: um quadro já assentado, com a entrada concluída.
      time = Math.max(time, 6);
      draw(1);
      return;
    }
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  const refresh = () => { stop(); start(); };

  const move = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    pointer.inside = event.pointerType === 'mouse' || event.pointerType === 'pen';
  };
  const leave = () => { pointer.inside = false; };
  const down = (event: PointerEvent) => {
    if (!options.clicks || event.button !== 0) return;
    move(event);
    pointer.click = { x: pointer.x, y: pointer.y, time };
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerdown', down, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  document.addEventListener('visibilitychange', refresh);
  reduce.addEventListener('change', refresh);
  const motionWatch = new MutationObserver(refresh);
  motionWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-field-motion'] });
  start();

  return () => {
    stop();
    observer.disconnect();
    motionWatch.disconnect();
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerdown', down);
    document.documentElement.removeEventListener('pointerleave', leave);
    document.removeEventListener('visibilitychange', refresh);
    reduce.removeEventListener('change', refresh);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
