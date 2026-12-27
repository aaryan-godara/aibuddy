import { useCallback, useEffect, useRef, useState } from 'react';
import { brandTagline } from '../branding';

const title = 'AI BUDDY';
const letters = Array.from(title);
const scrambleGlyphs = '!<>-_\\/[]{}=+*^?#01';
const canvasGlyphs = '01<>/\\#*+=:;·x%';
const motionPreference = '(prefers-reduced-motion: reduce)';

export function Wordmark() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const timer = useRef(0);
  const [text, setText] = useState(title);

  const replay = useCallback(() => {
    window.clearInterval(timer.current);
    if (matchMedia(motionPreference).matches) {
      setText(title);
      return;
    }

    let frame = 0;
    const resolveAt = letters.map((_, index) => 8 + index * 6 + Math.floor(Math.random() * 8));
    const update = () => {
      const next = letters.map((letter, index) => {
        if (letter === ' ' || frame >= resolveAt[index]) return letter;
        return scrambleGlyphs[Math.floor(Math.random() * scrambleGlyphs.length)];
      }).join('');
      setText(next);
      if (next === title) window.clearInterval(timer.current);
      frame++;
    };

    update();
    timer.current = window.setInterval(update, 40);
  }, []);

  useEffect(() => {
    const trigger = section.current!;
    const surface = canvas.current!;
    const stage = surface.parentElement!;
    const ctx = surface.getContext('2d');
    const mask = document.createElement('canvas');
    const maskContext = mask.getContext('2d', { willReadFrequently: true });
    const reduced = matchMedia(motionPreference);
    let points: { x: number; y: number; seed: number; red: boolean }[] = [];
    let width = 0;
    let height = 0;
    let cell = 9;
    let pointerX = -Infinity;
    let pointerY = -Infinity;
    let frame = 0;
    let artVisible = false;
    let sectionVisible = false;
    let repeat = 0;
    let last = 0;
    let time = 0;

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      ctx.font = '700 ' + (cell + 1) + 'px "DM Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const { x, y, seed, red } of points) {
        const wave = .5 + .5 * Math.sin(x * .012 + y * .02 - time * 1.6);
        const boost = Math.max(0, 1 - Math.hypot(x - pointerX, y - pointerY) / 170);
        const jitter = boost * 7;
        ctx.fillStyle = boost > .18 || (red && wave > .66) ? '#ff3355' : '#fff';
        ctx.globalAlpha = Math.min(1, .52 + wave * .48 + boost * .5);
        const glyph = canvasGlyphs[Math.floor(seed + time * 2 + wave * 4) % canvasGlyphs.length];
        ctx.fillText(glyph, x + (Math.random() - .5) * jitter, y + (Math.random() - .5) * jitter);
      }
    }

    function tick(now: number) {
      frame = 0;
      if (now - last > 50) {
        time += .045;
        draw();
        last = now;
      }
      schedule();
    }

    function schedule() {
      if (!frame && artVisible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
    }

    function resize() {
      width = surface.clientWidth;
      height = surface.clientHeight;
      if (!ctx || !maskContext || !width || !height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      surface.width = width * dpr;
      surface.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = width < 560 ? 6 : 9;

      mask.width = width;
      mask.height = height;
      const size = Math.min(height * .72, width / 4.6);
      maskContext.font = '800 ' + size + 'px "Bricolage Grotesque", Arial, sans-serif';
      maskContext.textAlign = 'center';
      maskContext.textBaseline = 'middle';
      maskContext.fillText(title, width / 2, height / 2, width * .96);
      const pixels = maskContext.getImageData(0, 0, width, height).data;
      points = [];
      for (let y = 0; y < height; y += cell) {
        for (let x = 0; x < width; x += cell) {
          if (pixels[(y * width + x) * 4 + 3] > 120) {
            points.push({ x, y, seed: Math.random() * 100, red: x > width * .42 && Math.random() < .5 });
          }
        }
      }
      draw();
    }

    function updateRepeat() {
      window.clearInterval(repeat);
      if (sectionVisible && !document.hidden && !reduced.matches) {
        repeat = window.setInterval(replay, 9000);
      }
    }

    function updateMotion() {
      updateRepeat();
      if (reduced.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        replay();
        resetPointer();
        draw();
      } else {
        schedule();
      }
    }

    function movePointer(event: PointerEvent) {
      if (reduced.matches || event.pointerType === 'touch') return;
      const bounds = surface.getBoundingClientRect();
      pointerX = event.clientX - bounds.left;
      pointerY = event.clientY - bounds.top;
    }

    function resetPointer() {
      pointerX = -Infinity;
      pointerY = -Infinity;
    }

    const size = new ResizeObserver(resize);
    size.observe(surface);
    // Load the mask typeface even when the marquee has not requested it yet.
    void document.fonts.load('800 16px "Bricolage Grotesque"').then(() => {
      if (surface.isConnected) resize();
    }).catch(() => { /* The existing fallback mask remains usable. */ });

    const scrollTrigger = new IntersectionObserver(([entry]) => {
      const entered = entry.intersectionRatio >= .12;
      if (entered && !sectionVisible) replay();
      sectionVisible = entered;
      updateRepeat();
    }, { threshold: .12 });
    scrollTrigger.observe(trigger);

    const artObserver = new IntersectionObserver(([entry]) => {
      artVisible = entry.isIntersecting;
      schedule();
    });
    artObserver.observe(surface);

    stage.addEventListener('pointermove', movePointer);
    stage.addEventListener('pointerleave', resetPointer);
    document.addEventListener('visibilitychange', updateMotion);
    reduced.addEventListener('change', updateMotion);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer.current);
      window.clearInterval(repeat);
      scrollTrigger.disconnect();
      artObserver.disconnect();
      size.disconnect();
      stage.removeEventListener('pointermove', movePointer);
      stage.removeEventListener('pointerleave', resetPointer);
      document.removeEventListener('visibilitychange', updateMotion);
      reduced.removeEventListener('change', updateMotion);
    };
  }, [replay]);

  return <section ref={section} className="abx ascii-sec" aria-label="AI Buddy"><div className="wrap">
    <div className="ascii-stage">
      <canvas ref={canvas} className="wordmark-art" aria-hidden="true" />
      <button type="button" className="scramble-title" aria-label="Replay AI Buddy wordmark animation"
        onClick={replay} onMouseEnter={replay} onFocus={replay}>
        {letters.map((letter, index) => <span key={index} aria-hidden="true"
          className={'sc-char' + (letter === ' ' ? ' sc-space' : text[index] !== letter ? ' scrambling' : '')}>
          {text[index]}
        </span>)}
      </button>
    </div>
    <p className="ascii-caption"><em>{brandTagline}</em></p>
  </div></section>;
}
