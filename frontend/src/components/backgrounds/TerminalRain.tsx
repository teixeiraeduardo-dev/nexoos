import { useEffect, useRef, type CSSProperties } from 'react';
import './backgrounds.css';

export interface TerminalRainProps {
  /** Cor dos glifos. */
  color?: string;
  /** Cor da cabeça de cada coluna. */
  headColor?: string;
  backgroundColor?: string;
  /** Caracteres sorteados para a chuva. */
  glyphs?: string;
  /** Tamanho da fonte da camada mais próxima, em px. */
  fontSize?: number;
  /** Camadas de profundidade, de 1 a 3. */
  layers?: number;
  /** Parte das colunas ativas, de 0 a 1. */
  density?: number;
  speed?: number;
  /** Quanto o rastro demora a sumir, de 0 a 1. */
  trail?: number;
  /** As colunas perto do ponteiro brilham. */
  interactive?: boolean;
  className?: string;
  style?: CSSProperties;
}

interface Column { x: number; y: number; speed: number; carry: number; layer: number }

const defaultGlyphs = '01{}[]()<>=+-*/;:.$#&|!?λ→ABCDEFabcdef0123456789constletfnifreturn';

/** Correntes de glifos brilhantes caindo em colunas, em camadas de profundidade. */
export function TerminalRain(props: TerminalRainProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const { layers = 3, density = 0.55, fontSize = 18 } = props;

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sizes = [fontSize, fontSize * 0.72, fontSize * 0.52].slice(0, Math.max(1, Math.min(3, layers)));
    const alphas = [0.95, 0.55, 0.3];
    const speeds = [1, 0.62, 0.38];
    let columns: Column[] = [];
    let width = 0, height = 0, dpr = 1, raf = 0, last = performance.now(), running = false;
    const pointer = { x: -9999, y: -9999, presence: 0, inside: false };

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = element.clientWidth; height = element.clientHeight;
      element.width = Math.round(width * dpr); element.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      columns = [];
      sizes.forEach((size, layer) => {
        const count = Math.floor(width / size);
        for (let i = 0; i < count; i++) {
          if (Math.random() > density) continue;
          columns.push({ x: i * size + size / 2, y: Math.random() * -height, speed: 0.6 + Math.random() * 0.8, carry: 0, layer });
        }
      });
      // As camadas do fundo são desenhadas primeiro.
      columns.sort((a, b) => b.layer - a.layer);
      ctx.clearRect(0, 0, width, height);
      if (!running) warmUp();
    };

    const glyph = () => {
      const set = latest.current.glyphs ?? defaultGlyphs;
      return set[Math.floor(Math.random() * set.length)];
    };

    const step = (delta: number) => {
      const p = latest.current;
      // Apaga um pouco a cada quadro: é isso que deixa o rastro.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0,0,0,${0.04 + (1 - (p.trail ?? 0.6)) * 0.16})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const color = p.color ?? '#6082FF';
      const head = p.headColor ?? '#E6ECFF';
      const near = (p.interactive ?? true) ? pointer.presence : 0;
      pointer.presence += ((pointer.inside ? 1 : 0) - pointer.presence) * Math.min(1, delta * 4);
      for (const column of columns) {
        const size = sizes[column.layer];
        column.carry += delta * column.speed * speeds[column.layer] * (p.speed ?? 1) * 22;
        if (column.carry < 1) continue;
        column.carry -= 1;
        column.y += size;
        if (column.y > height + size * 4) {
          column.y = -Math.random() * height * 0.5;
          column.speed = 0.6 + Math.random() * 0.8;
        }
        const dx = column.x - pointer.x, dy = column.y - pointer.y;
        const glow = near * Math.exp(-(dx * dx + dy * dy) / 22000);
        ctx.font = `${Math.round(size)}px "JetBrains Mono", Consolas, monospace`;
        // O caractere anterior vira rastro na cor do módulo; a cabeça fica clara.
        ctx.globalAlpha = alphas[column.layer] * 0.85;
        ctx.fillStyle = color;
        ctx.fillText(glyph(), column.x, column.y - size);
        ctx.globalAlpha = Math.min(1, alphas[column.layer] + glow);
        ctx.fillStyle = glow > 0.25 ? '#FFFFFF' : head;
        ctx.fillText(glyph(), column.x, column.y);
      }
      ctx.globalAlpha = 1;
    };

    // Movimento reduzido: um quadro com a chuva já espalhada.
    const warmUp = () => { for (let i = 0; i < 90; i++) step(1 / 30); };

    const tick = (now: number) => {
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(delta);
      raf = requestAnimationFrame(tick);
    };
    const still = () => reduce.matches || document.documentElement.dataset.fieldMotion === 'off' || latest.current.speed === 0;
    const start = () => {
      if (running || document.hidden || still()) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const refresh = () => { stop(); start(); };
    const move = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.inside = event.pointerType === 'mouse' || event.pointerType === 'pen';
    };

    const observer = new ResizeObserver(() => build());
    observer.observe(element);
    build();
    window.addEventListener('pointermove', move, { passive: true });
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
      document.removeEventListener('visibilitychange', refresh);
      reduce.removeEventListener('change', refresh);
    };
  }, [layers, density, fontSize]);

  return (
    <div className={`bg-layer ${props.className ?? ''}`} aria-hidden="true"
      style={{ background: props.backgroundColor ?? '#0B0D14', ...props.style }}>
      <canvas ref={canvas} />
    </div>
  );
}
