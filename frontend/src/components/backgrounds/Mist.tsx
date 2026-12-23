import { useEffect, useRef } from 'react';
import { fullscreenVertex, hexToRgb, program, runScene } from './gl';
import './backgrounds.css';

export interface MistProps {
  /** Cor da camada mais distante. */
  farColor: string;
  middleColor: string;
  /** Cor da camada mais próxima. */
  nearColor: string;
  /** Luz difusa dentro da névoa. */
  lightColor: string;
  /** Altura média da névoa, como fração da tela. */
  height?: number;
  speed?: number;
}

const fragment = `#version 300 es
precision highp float;
uniform vec2 uSize, uPointer;
uniform vec3 uFar, uMiddle, uNear, uLight;
uniform float uTime, uHeight, uPresence;
out vec4 outColor;

float random(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 31.32);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(random(i), random(i + vec2(1, 0)), f.x), mix(random(i + vec2(0, 1)), random(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) { return noise(p) * 0.6 + noise(p * 2.1 + 17.0) * 0.28 + noise(p * 4.3 + 41.0) * 0.12; }

const int LAYERS = 5;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float x = uv.x * uSize.x / uSize.y;
  vec2 lamp = vec2(0.72 + 0.05 * sin(uTime * 0.05), uHeight * 0.45);
  lamp = mix(lamp, uPointer, uPresence * 0.18);
  vec2 toLamp = (uv - lamp) * vec2(1.5, 2.6);
  float glow = exp(-dot(toLamp, toLamp) * 2.4);

  vec4 sum = vec4(0.0);
  for (int i = 0; i < LAYERS; i++) {
    float k = float(i) / float(LAYERS - 1);
    float drift = uTime * mix(0.008, 0.026, k);
    // O contorno de cada banco: ondas largas e um pouco de detalhe.
    float swell = cloud(vec2(x * mix(0.75, 1.35, k) - drift + k * 19.0, uTime * 0.014 + k * 5.0)) - 0.5;
    float edge = uHeight * mix(1.1, 0.3, k) + swell * uHeight * mix(0.8, 1.15, k);
    float body = cloud(vec2(x * 1.3 - drift * 1.6 + k * 7.0, uv.y * 7.5 + k * 11.0 - uTime * 0.01));
    float soft = uHeight * mix(0.6, 0.11, k);
    float mist = smoothstep(edge + soft, edge - soft, uv.y);
    float crest = mist * (1.0 - smoothstep(edge - soft * 0.2, edge - soft * 2.0, uv.y));
    vec3 color = k < 0.5 ? mix(uFar, uMiddle, k * 2.0) : mix(uMiddle, uNear, k * 2.0 - 1.0);
    color = mix(color, uFar, crest * mix(0.2, 0.62, k) * body);
    color = mix(color, uLight, glow * (0.3 + 0.55 * body) * mix(0.55, 1.0, crest));
    float alpha = mist * mix(0.3, 0.62, k) * mix(0.4, 1.2, body);
    sum = vec4(mix(sum.rgb, color, alpha), alpha + sum.a * (1.0 - alpha));
  }
  // Um grão invisível evita faixas nos degradês escuros.
  float grain = (random(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 160.0;
  outColor = vec4(clamp(sum.rgb + grain * sum.a, 0.0, sum.a), sum.a);
}`;

/** Bancos de névoa que deslizam junto à base da tela, com uma luz difusa. WebGL2, sem bibliotecas. */
export function Mist(props: MistProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    return runScene(element, gl => {
      const mist = program(gl, fullscreenVertex, fragment);
      const vao = gl.createVertexArray();
      return ({ width, height, time, pointer }) => {
        const p = latest.current;
        gl.useProgram(mist.program);
        gl.uniform2f(mist.u('uSize'), width, height);
        gl.uniform2f(mist.u('uPointer'), pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5);
        gl.uniform1f(mist.u('uPresence'), pointer.presence);
        gl.uniform1f(mist.u('uTime'), time);
        gl.uniform1f(mist.u('uHeight'), p.height ?? 0.26);
        gl.uniform3fv(mist.u('uFar'), hexToRgb(p.farColor));
        gl.uniform3fv(mist.u('uMiddle'), hexToRgb(p.middleColor));
        gl.uniform3fv(mist.u('uNear'), hexToRgb(p.nearColor));
        gl.uniform3fv(mist.u('uLight'), hexToRgb(p.lightColor));
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    }, { speed: () => latest.current.speed ?? 1, resolution: 0.5 }) ?? undefined;
  }, []);

  return <div className="bg-layer" aria-hidden="true"><canvas ref={canvas} /></div>;
}
