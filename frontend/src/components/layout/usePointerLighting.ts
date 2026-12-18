import { useEffect, type RefObject } from 'react';
import { type NavigationTab } from './navigation';

export function usePointerLighting(
  ref: RefObject<HTMLDivElement>,
  sidebar: RefObject<HTMLElement>,
  view: NavigationTab,
  suspended: boolean,
) {
  useEffect(() => {
    const workspace = ref.current;
    const rail = sidebar.current;
    if (!workspace || !rail || suspended) return;
    const motion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    let card: HTMLElement | null = null;
    let icon: SVGSVGElement | null = null;
    let point: { x: number; y: number; target: Element } | null = null;

    const reset = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      point = null;
      card?.removeAttribute('data-deck-lit');
      card = null;
      icon?.style.removeProperty('translate');
      icon = null;
      workspace.removeAttribute('data-deck-pointer');
      workspace.style.removeProperty('--pointer-x');
      workspace.style.removeProperty('--pointer-y');
      workspace.style.removeProperty('--dots-x');
      workspace.style.removeProperty('--dots-y');
    };

    const update = () => {
      frame = 0;
      if (!point) return;

      const { x, y, target } = point;
      const button = target.closest('button');
      const nextIcon = rail.contains(button) ? button?.querySelector('svg') ?? null : null;
      if (icon !== nextIcon) icon?.style.removeProperty('translate');
      icon = nextIcon;
      if (icon && button) {
        const bounds = button.getBoundingClientRect();
        const dx = x - bounds.left - 17;
        const dy = y - bounds.top - bounds.height / 2;
        const scale = Math.min(.14, 4 / (Math.hypot(dx, dy) || 1));
        icon.style.translate = `${dx * scale}px ${dy * scale}px`;
      }

      if (!workspace.contains(target)) return;
      const bounds = workspace.getBoundingClientRect();
      const localX = x - bounds.left;
      const localY = y - bounds.top;
      const nextCard = target.closest<HTMLElement>('.nexoos-card, .life-dashboard-overview');
      const rect = nextCard?.getBoundingClientRect();
      if (card !== nextCard) card?.removeAttribute('data-deck-lit');
      card = nextCard;
      workspace.style.setProperty('--pointer-x', `${localX}px`);
      workspace.style.setProperty('--pointer-y', `${localY}px`);
      workspace.style.setProperty('--dots-x', `${(localX / (bounds.width || 1) - .5) * 12}px`);
      workspace.style.setProperty('--dots-y', `${(localY / (bounds.height || 1) - .5) * 12}px`);
      workspace.setAttribute('data-deck-pointer', '');
      if (card && rect) {
        card.style.setProperty('--card-x', `${x - rect.left}px`);
        card.style.setProperty('--card-y', `${y - rect.top}px`);
        card.setAttribute('data-deck-lit', '');
      }
    };

    const move = ({ target, pointerType, clientX: x, clientY: y }: PointerEvent) => {
      if (!motion.matches || pointerType !== 'mouse' || !(target instanceof Element)) return;
      if (target.closest('[role="dialog"]') || workspace.querySelector('[aria-modal="true"]')) {
        reset();
        return;
      }
      point = { x, y, target };
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    for (const region of [workspace, rail]) {
      region.addEventListener('pointermove', move, { passive: true });
      region.addEventListener('pointerleave', reset);
      region.addEventListener('scroll', reset, { capture: true, passive: true });
    }
    window.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
    return () => {
      reset();
      for (const region of [workspace, rail]) {
        region.removeEventListener('pointermove', move);
        region.removeEventListener('pointerleave', reset);
        region.removeEventListener('scroll', reset, true);
      }
      window.removeEventListener('blur', reset);
      motion.removeEventListener('change', reset);
    };
  }, [ref, sidebar, view, suspended]);
}
