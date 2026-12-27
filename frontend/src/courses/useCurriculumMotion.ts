import { useLayoutEffect, useRef, useState } from 'react';

type RollState = 'waiting' | 'rolling' | 'settled';
const visibilityThreshold = .24;
const rollDeadline = 720;

export function useCurriculumMotion() {
  const listRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<(index: number) => void>(() => {});
  const [expanded, setExpanded] = useState(-1);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const rows = Array.from(list.querySelectorAll<HTMLElement>('.curriculum-row'));
    const headers = rows.map(row => row.querySelector<HTMLElement>('.curriculum-summary')!);
    const details = rows.map(row => row.querySelector<HTMLElement>('.curriculum-detail-content')!);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const states: RollState[] = rows.map(() => 'waiting');
    const deadlines = new Map<number, number>();
    let frame = 0;
    let needsMeasurement = true;
    let start = 0;
    let height = 0;
    let extra = 0;
    let bounds: Array<{ top: number; height: number }> = [];
    let active = -1;
    let manual = false;

    const select = (index: number) => {
      if (index !== active) {
        active = index;
        setExpanded(index);
      }
    };

    const measure = () => {
      needsMeasurement = false;
      start = list.getBoundingClientRect().top + window.scrollY;
      height = 0;
      bounds = headers.map(header => {
        const box = { top: start + height, height: header.getBoundingClientRect().height };
        height += box.height;
        return box;
      });
      extra = Math.max(...details.map(detail => detail.getBoundingClientRect().height));
      list.style.setProperty('--curriculum-expansion', `${extra}px`);
    };

    const settle = (index: number) => {
      if (states[index] === 'settled') return;
      states[index] = 'settled';
      rows[index].dataset.roll = 'settled';
      observer?.unobserve(headers[index]);
      clearTimeout(deadlines.get(index));
      deadlines.delete(index);
      schedule();
    };

    const begin = (index: number) => {
      if (states[index] !== 'waiting') return;
      if (reduced.matches) {
        settle(index);
        return;
      }
      states[index] = 'rolling';
      rows[index].dataset.roll = 'rolling';
      // Animationend is the normal handoff. The deadline covers interrupted CSS animation.
      deadlines.set(index, window.setTimeout(() => settle(index), rollDeadline));
      schedule();
    };

    const update = () => {
      frame = 0;
      if (needsMeasurement) measure();
      const top = window.scrollY;
      const bottom = top + window.innerHeight;
      const readingLine = top + window.innerHeight * .63;
      if (bottom <= start || top >= start + height + extra) manual = false;
      let nearest = -1;
      let nearestDistance = Infinity;

      bounds.forEach((box, index) => {
        // The maximum expansion above a row is shared by the whole list.
        if (box.top + box.height + extra <= top) settle(index);
        if (states[index] === 'waiting') return;
        const overlap = Math.min(bottom, box.top + box.height) - Math.max(top, box.top);
        if (overlap < box.height * visibilityThreshold) return;
        const distance = Math.abs(box.top + box.height / 2 - readingLine);
        if (distance < nearestDistance) {
          nearest = index;
          nearestDistance = distance;
        }
      });

      // Choose from collapsed row positions, so an expanding row cannot move its own trigger.
      if (!manual && nearest >= 0 && states[nearest] === 'settled') select(nearest);
    };

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    const invalidate = () => {
      needsMeasurement = true;
      schedule();
    };

    const restorationKey = 'ai-buddy:curriculum-scroll';
    // React mounts the section after the initial document is available for browser scroll restoration.
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    let restoreFrame = 0;
    const rememberPosition = () => {
      try {
        const box = list.getBoundingClientRect();
        if (box.top < innerHeight && box.bottom > 0) sessionStorage.setItem(restorationKey, String(-box.top));
        else sessionStorage.removeItem(restorationKey);
      } catch { /* Browser storage may be unavailable. */ }
    };
    const restorePosition = () => {
      if (navigation?.type !== 'reload') return;
      try {
        const saved = sessionStorage.getItem(restorationKey);
        if (saved === null || !Number.isFinite(Number(saved))) return;
        restoreFrame = requestAnimationFrame(() => {
          try { sessionStorage.removeItem(restorationKey); } catch { /* Browser storage may be unavailable. */ }
          const box = list.getBoundingClientRect();
          if (Math.abs(-box.top - Number(saved)) > 2) {
            window.scrollTo({ top: window.scrollY + box.top + Number(saved), behavior: 'instant' });
          }
          invalidate();
        });
      } catch { /* Browser storage may be unavailable. */ }
    };

    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= visibilityThreshold) begin(headers.indexOf(entry.target as HTMLElement));
      }
    }, { threshold: visibilityThreshold }) : undefined;

    const onRollEnd = (event: AnimationEvent) => {
      const track = event.target;
      if (event.animationName === 'curriculum-digit-roll' && track instanceof HTMLElement &&
          track.matches('.curriculum-digit:nth-child(2) > .curriculum-digit-track')) {
        const index = rows.indexOf(track.closest('.curriculum-row')!);
        if (index !== -1) settle(index);
      }
    };

    const onMotionChange = () => {
      if (reduced.matches) rows.forEach((_, index) => settle(index));
      schedule();
    };

    toggleRef.current = index => {
      manual = true;
      begin(index);
      select(active === index ? -1 : index);
    };

    measure();
    rows.forEach((row, index) => {
      if (!observer || reduced.matches || bounds[index].top + bounds[index].height <= window.scrollY) settle(index);
      else {
        row.dataset.roll = 'waiting';
        observer.observe(headers[index]);
      }
    });

    const resize = new ResizeObserver(invalidate);
    for (const element of [...headers, ...details]) resize.observe(element);
    const precedingSection = list.closest('.program-editorial')?.previousElementSibling;
    if (precedingSection) resize.observe(precedingSection);
    list.addEventListener('animationend', onRollEnd);
    document.fonts.addEventListener('loadingdone', invalidate);
    window.addEventListener('resize', invalidate);
    window.addEventListener('pageshow', invalidate);
    window.addEventListener('pagehide', rememberPosition);
    restorePosition();
    window.addEventListener('scroll', schedule, { passive: true });
    reduced.addEventListener('change', onMotionChange);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      deadlines.forEach(deadline => clearTimeout(deadline));
      observer?.disconnect();
      resize.disconnect();
      list.removeEventListener('animationend', onRollEnd);
      document.fonts.removeEventListener('loadingdone', invalidate);
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('pageshow', invalidate);
      window.removeEventListener('pagehide', rememberPosition);
      cancelAnimationFrame(restoreFrame);
      window.removeEventListener('scroll', schedule);
      reduced.removeEventListener('change', onMotionChange);
      toggleRef.current = () => {};
    };
  }, []);

  return { listRef, expanded, toggle: (index: number) => toggleRef.current(index) };
}
