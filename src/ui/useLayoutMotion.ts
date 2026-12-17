import { useLayoutEffect } from 'react';

// The sticky navigation stays in place as the content beneath it moves.
export function useLayoutMotion(page: number) {
  useLayoutEffect(() => {
    const nav = document.querySelector<HTMLElement>('.topbar nav')!;
    const active = nav.querySelector<HTMLElement>('[aria-current=page]')!;
    const align = () => {
      nav.style.setProperty('--tab-left', active.offsetLeft + 'px');
      nav.style.setProperty('--tab-width', active.offsetWidth + 'px');
    };
    align();
    const resize = new ResizeObserver(align);
    resize.observe(nav);
    resize.observe(active);
    return () => resize.disconnect();
  }, [page]);

  useLayoutEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || !Element.prototype.animate) return;
    const sign = document.documentElement.dataset.direction === 'back' ? -1 : 1;
    const content = document.querySelector<HTMLElement>(
      'main .page:not([hidden])',
    )!;
    const animations = new Set<Animation>();
    const start = performance.now();
    const ease = 'cubic-bezier(.17,.88,.23,1)';
    function play(
      el: Element,
      frames: Keyframe[],
      delay: number,
      duration: number,
    ) {
      const animation = el.animate(frames, {
        duration,
        delay,
        easing: ease,
        fill: 'backwards',
      });
      animations.add(animation);
      animation.onfinish = () => animations.delete(animation);
    }
    const track = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (sign < 0) visible.reverse();
        const entering = performance.now() - start < 160;
        visible.forEach(({ target }, i) => {
          track.unobserve(target);
          const row = target.matches('tr');
          const delay = (entering ? 260 : 0) + Math.min(i, 6) * (row ? 37 : 58);
          if (target.matches('.usage-track > div')) {
            play(target, [{ scale: '0 1' }, { scale: '1 1' }], delay, 720);
          } else {
            const y = sign * (entering ? 46 : 25);
            const origin = row
              ? 'translateX(' + sign * 32 + 'px)'
              : 'perspective(900px) translateY(' +
                y +
                'px) rotateX(' +
                sign * 6 +
                'deg) scale(.96)';
            play(
              target,
              [
                { opacity: 0, transform: origin },
                { opacity: 1, transform: 'none' },
              ],
              delay,
              row ? 480 : 660,
            );
          }
        });
      },
      { rootMargin: '0px 0px 24px' },
    );
    // Only animate cards as they come into view. Long catalogs stay cheap.
    content
      .querySelectorAll(
        [
          '.scene-list > article',
          '.devices > .device',
          '.scenes > button',
          '.policy',
          '.usage-track > div',
          'tbody tr',
          '.grid > .rounded-xl',
          '.space-y-3 > .rounded-xl',
          'form > .grid > :is(input, select, button)',
        ].join(','),
      )
      .forEach((el) => track.observe(el));

    const panels = content.querySelectorAll(
      ':scope > .space-y-6 > *, :scope > .tour, :scope > .quick, .energy-section',
    );
    panels.forEach((panel, i) => {
      const delay = 105 + Math.min(i, 4) * 65;
      play(
        panel,
        [
          {
            opacity: 0,
            transform: 'translateY(' + sign * 84 + 'px) scale(.967)',
          },
          { opacity: 1, transform: 'none' },
        ],
        delay,
        675,
      );
    });
    const stop = () => {
      track.disconnect();
      animations.forEach((animation) => animation.cancel());
      animations.clear();
    };
    motion.addEventListener('change', stop);
    return () => {
      motion.removeEventListener('change', stop);
      stop();
    };
  }, [page]);
}
