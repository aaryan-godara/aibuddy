import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';
import { connectStudentMotion } from './student-motion';

export const laptopScene = {
  imageWidth: 1859,
  imageHeight: 846,
  width: 317,
  height: 198,
  // The prototype screen's first, second and fourth corners, matched to the source photo.
  corners: [[822, 588.52], [1128.93, 595.57], [801.86, 780.22]],
  clip: 'polygon(0 0,100% 0,102% 99%,66% 99%,63% 96%,60% 94%,57% 95%,54% 92%,51% 91%,49% 92%,46% 95%,42% 94%,39% 95%,36% 98%,32% 99%,29% 96%,27% 94%,24% 94%,21% 91%,19% 89%,16% 88%,13% 86%,9% 86%,6% 87%,0 90%)',
  travel: '170svh',
  scrollSmoothingMs: 38,
  openingSmoothingMs: 70,
  openingEnd: .30,
  timelineEnd: .72,
  centerY: '46%',
  markWidths: [152, 17, 70, 17, 62],
  timings: {
    screen: [.028, .134],
    buddy: [.085, .215],
    iic: [.285, .407],
    iit: [.49, .62],
    firstCross: [.332, .402],
    secondCross: [.539, .62],
  },
} as const;

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function useLaptopScrollAnimation(
  storyRef: RefObject<HTMLDivElement | null>,
  imageRef: RefObject<HTMLImageElement | null>,
  screenRef: RefObject<HTMLDivElement | null>,
  handsRef: RefObject<HTMLCanvasElement | null>,
  portraitRef: RefObject<HTMLCanvasElement | null>,
) {
  useLayoutEffect(() => {
    const story = storyRef.current;
    const image = imageRef.current;
    const screen = screenRef.current;
    if (!story || !image || !screen) return;
    const hero = image.parentElement!;
    const stage = hero.parentElement!;
    const marks = Array.from(screen.children) as HTMLElement[];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const student = handsRef.current && portraitRef.current
      ? connectStudentMotion(image, handsRef.current, portraitRef.current, reduced)
      : undefined;
    const { corners, width, height, imageWidth, imageHeight, timings, markWidths } = laptopScene;
    let frame = 0;
    let start = 0;
    let distance = 1;
    let fitted = false;
    let last = -1;
    let lastFrameTime = 0;

    const progress = () => reduced.matches ? 1 : clamp((window.scrollY - start) / distance);

    function render(p: number, followingScroll = false) {
      if (p === last) return;
      last = p;
      const timeline = p * laptopScene.timelineEnd;
      const ease = ([from, to]: readonly [number, number]) => {
        const t = clamp((timeline - from) / (to - from));
        return t * t * (3 - 2 * t);
      };
      const first = ease(timings.buddy);
      const second = ease(timings.iic);
      const third = ease(timings.iit);
      const placements = [
        [158 - 64 * second - 33 * third, 130 + 22 * first - 54 * second - 19 * third, first, 0],
        [168 - 51 * third, 17, ease(timings.firstCross), 45 * (1 - second)],
        [228 - 65 * third, 70 - 16 * third, second, 0],
        [211, 17, ease(timings.secondCross), 45 * (1 - third)],
        [260, 62, third, 0],
      ];
      screen!.style.opacity = String(ease(timings.screen));
      marks.forEach((mark, index) => {
        const [x, size, opacity, angle] = placements[index];
        mark.style.opacity = String(opacity);
        mark.style.transform = `translate(${x}px, -50%) translateX(-50%) rotate(${angle}deg) scale(${size / markWidths[index]})`;
      });
      student?.update(p, followingScroll);
    }

    function tick(now: number) {
      frame = 0;
      if (!fitted) return;
      const target = progress();
      const elapsed = Math.max(0, now - lastFrameTime);
      lastFrameTime = now;
      // Settle small wheel steps over a few frames and finish before the hero releases.
      const settled = target === 1 || Math.abs(target - last) < .001;
      const opening = 1 - clamp(last / laptopScene.openingEnd);
      const smoothing = laptopScene.scrollSmoothingMs +
        (laptopScene.openingSmoothingMs - laptopScene.scrollSmoothingMs) * opening;
      const step = opening > 0 ? Math.min(elapsed, 32) : elapsed;
      const weight = 1 - Math.exp(-step / smoothing);
      render(settled ? target : last + (target - last) * weight, true);
      if (!settled) frame = requestAnimationFrame(tick);
    }

    function schedule() {
      if (frame || !fitted || progress() === last) return;
      lastFrameTime = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function onScroll() {
      schedule();
      student?.onScroll(progress());
    }

    function measure() {
      const wasFitted = fitted;
      const photo = image!.getBoundingClientRect();
      const container = hero.getBoundingClientRect();
      const scale = Math.max(photo.width / imageWidth, photo.height / imageHeight);
      const [positionX, positionY] = getComputedStyle(image!).objectPosition.split(' ').map(value => parseFloat(value) / 100);
      const offsetX = photo.left - container.left + (photo.width - imageWidth * scale) * positionX;
      const offsetY = photo.top - container.top + (photo.height - imageHeight * scale) * positionY;
      const [[x, y], [rightX, rightY], [bottomX, bottomY]] = corners;
      const left = offsetX + x * scale;
      const top = offsetY + y * scale;
      const a = (rightX - x) * scale / width;
      const b = (rightY - y) * scale / width;
      const c = (bottomX - x) * scale / height;
      const d = (bottomY - y) * scale / height;

      fitted = scale > 0 && !(image!.complete && !image!.naturalWidth) &&
        left + c * height >= 0 && left + a * width <= container.width &&
        top >= 0 && top + b * width + d * height <= container.height;
      screen!.hidden = !fitted;
      story!.toggleAttribute('data-laptop-pin', fitted && !reduced.matches);
      student?.layout(fitted ? { scale, offsetX, offsetY } : null);
      if (!fitted) {
        cancelAnimationFrame(frame);
        frame = 0;
        return;
      }

      screen!.style.transform = `matrix(${a},${b},${c},${d},${left},${top})`;
      const stickyTop = Number.parseFloat(getComputedStyle(stage).top) || 0;
      const stageHeight = stage.offsetHeight;
      const nextStart = story!.getBoundingClientRect().top + window.scrollY - stickyTop;
      const nextDistance = Math.max(1, story!.offsetHeight - stageHeight);
      const rangeChanged = !wasFitted || nextStart !== start || nextDistance !== distance;
      start = nextStart;
      distance = nextDistance;
      if (rangeChanged || reduced.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        render(progress());
      } else {
        schedule();
      }
    }

    function followCampusAnchor() {
      if (location.hash !== '#collaboration' || !fitted || reduced.matches) return;
      const campus = stage.querySelector<HTMLElement>('#collaboration');
      if (!campus) return;
      // A fragment inside the pinned stage uses its released document position.
      const margin = parseFloat(getComputedStyle(campus).scrollMarginTop) || 0;
      const destination = start + distance + campus.offsetTop - margin;
      if (window.scrollY < destination) window.scrollTo({ top: destination, behavior: 'instant' });
    }

    function followKeyboardFocus(event: FocusEvent) {
      const target = event.target;
      if (!fitted || reduced.matches || window.scrollY >= start + distance ||
          !(target instanceof HTMLElement) || !target.closest('#collaboration') || !target.matches(':focus-visible')) return;
      const rect = target.getBoundingClientRect();
      if (rect.top >= 0 && rect.bottom <= innerHeight) return;
      const offset = rect.top - stage.getBoundingClientRect().top;
      window.scrollTo({ top: start + distance + Math.max(0, offset - innerHeight / 2), behavior: 'instant' });
    }

    story.style.setProperty('--laptop-travel', laptopScene.travel);
    const resize = new ResizeObserver(measure);
    resize.observe(image);
    resize.observe(stage);
    resize.observe(document.getElementById('root')!);
    reduced.addEventListener('change', measure);
    image.addEventListener('load', measure);
    image.addEventListener('error', measure);
    stage.addEventListener('focusin', followKeyboardFocus);
    window.addEventListener('resize', measure);
    window.addEventListener('pageshow', measure);
    window.addEventListener('hashchange', followCampusAnchor);
    window.addEventListener('scroll', onScroll, { passive: true });
    measure();
    followCampusAnchor();

    return () => {
      cancelAnimationFrame(frame);
      student?.destroy();
      resize.disconnect();
      reduced.removeEventListener('change', measure);
      image.removeEventListener('load', measure);
      image.removeEventListener('error', measure);
      stage.removeEventListener('focusin', followKeyboardFocus);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pageshow', measure);
      window.removeEventListener('hashchange', followCampusAnchor);
      window.removeEventListener('scroll', onScroll);
    };
  }, [storyRef, imageRef, screenRef, handsRef, portraitRef]);
}
