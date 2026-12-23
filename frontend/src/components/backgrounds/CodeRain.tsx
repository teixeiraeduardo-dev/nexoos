import { useEffect, useRef } from 'react';
import { fullscreenVertex, hexToRgb, program, runScene } from './gl';
import './backgrounds.css';

export interface CodeRainProps {
  /** Cor do rastro. */
  color?: string;
  /** Cor do primeiro caractere de cada fio. */
  headColor?: string;
  /** Caracteres sorteados. */
  glyphs?: string;
  /** Altura de cada caractere, em px. */
  size?: number;
  speed?: number;
}

const fragment = `#version 300 es
precision highp float;
uniform sampler2D uGlyphs;
uniform vec2 uSize, uCell, uPointer;
uniform vec3 uColor, uHead;
uniform float uCount, uTime, uPresence;
out vec4 outColor;

float random(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Um plano de fios: rgb já multiplicado pela opacidade.
vec4 plane(vec2 pixel, vec2 cellSize, float seed, float pace) {
  vec2 cell = floor(pixel / cellSize);
  vec2 inside = fract(pixel / cellSize);
  float rows = ceil(uSize.y / cellSize.y);
  float lane = random(vec2(cell.x, seed));
  // Parte das colunas fica vazia, para o fundo respirar.
  if (lane > 0.78) return vec4(0.0);
  float tail = mix(9.0, 30.0, random(vec2(cell.x, seed + 3.0)));
  float cycle = rows + tail + 12.0 * lane;
  float travelled = uTime * pace * mix(4.0, 9.0, random(vec2(cell.x, seed + 7.0))) + lane * 911.0;
  float behind = mod(floor(travelled) - cell.y, cycle);
  if (behind > tail) return vec4(0.0);
  // O caractere troca de tempos em tempos, cada célula no seu ritmo.
  float beat = floor(uTime * mix(0.4, 2.2, random(cell + seed)) + random(cell.yx + seed) * 10.0);
  float glyph = floor(random(cell + vec2(beat * 1.7, seed)) * uCount);
  // Nível de detalhe calculado à mão: nas bordas das células, o automático deixaria um risco.
  float ink = textureLod(uGlyphs, vec2((glyph + inside.x) / uCount, inside.y), log2(60.0 / cellSize.y)).a;
  float fade = pow(1.0 - behind / tail, 1.6);
  float head = behind < 1.0 ? 1.0 : exp(-behind * 0.7) * 0.45;
  vec3 tint = mix(uColor * 1.7, uHead, head);
  float alpha = ink * max(fade * 0.8, head);
  return vec4(tint * alpha, alpha);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec4 near = plane(pixel, uCell, 1.0, 1.0);
  vec4 far = plane(pixel, uCell * 0.6, 29.0, 0.7) * 0.4;
  vec4 rain = near + far * (1.0 - near.a);
  // O meio da tela fica mais apagado, onde está o conteúdo.
  vec2 centered = (pixel / uSize - 0.5) * vec2(1.7, 1.9);
  float room = mix(0.34, 1.0, smoothstep(0.25, 1.05, length(centered)));
  vec2 reach = (pixel - uPointer) / (uCell.y * 11.0);
  room += uPresence * 0.55 * exp(-dot(reach, reach));
  outColor = rain * min(room * 1.6, 1.0);
}`;

/** Folha com os caracteres lado a lado, na proporção da célula. */
function glyphSheet(glyphs: string, cellWidth: number, cellHeight: number) {
  const sheet = document.createElement('canvas');
  sheet.width = cellWidth * glyphs.length;
  sheet.height = cellHeight;
  const ctx = sheet.getContext('2d')!;
  ctx.font = `400 ${Math.round(cellHeight * 0.84)}px "JetBrains Mono", Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  [...glyphs].forEach((glyph, i) => ctx.fillText(glyph, (i + 0.5) * cellWidth, cellHeight * 0.53));
  return sheet;
}

/** Chuva de código em dois planos, com o centro aberto para o conteúdo. WebGL2, sem bibliotecas. */
export function CodeRain(props: CodeRainProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const { glyphs = '01', size = 14 } = props;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    return runScene(element, gl => {
      const rain = program(gl, fullscreenVertex, fragment);
      const vao = gl.createVertexArray();
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphSheet(glyphs, 60, 60));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return ({ width, height, time, pointer }) => {
        const p = latest.current;
        const cellHeight = Math.max(6, Math.round(size * (width / Math.max(1, element.clientWidth))));
        gl.useProgram(rain.program);
        gl.uniform1i(rain.u('uGlyphs'), 0);
        gl.uniform2f(rain.u('uSize'), width, height);
        gl.uniform2f(rain.u('uCell'), cellHeight, cellHeight);
        gl.uniform2f(rain.u('uPointer'), (pointer.x * 0.5 + 0.5) * width, (0.5 - pointer.y * 0.5) * height);
        gl.uniform1f(rain.u('uPresence'), pointer.presence);
        gl.uniform1f(rain.u('uCount'), glyphs.length);
        gl.uniform1f(rain.u('uTime'), time);
        gl.uniform3fv(rain.u('uColor'), hexToRgb(p.color ?? '#6082FF'));
        gl.uniform3fv(rain.u('uHead'), hexToRgb(p.headColor ?? '#F0F9FF'));
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    }, { speed: () => latest.current.speed ?? 1 }) ?? undefined;
  }, [glyphs, size]);

  return <div className="bg-layer" aria-hidden="true"><canvas ref={canvas} /></div>;
}
