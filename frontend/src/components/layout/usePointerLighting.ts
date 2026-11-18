import { useEffect, type RefObject } from 'react';
import { type NavigationTab } from './navigation';

export function usePointerLighting(ref: RefObject<HTMLDivElement>, view: NavigationTab, suspended: boolean) {
  useEffect(() => {
    const workspace = ref.current;
    if (!workspace || suspended) return;

    const motion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const scroller = workspace.querySelector('.deck-content');
    let frame = 0;
    let card: HTMLElement | null = null;
    let point: { x: number; y: number; target: Element } | null = null;

    const clearCard = () => {
      card?.removeAttribute('data-deck-lit');
      card?.removeAttribute('data-deck-tilt');
      if (card) {
        for (const property of ['--card-x', '--card-y', '--tilt-x', '--tilt-y', '--tilt-angle']) {
          card.style.removeProperty(property);
        }
      }
      card = null;
    };

    const reset = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      point = null;
      clearCard();
      workspace.removeAttribute('data-deck-pointer');
      workspace.style.removeProperty('--pointer-x');
      workspace.style.removeProperty('--pointer-y');
    };

    const update = () => {
      frame = 0;
      if (!point) return;

      const { x, y, target } = point;
      const bounds = workspace.getBoundingClientRect();
      const nextCard = target.closest<HTMLElement>('.nexoos-card');
      if (card !== nextCard) {
        clearCard();
        card = nextCard;
      }

      // Offset geometry stays stable while the visual card is tilted.
      const width = card?.offsetWidth ?? 0;
      const height = card?.offsetHeight ?? 0;
      const rect = card?.getBoundingClientRect();
      const highlight = card && (card.dataset.variant === 'raised' ||
        (view === 'dashboard' && card === scroller?.querySelector('.nexoos-card')));

      workspace.style.setProperty('--pointer-x', `${x - bounds.left}px`);
      workspace.style.setProperty('--pointer-y', `${y - bounds.top}px`);
      workspace.setAttribute('data-deck-pointer', '');
      if (!card || !rect || !width || !height) return;

      const localX = x - (rect.left + rect.width / 2);
      const localY = y - (rect.top + rect.height / 2);
      card.style.setProperty('--card-x', `${width / 2 + localX}px`);
      card.style.setProperty('--card-y', `${height / 2 + localY}px`);
      card.setAttribute('data-deck-lit', '');
      if (highlight) {
        // Limit the combined angular displacement to four degrees.
        const pitch = -localY / height * 8;
        const yaw = localX / width * 8;
        const magnitude = Math.hypot(pitch, yaw);
        const scale = magnitude > 4 ? 4 / magnitude : 1;
        card.style.setProperty('--tilt-x', String(pitch / (magnitude || 1)));
        card.style.setProperty('--tilt-y', String(yaw / (magnitude || 1)));
        card.style.setProperty('--tilt-angle', `${magnitude * scale}deg`);
        card.setAttribute('data-deck-tilt', '');
      }
    };

    const move = (event: PointerEvent) => {
      const target = event.target;
      if (!motion.matches || event.pointerType !== 'mouse' || !(target instanceof Element)) return;
      if (target.closest('[role="dialog"]')) {
        reset();
        return;
      }
      point = { x: event.clientX, y: event.clientY, target };
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    workspace.addEventListener('pointermove', move, { passive: true });
    workspace.addEventListener('pointerleave', reset);
    workspace.addEventListener('scroll', reset, { capture: true, passive: true });
    window.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
    return () => {
      reset();
      workspace.removeEventListener('pointermove', move);
      workspace.removeEventListener('pointerleave', reset);
      workspace.removeEventListener('scroll', reset, true);
      window.removeEventListener('blur', reset);
      motion.removeEventListener('change', reset);
    };
  }, [ref, view, suspended]);
}
