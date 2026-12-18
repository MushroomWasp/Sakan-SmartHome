import { useLayoutMotion } from './useLayoutMotion';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

type TransitionDocument = {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

export function usePageJourney(count: number) {
  const [page, setPage] = useState(0);
  useLayoutMotion(page);
  const [menu, open] = useState(false);
  const [log, toggle] = useState(false);
  const [visited, remember] = useState([0]);
  function visit(next: number) {
    if (next < 0 || next >= count) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (next === page) {
      open(false);
      window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
      return;
    }
    document.documentElement.dataset.direction =
      next > page ? 'forward' : 'back';
    const update = () => {
      flushSync(() => {
        setPage(next);
        remember((old) => (old.includes(next) ? old : [...old, next]));
        open(false);
        toggle(false);
      });
      window.scrollTo({ top: 0, behavior: 'instant' });
      document
        .querySelector<HTMLElement>('main h1')
        ?.focus({ preventScroll: true });
    };
    const doc = document as TransitionDocument;
    if (!reduced && doc.startViewTransition) doc.startViewTransition(update);
    else update();
  }
  useEffect(() => {
    const progress = document.querySelector<HTMLElement>('.read-progress');
    function scroll() {
      const length = document.documentElement.scrollHeight - innerHeight;
      if (progress)
        progress.style.transform =
          'scaleX(' +
          (length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 1) +
          ')';
    }
    const resize = new ResizeObserver(scroll);
    resize.observe(document.body);
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', scroll);
    };
  }, [page]);
  return { page, menu, open, log, toggle, visit, visited };
}
