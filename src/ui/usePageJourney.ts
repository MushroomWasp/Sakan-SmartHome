import { useLayoutMotion } from './useLayoutMotion';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

type TransitionDocument = {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

// Only a fresh gesture at a page boundary advances the tour. Let nested lists,
// dialogs, the appliance viewer and controls consume their own input first.
function ignoreTarget(target: EventTarget | null) {
  if (document.querySelector('dialog[open], nav.shown')) return true;
  if (!(target instanceof Element)) return true;
  if (
    target.closest(
      'header, input, select, textarea, [contenteditable], .trace, [role=dialog]',
    )
  )
    return true;
  for (
    let el: Element | null = target;
    el && el !== document.body;
    el = el.parentElement
  ) {
    if (
      el.scrollHeight > el.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(el).overflowY)
    )
      return true;
  }
  return false;
}
function atEdge(direction: number) {
  return direction > 0
    ? window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2
    : window.scrollY <= 1;
}

export function usePageJourney(count: number) {
  const [page, setPage] = useState(0);
  useLayoutMotion(page);
  const [menu, open] = useState(false);
  const [log, toggle] = useState(false);
  const [visited, remember] = useState([0]);
  const lock = useRef(0);
  function visit(next: number, viaScroll = false) {
    if (next < 0 || next >= count) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (next === page) {
      open(false);
      window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
      return;
    }
    document.documentElement.dataset.direction =
      next > page ? 'forward' : 'back';
    lock.current = performance.now() + 950;
    const update = () => {
      flushSync(() => {
        setPage(next);
        remember((old) => (old.includes(next) ? old : [...old, next]));
        open(false);
        toggle(false);
      });
      const top =
        viaScroll && next < page ? document.documentElement.scrollHeight : 0;
      window.scrollTo({ top, behavior: 'instant' });
      if (!viaScroll || next > page)
        document
          .querySelector<HTMLElement>('main h1')
          ?.focus({ preventScroll: true });
    };
    const doc = document as TransitionDocument;
    if (!reduced && doc.startViewTransition) doc.startViewTransition(update);
    else update();
  }
  const navigate = useRef(visit);
  navigate.current = visit;
  useEffect(() => {
    let direction = 0,
      last = -Infinity,
      accumulated = 0,
      startedAtEdge = false;
    function wheel(e: WheelEvent) {
      const now = performance.now(),
        sign = Math.sign(e.deltaY);
      const fresh = now - last > 155 || direction !== sign;
      last = now;
      direction = sign;
      if (fresh) {
        accumulated = 0;
        startedAtEdge = atEdge(sign) && now > lock.current;
      }
      if (
        e.defaultPrevented ||
        !sign ||
        e.ctrlKey ||
        e.metaKey ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
        ignoreTarget(e.target)
      ) {
        startedAtEdge = false;
        return;
      }
      if (!atEdge(sign) || now < lock.current) return;
      // Mouse wheels can emit distinct notches with almost no pause. Ignore
      // small inertial trackpad deltas left over from scrolling the document.
      if (!startedAtEdge && e.deltaMode === 0 && Math.abs(e.deltaY) < 90)
        return;
      accumulated += Math.abs(e.deltaY) * (e.deltaMode === 0 ? 1 : 36);
      if (accumulated < 65) return;
      startedAtEdge = false;
      navigate.current(page + sign, true);
    }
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
    window.addEventListener('wheel', wheel, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('wheel', wheel);
    };
  }, [page]);
  return { page, menu, open, log, toggle, visit, visited };
}
