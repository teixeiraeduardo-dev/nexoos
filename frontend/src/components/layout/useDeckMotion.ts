import { useEffect, useLayoutEffect, useRef, type MouseEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { modules, type NavigationTab } from './navigation';

const motionQuery = '(prefers-reduced-motion: no-preference)';
const ease = 'cubic-bezier(.22, 1, .36, 1)';

interface DeckTransition {
  finished: Promise<void>;
  skipTransition: () => void;
}

function moduleFor(tab: NavigationTab) {
  return modules.find(module => module.views.some(view => view.id === tab))?.id;
}

export function useDeckMotion(
  content: RefObject<HTMLElement | null>,
  wave: RefObject<HTMLDivElement | null>,
  currentTab: NavigationTab,
  onNavigate: (tab: NavigationTab, id?: number) => void,
) {
  const pending = useRef<(() => void) | undefined>(undefined);

  useEffect(() => () => pending.current?.(), []);

  useLayoutEffect(() => {
    const host = content.current;
    const motion = window.matchMedia(motionQuery);
    if (!host) return;

    host.scrollTop = 0;
    const seen = new WeakSet<Element>();
    const playing = new Set<Animation>();
    const selector = '.nexoos-card, ul > li, ol > li, tbody > tr, [data-deck-enter]';
    const animate = () => {
      let index = 0;
      const viewport = host.getBoundingClientRect();
      for (const item of host.querySelectorAll(selector)) {
        if (seen.has(item) || item.closest('[role="dialog"], .nexoos-markdown-body')) continue;
        seen.add(item);
        if (!motion.matches || index >= 12) continue;
        const bounds = item.getBoundingClientRect();
        if (!bounds.height || bounds.top >= viewport.bottom || bounds.bottom <= viewport.top) continue;
        const animation = item.animate(
          [{ opacity: .72, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 200, delay: index++ * 40, easing: ease, fill: 'backwards' },
        );
        playing.add(animation);
        void animation.finished.then(() => playing.delete(animation), () => playing.delete(animation));
      }
    };
    const observer = new MutationObserver(animate);
    observer.observe(host, { childList: true, subtree: true });
    const cancel = () => playing.forEach(animation => animation.cancel());
    motion.addEventListener('change', cancel);
    animate();
    return () => {
      observer.disconnect();
      cancel();
      motion.removeEventListener('change', cancel);
    };
  }, [content, currentTab]);

  return (tab: NavigationTab, id?: number, event?: MouseEvent<HTMLElement>) => {
    const interrupted = Boolean(pending.current);
    pending.current?.();
    const host = content.current;
    const ripple = wave.current;
    const motion = window.matchMedia(motionQuery);
    if (!host || !ripple || !motion.matches || interrupted || moduleFor(tab) === moduleFor(currentTab)) {
      onNavigate(tab, id);
      return;
    }

    const bounds = host.getBoundingClientRect();
    const trigger = event?.currentTarget.getBoundingClientRect();
    const x = (event?.detail ? event.clientX : trigger ? trigger.left + trigger.width / 2 : bounds.left + bounds.width / 2) - bounds.left;
    const y = (event?.detail ? event.clientY : trigger ? trigger.top + trigger.height / 2 : bounds.top + bounds.height / 2) - bounds.top;
    const radius = Math.hypot(Math.max(Math.abs(x), Math.abs(bounds.width - x)),
      Math.max(Math.abs(y), Math.abs(bounds.height - y)));
    Object.assign(ripple.style, { left: `${x}px`, top: `${y}px` });

    let transition: DeckTransition | undefined;
    let fallbackTimer: number | undefined;
    let accent: Animation | undefined;
    let active = true;
    let committed = false;
    const cleanup = () => {
      active = false;
      motion.removeEventListener('change', reduce);
      document.documentElement.classList.remove('deck-switching');
      transition?.skipTransition();
      window.clearTimeout(fallbackTimer);
      delete host.dataset.deckFallback;
      accent?.cancel();
      pending.current = undefined;
    };
    const reduce = () => {
      cleanup();
      if (!committed) onNavigate(tab, id);
    };
    const commit = () => {
      if (!active) return;
      committed = true;
      flushSync(() => onNavigate(tab, id));
      if (motion.matches) {
        accent = ripple.animate(
          [{ opacity: .85, visibility: 'visible', transform: 'scale(.05)' },
            { opacity: 0, visibility: 'visible', transform: `scale(${radius / 128})` }],
          { duration: 450, easing: ease },
        );
      }
    };

    pending.current = cleanup;
    motion.addEventListener('change', reduce);
    const start = (document as Document & {
      startViewTransition?: (update: () => void) => DeckTransition;
    }).startViewTransition;
    if (start && document.visibilityState === 'visible') {
      document.documentElement.classList.add('deck-switching');
      // Commit the workspace's transition name before the API captures it.
      void getComputedStyle(host).viewTransitionName;
      transition = start.call(document, commit);
      void transition.finished.then(
        () => { if (active) cleanup(); },
        () => { if (active) { if (!committed) commit(); cleanup(); } },
      );
    } else {
      host.dataset.deckFallback = 'out';
      fallbackTimer = window.setTimeout(() => {
        if (!active) return;
        commit();
        host.dataset.deckFallback = 'in';
        fallbackTimer = window.setTimeout(cleanup, 450);
      }, 90);
    }
  };
}
