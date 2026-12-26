import { useCallback, useEffect, useRef, useState } from 'react';
import { brandTagline } from '../branding';

const title = 'AI BUDDY';
const glyphs = '01<>/#*+=:;·x%';

export function Wordmark() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const timer = useRef(0);
  const [text, setText] = useState(title);

  const replay = useCallback(() => {
    window.clearInterval(timer.current);
    const reduced = matchMedia('(prefers-reduced-motion:reduce)');
    if (reduced.matches) { setText(title); return; }
    const start = performance.now();
    timer.current = window.setInterval(() => {
      const elapsed = performance.now() - start;
      if (reduced.matches || elapsed >= 1850) {
        window.clearInterval(timer.current);
        setText(title);
        return;
      }
      setText(Array.from(title, (letter, index) => letter === ' ' || elapsed > 250 + index * 215 ?
        letter : glyphs[Math.floor(Math.random() * glyphs.length)]).join(''));
    }, 45);
  }, []);

  useEffect(() => {
    const surface = canvas.current!;
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion:reduce)');
    let points: { x: number; y: number; seed: number }[] = [];
    let frame = 0;
    let visible = false;
    let last = 0;

    function draw(time: number) {
      ctx!.clearRect(0, 0, surface.width, surface.height);
      ctx!.font = '9px monospace';
      for (const { x, y, seed } of points) {
        const wave = .5 + .5 * Math.sin(x / 45 + y / 35 - time / 450);
        ctx!.fillStyle = wave > .73 ? '#de3767' : '#ffe4ed';
        ctx!.globalAlpha = .25 + .6 * wave;
        ctx!.fillText(glyphs[Math.floor(seed + time / 470) % glyphs.length], x, y);
      }
    }
    function tick(time: number) {
      frame = 0;
      if (time - last > 65) { draw(time); last = time; }
      schedule();
    }
    function schedule() {
      if (!frame && visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
    }
    function resize() {
      surface.width = surface.clientWidth;
      surface.height = surface.clientHeight;
      if (!surface.width || !surface.height) return;
      ctx!.font = 'bold ' + Math.floor(Math.min(surface.height * .74, surface.width * .196)) + 'px monospace';
      ctx!.textAlign = 'center';
      ctx!.textBaseline = 'middle';
      ctx!.fillStyle = 'white';
      ctx!.globalAlpha = 1;
      ctx!.fillText(title, surface.width / 2, surface.height / 2, surface.width * .98);
      const mask = ctx!.getImageData(0, 0, surface.width, surface.height).data;
      points = [];
      const gap = surface.width < 550 ? 6 : 9;
      for (let y = 4; y < surface.height; y += gap) {
        for (let x = 4; x < surface.width; x += gap) {
          if (mask[(y * surface.width + x) * 4 + 3] > 110) points.push({ x, y, seed: Math.random() * 40 });
        }
      }
      ctx!.textAlign = 'left';
      draw(0);
    }
    const size = new ResizeObserver(resize);
    size.observe(surface);
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) { replay(); schedule(); }
    }, { threshold: .15 });
    observer.observe(surface);
    document.addEventListener('visibilitychange', schedule);
    reduced.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer.current);
      observer.disconnect();
      size.disconnect();
      document.removeEventListener('visibilitychange', schedule);
      reduced.removeEventListener('change', schedule);
    };
  }, [replay]);

  return <section className="abx ascii-sec" aria-label="AI Buddy"><div className="wrap">
    <div className="ascii-stage">
      <canvas ref={canvas} className="wordmark-art" aria-hidden="true" />
      <button type="button" className="scramble-title" aria-label="Replay AI Buddy wordmark animation"
        onClick={replay} onPointerEnter={replay} onFocus={replay}><span aria-hidden="true">{text}</span></button>
    </div>
    <p className="ascii-caption"><em>{brandTagline}</em></p>
  </div></section>;
}
