import { useEffect, useRef, type CSSProperties } from 'react';
import { cubeVao, hexToRgb, invert, lookAt, multiply, perspective, pointerOnGround, program, runScene, type Vec3 } from './gl';
import './backgrounds.css';

export interface VoxelArcProps {
  /** Cor dos voxels nas cristas. */
  color?: string;
  /** Cor dos voxels nos vales. */
  deepColor?: string;
  /** Brilho do horizonte e das bordas. */
  glowColor?: string;
  backgroundColor?: string;
  /** Voxels de lado a lado. */
  columns?: number;
  /** Fileiras até o horizonte. */
  rows?: number;
  /** Espaço entre voxels, como fração de um voxel. */
  gap?: number;
  /** Quanto o chão se curva até o horizonte. */
  curvature?: number;
  /** Altura das ondas. */
  waveHeight?: number;
  speed?: number;
  /** As ondas crescem perto do ponteiro. */
  interactive?: boolean;
  /** Altura do horizonte na tela, de 0 (base) a 1 (topo). */
  horizon?: number;
  className?: string;
  style?: CSSProperties;
}

const vertex = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aInst; // x, z, fase
uniform mat4 uViewProj;
uniform float uTime, uGap, uCurve, uWave, uPresence, uCamZ;
uniform vec2 uPointer;
out vec3 vWorld; out vec3 vNormal; out float vHeight; out vec3 vLocal;
float sea(vec2 p, float t) {
  return sin(p.x * 0.21 + t * 0.55) * cos(p.y * 0.17 + t * 0.42) * 0.6
       + sin((p.x + p.y) * 0.11 - t * 0.38) * 0.45
       + sin(p.x * 0.47 - p.y * 0.31 + t * 0.9 + aInst.z) * 0.12;
}
void main() {
  vec2 c = aInst.xy;
  vec2 toPointer = c - uPointer;
  float swell = 1.0 + uPresence * 1.4 * exp(-dot(toPointer, toPointer) / 60.0);
  float h = sea(c, uTime) * uWave * swell;
  float dz = c.y - uCamZ;
  float drop = (c.x * c.x + dz * dz) * uCurve;
  float size = 1.0 - uGap;
  vec3 p = aPos * size + vec3(c.x, h - drop, c.y);
  vWorld = p; vNormal = aNormal; vHeight = h / max(uWave, 0.001); vLocal = aPos;
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 vWorld; in vec3 vNormal; in float vHeight; in vec3 vLocal;
uniform vec3 uColor, uDeep, uGlow, uBg, uCamera;
out vec4 outColor;
void main() {
  vec3 n = normalize(vNormal);
  float crest = smoothstep(-0.9, 1.1, vHeight);
  vec3 base = mix(uDeep, uColor, crest);
  vec3 light = normalize(vec3(-0.3, 0.9, 0.5));
  float diffuse = max(dot(n, light), 0.0);
  vec3 col = base * (0.28 + 0.72 * diffuse);
  float top = step(0.5, n.y);
  float edge = smoothstep(0.82, 1.0, max(abs(vLocal.x), abs(vLocal.z)) * 2.0) * top;
  col += uGlow * edge * (0.12 + 0.35 * crest);
  vec3 v = normalize(uCamera - vWorld);
  col += uGlow * pow(1.0 - max(dot(n, v), 0.0), 4.0) * 0.25;
  float dist = length(uCamera - vWorld);
  float fog = smoothstep(26.0, 105.0, dist);
  vec3 haze = mix(uBg, uGlow, 0.16);
  outColor = vec4(mix(col, haze, fog), 1.0);
}`;

const fov = 52;

/** Horizonte curvo de voxels quadrados rolando como um mar calmo. WebGL2, sem bibliotecas. */
export function VoxelArc(props: VoxelArcProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const { columns = 150, rows = 90, gap = 0.14 } = props;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    return runScene(element, gl => {
      // A câmera fica alta e recuada: as fileiras começam pouco abaixo dela e somem na curva do horizonte.
      const camZ = 9;
      const eyeY = 11;
      const nearZ = camZ - 9;
      const data: number[] = [];
      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) data.push(i - (columns - 1) / 2, nearZ - j, Math.random() * 6.28);
      }
      const voxels = program(gl, vertex, fragment);
      const mesh = cubeVao(gl, new Float32Array(data), [3]);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      return ({ width, height, time, pointer }) => {
        const p = latest.current;
        const horizon = p.horizon ?? 0.62;
        const curve = (p.curvature ?? 1) * 0.0011;
        const eye: Vec3 = [0, eyeY, camZ];
        // Inclina a câmera para que a última fileira, já caída pela curva, apareça na altura pedida.
        const far = camZ - (nearZ - rows + 1);
        const farAngle = Math.atan((eyeY + far * far * curve) / far);
        const pitch = farAngle + ((horizon - 0.5) * fov * Math.PI) / 180;
        const look: Vec3 = [0, eyeY - Math.sin(pitch) * 30, camZ - Math.cos(pitch) * 30];
        const viewProj = multiply(perspective(fov, width / height, 0.1, 220), lookAt(eye, look));
        const inverse = invert(viewProj);
        let target: [number, number] = [999, 999];
        if (inverse && (p.interactive ?? true)) target = pointerOnGround(inverse, pointer.x, pointer.y, 0) ?? target;

        const bg = hexToRgb(p.backgroundColor ?? '#0B0D14');
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(voxels.program);
        gl.uniformMatrix4fv(voxels.u('uViewProj'), false, viewProj);
        gl.uniform1f(voxels.u('uTime'), time);
        gl.uniform1f(voxels.u('uGap'), gap);
        gl.uniform1f(voxels.u('uCurve'), curve);
        gl.uniform1f(voxels.u('uWave'), p.waveHeight ?? 0.9);
        gl.uniform1f(voxels.u('uPresence'), pointer.presence);
        gl.uniform1f(voxels.u('uCamZ'), camZ);
        gl.uniform2f(voxels.u('uPointer'), target[0], target[1]);
        gl.uniform3fv(voxels.u('uColor'), hexToRgb(p.color ?? '#51DFB3'));
        gl.uniform3fv(voxels.u('uDeep'), hexToRgb(p.deepColor ?? '#0E1A24'));
        gl.uniform3fv(voxels.u('uGlow'), hexToRgb(p.glowColor ?? p.color ?? '#51DFB3'));
        gl.uniform3fv(voxels.u('uBg'), bg);
        gl.uniform3fv(voxels.u('uCamera'), eye);
        gl.bindVertexArray(mesh.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, mesh.instances);
        gl.bindVertexArray(null);
      };
    }, { speed: () => latest.current.speed ?? 1 }) ?? undefined;
  }, [columns, rows, gap]);

  const glow = props.glowColor ?? props.color ?? '#51DFB3';
  const horizon = props.horizon ?? 0.62;
  return (
    <div className={`bg-layer ${props.className ?? ''}`} aria-hidden="true"
      style={{
        background: `radial-gradient(120% 60% at 50% ${100 - horizon * 100}%, color-mix(in srgb, ${glow} 22%, transparent), transparent 62%), ${props.backgroundColor ?? '#0B0D14'}`,
        ...props.style,
      }}>
      <canvas ref={canvas} />
    </div>
  );
}
