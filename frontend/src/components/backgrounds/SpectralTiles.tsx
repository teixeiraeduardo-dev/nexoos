import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from 'react';
import { cubeVao, hexToRgb, invert, lookAt, multiply, perspective, pointerOnGround, program, runScene, type Vec3 } from './gl';
import './backgrounds.css';

export interface SpectralTilesProps {
  /** Cor do vidro. */
  color?: string;
  /** Cor das bordas mais quentes e dos reflexos. */
  glowColor?: string;
  /** Cor atrás dos ladrilhos e da névoa. */
  backgroundColor?: string;
  /** Ladrilhos em cada lado do chão. */
  grid?: number;
  /** Espaço entre ladrilhos, como fração de um ladrilho. */
  gap?: number;
  thickness?: number;
  /** Parte do chão que tem ladrilho. */
  density?: number;
  heightVariance?: number;
  /** Rotação do chão, em graus. */
  angle?: number;
  /** Inclinação da câmera, em graus. */
  tilt?: number;
  perspective?: number;
  zoom?: number;
  /** Fontes de luz, de 1 a 4. */
  lights?: number;
  lightIntensity?: number;
  lightSize?: number;
  edgeGlow?: number;
  rim?: number;
  frost?: number;
  grain?: number;
  fog?: number;
  /** Velocidade das luzes; 0 as mantém paradas. */
  speed?: number;
  /** Ladrilhos perto do ponteiro sobem e se inclinam para ele. */
  interactive?: boolean;
  lift?: number;
  lean?: number;
  /** Clicar manda uma onda de ladrilhos pelo chão. */
  ripple?: boolean;
  /** Ladrilhos sobem para o lugar, da frente para trás. */
  intro?: boolean;
  seed?: number;
  className?: string;
  style?: CSSProperties;
}

export interface SpectralTilesHandle {
  replay: () => void;
}

const vertex = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aInst; // x, z, altura (0-1), atraso da entrada
uniform mat4 uViewProj;
uniform float uTime, uGap, uThick, uHeightVar, uLift, uLean, uPresence;
uniform vec2 uPointer;
uniform vec3 uRipple; // x, z, início
out vec3 vWorld; out vec3 vNormal; out vec3 vLocal; out float vLift; out float vSeed;
void main() {
  vec2 c = aInst.xy;
  float size = 1.0 - uGap;
  float h = uThick * (1.0 + uHeightVar * (aInst.z * 2.0 - 1.0) * 5.0);
  vec2 toPointer = uPointer - c;
  float d2 = dot(toPointer, toPointer);
  float near = uPresence * exp(-d2 / 7.0);
  float rt = uTime - uRipple.z;
  float rd = distance(c, uRipple.xy);
  float wave = (rt > 0.0 && rt < 3.5) ? exp(-pow(rd - rt * 8.0, 2.0) / 3.0) * (1.0 - rt / 3.5) : 0.0;
  float lift = (near * 0.75 + wave * 0.6) * uLift;
  float intro = smoothstep(aInst.w, aInst.w + 0.9, uTime);
  vec3 local = aPos;
  vec3 p = vec3(local.x * size, local.y * h + h * 0.5, local.z * size);
  // Inclina o topo na direção do ponteiro.
  vec2 dir = d2 > 0.0001 ? toPointer / sqrt(d2) : vec2(0.0);
  p.y += dot(local.xz * size, dir) * uLean * near * 0.45 * step(0.0, local.y);
  p.y += lift - (1.0 - intro) * 2.2;
  p.xz *= mix(0.6, 1.0, intro);
  p.xz += c;
  vWorld = p; vNormal = aNormal; vLocal = local; vLift = lift; vSeed = aInst.z;
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

const lighting = `
uniform vec4 uLights[4];
uniform int uLightCount;
uniform float uLightIntensity;
float lightAt(vec2 p) {
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    if (i >= uLightCount) break;
    vec2 d = p - uLights[i].xy;
    s += uLights[i].z * exp(-dot(d, d) / uLights[i].w);
  }
  // Satura em vez de somar sem limite: luzes que se cruzam não estouram para o branco.
  return 1.0 - exp(-s * uLightIntensity * 0.6);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 vWorld; in vec3 vNormal; in vec3 vLocal; in float vLift; in float vSeed;
uniform vec3 uColor, uGlow, uBg, uCamera;
uniform float uFog, uFrost, uGrain, uRim, uEdgeGlow, uTime;
${lighting}
out vec4 outColor;
void main() {
  float L = lightAt(vWorld.xz);
  vec3 n = normalize(vNormal);
  float top = step(0.5, n.y);
  float edge = max(abs(vLocal.x), abs(vLocal.z)) * 2.0;
  float rimTop = smoothstep(0.74, 1.0, edge) * top;
  float frost = noise(vLocal.xz * 7.0 + vSeed * 31.0) * 0.6 + noise(vLocal.xz * 23.0 - vSeed * 17.0) * 0.4;
  vec3 col = uColor * (0.16 + 0.62 * L);
  col *= 1.0 + (frost - 0.5) * uFrost * 0.7;
  col += uGlow * rimTop * L * 0.85 * uRim;
  col += uGlow * (1.0 - top) * L * 0.5 * uRim;
  col += uGlow * L * L * 0.18 * uEdgeGlow;
  vec3 v = normalize(uCamera - vWorld);
  col += uGlow * pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.12;
  col += uGlow * vLift * 0.22;
  float dist = length(uCamera - vWorld);
  float fog = 1.0 - exp(-pow(dist * uFog * 0.028, 2.0));
  col = mix(col, uBg, clamp(fog, 0.0, 1.0));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * uGrain * 0.05;
  outColor = vec4(col, 1.0);
}`;

/** O chão aparece pelas frestas, aceso pelas mesmas luzes. */
const floorVertex = `#version 300 es
layout(location=0) in vec2 aPos;
uniform mat4 uViewProj;
uniform float uSize;
out vec3 vWorld;
void main() {
  vWorld = vec3(aPos.x * uSize, 0.0, aPos.y * uSize);
  gl_Position = uViewProj * vec4(vWorld, 1.0);
}`;

const floorFragment = `#version 300 es
precision highp float;
in vec3 vWorld;
uniform vec3 uGlow, uBg, uColor, uCamera;
uniform float uFog;
${lighting}
out vec4 outColor;
void main() {
  float L = lightAt(vWorld.xz);
  vec3 col = uBg + uColor * L * 0.5 + uGlow * L * L * 0.28;
  float dist = length(uCamera - vWorld);
  float fog = 1.0 - exp(-pow(dist * uFog * 0.028, 2.0));
  outColor = vec4(mix(col, uBg, clamp(fog, 0.0, 1.0)), 1.0);
}`;

function random(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/** Ladrilhos de vidro fosco iluminados por baixo por luzes que vagam. Escrito em WebGL2, sem bibliotecas. */
export const SpectralTiles = forwardRef<SpectralTilesHandle, SpectralTilesProps>(function SpectralTiles(props, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const replayAt = useRef<number | null>(null);

  useImperativeHandle(ref, () => ({ replay: () => { replayAt.current = -1; } }), []);

  const {
    grid = 16, gap = 0.06, density = 0.94, heightVariance = 0.08, seed = 7, intro = true,
    angle = 45, tilt = 44,
  } = props;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    return runScene(element, gl => {
      const rand = random(seed);
      const half = (grid - 1) / 2;
      const forward: [number, number] = [Math.sin((angle * Math.PI) / 180), Math.cos((angle * Math.PI) / 180)];
      const data: number[] = [];
      for (let i = 0; i < grid; i++) {
        for (let j = 0; j < grid; j++) {
          const x = i - half, z = j - half;
          const keep = rand();
          const height = rand();
          const delay = rand();
          if (keep > density) continue;
          // Entrada da frente para trás: quem está mais perto da câmera sobe primeiro.
          const depth = 0.5 - (x * forward[0] + z * forward[1]) / (grid * 1.42);
          data.push(x, z, height * heightVariance * 10, intro ? 0.15 + depth * 1.3 + delay * 0.18 : -5);
        }
      }
      const tiles = program(gl, vertex, fragment);
      const ground = program(gl, floorVertex, floorFragment);
      const mesh = cubeVao(gl, new Float32Array(data), [4]);
      const quad = gl.createVertexArray()!;
      gl.bindVertexArray(quad);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      gl.enable(gl.DEPTH_TEST);

      let introStart = 0;
      let ripple: Vec3 = [0, 0, -100];
      let lastClick: number | null = null;
      const lights = new Float32Array(16);

      return ({ width, height, time, pointer }) => {
        const p = latest.current;
        if (replayAt.current !== null) { introStart = time; replayAt.current = null; }
        const local = time - introStart;
        const bg = hexToRgb(p.backgroundColor ?? '#000000');
        const rad = ((p.angle ?? 45) * Math.PI) / 180;
        const tiltRad = ((p.tilt ?? 44) * Math.PI) / 180;
        const distance = (grid * 0.62) / (p.zoom ?? 1);
        const eye: Vec3 = [Math.sin(rad) * Math.cos(tiltRad) * distance, Math.sin(tiltRad) * distance, Math.cos(rad) * Math.cos(tiltRad) * distance];
        const viewProj = multiply(perspective(p.perspective ?? 24, width / height, 0.1, 200), lookAt(eye, [0, 0, 0]));
        const inverse = invert(viewProj);

        let target: [number, number] = [999, 999];
        if (inverse && (p.interactive ?? true)) target = pointerOnGround(inverse, pointer.x, pointer.y, 0.1) ?? target;
        if (pointer.click && pointer.click.time !== lastClick && (p.ripple ?? true) && inverse) {
          lastClick = pointer.click.time;
          const hit = pointerOnGround(inverse, pointer.click.x, pointer.click.y, 0.1);
          if (hit) ripple = [hit[0], hit[1], local];
        }

        const count = Math.max(1, Math.min(4, Math.round(p.lights ?? 4)));
        const size = (p.lightSize ?? 1) * grid * 0.75;
        for (let i = 0; i < 4; i++) {
          const t = time * 0.22 + i * 1.9;
          lights[i * 4] = Math.sin(t * 0.9 + i) * grid * 0.36;
          lights[i * 4 + 1] = Math.cos(t * 0.7 + i * 2.3) * grid * 0.36;
          lights[i * 4 + 2] = 0.85 + 0.25 * Math.sin(t * 1.3);
          lights[i * 4 + 3] = size;
        }

        gl.clearColor(bg[0], bg[1], bg[2], 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const shared = (prog: ReturnType<typeof program>) => {
          gl.useProgram(prog.program);
          gl.uniformMatrix4fv(prog.u('uViewProj'), false, viewProj);
          gl.uniform3fv(prog.u('uGlow'), hexToRgb(p.glowColor ?? '#E1EBFD'));
          gl.uniform3fv(prog.u('uColor'), hexToRgb(p.color ?? '#375A9C'));
          gl.uniform3fv(prog.u('uBg'), bg);
          gl.uniform3fv(prog.u('uCamera'), eye);
          gl.uniform1f(prog.u('uFog'), p.fog ?? 0.7);
          gl.uniform4fv(prog.u('uLights'), lights);
          gl.uniform1i(prog.u('uLightCount'), count);
          gl.uniform1f(prog.u('uLightIntensity'), p.lightIntensity ?? 1);
        };

        shared(ground);
        gl.uniform1f(ground.u('uSize'), grid * 3);
        gl.bindVertexArray(quad);
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        shared(tiles);
        gl.uniform1f(tiles.u('uTime'), local);
        gl.uniform1f(tiles.u('uGap'), gap);
        gl.uniform1f(tiles.u('uThick'), p.thickness ?? 0.12);
        gl.uniform1f(tiles.u('uHeightVar'), p.heightVariance ?? 0.08);
        gl.uniform1f(tiles.u('uLift'), p.lift ?? 1);
        gl.uniform1f(tiles.u('uLean'), p.lean ?? 1);
        gl.uniform1f(tiles.u('uPresence'), pointer.presence);
        gl.uniform2f(tiles.u('uPointer'), target[0], target[1]);
        gl.uniform3fv(tiles.u('uRipple'), ripple);
        gl.uniform1f(tiles.u('uFrost'), p.frost ?? 0.5);
        gl.uniform1f(tiles.u('uGrain'), p.grain ?? 0.3);
        gl.uniform1f(tiles.u('uRim'), p.rim ?? 1);
        gl.uniform1f(tiles.u('uEdgeGlow'), p.edgeGlow ?? 1);
        gl.bindVertexArray(mesh.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, mesh.instances);
        gl.bindVertexArray(null);
      };
    }, { clicks: props.ripple ?? true, speed: () => latest.current.speed ?? 1 }) ?? undefined;
    // A geometria muda só com grade, densidade, semente e entrada; o resto é lido a cada quadro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, gap, density, heightVariance, seed, intro, angle, tilt]);

  return (
    <div className={`bg-layer ${props.className ?? ''}`} style={{ background: props.backgroundColor, ...props.style }} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
});
