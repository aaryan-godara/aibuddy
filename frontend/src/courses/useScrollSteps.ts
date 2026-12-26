import { useEffect, useRef, useState } from 'react';

// A sticky panel travels within its parent. Stacked cards instead advance
// as their content passes the middle of the viewport.
export function useScrollSteps(count: number) {
  const panel = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [manual, setManual] = useState<number>();
  const selectionY = useRef(0);

  function select(index?: number) {
    selectionY.current = window.scrollY;
    setManual(index);
  }

  useEffect(() => {
    const element = panel.current!;
    const track = element.parentElement!;
    let frame = 0;
    let previous = -1;

    function update() {
      frame = 0;
      const box = element.getBoundingClientRect();
      const overlap = Math.min(innerHeight, box.bottom) - Math.max(0, box.top);
      setVisible(overlap >= Math.min(innerHeight, box.height) * .6);
      if (overlap <= 0) {
        setManual(undefined);
        return;
      }
      const style = getComputedStyle(element);
      let progress: number;
      if (style.position === 'sticky') {
        const travel = track.offsetHeight - element.offsetHeight;
        progress = (parseFloat(style.top) - track.getBoundingClientRect().top) / Math.max(1, travel);
      } else {
        progress = (innerHeight / 2 - box.top) / box.height;
      }
      const next = Math.max(0, Math.min(count - 1, Math.floor(progress * count)));
      if (next !== previous) {
        previous = next;
        setStep(next);
        // A click, focus or hover may have arrived after the browser scrolled
        // this control into view, but before this frame measured that scroll.
        if (selectionY.current !== window.scrollY) setManual(undefined);
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    const resize = new ResizeObserver(schedule);
    resize.observe(track);
    resize.observe(element);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [count]);

  return { panel, selected: manual ?? step, select, visible };
}
