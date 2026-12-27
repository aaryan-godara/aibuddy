import { clamp, createHands, createPortrait, positionStudentLayer, studentMotion } from './student-motion-art';
import type { PhotoPosition } from './student-motion-art';

export function connectStudentMotion(
  image: HTMLImageElement,
  hands: HTMLCanvasElement,
  portrait: HTMLCanvasElement,
  reduced: MediaQueryList,
) {
  const handContext = hands.getContext('2d');
  const portraitContext = portrait.getContext('2d');
  if (!handContext || !portraitContext) return;

  let drawHands: ReturnType<typeof createHands> | undefined;
  let paintPortrait: ReturnType<typeof createPortrait> | undefined;
  let positioned = false;
  let available = true;
  let progress = 0;
  let frame = 0;
  let idle = 0;
  let typingUntil = 0;
  let nextPress = 0;
  let keystroke = 0;
  let lastBlink = -Infinity;
  let blinkStart = -Infinity;
  let blinkQueued = false;
  let poseDirty = false;
  let handsVisible = false;
  let portraitVisible = false;
  const pressStarts = new Float64Array(4).fill(-Infinity);
  const taps = new Float32Array(4);

  const enabled = () => available && positioned && !reduced.matches && !document.hidden;
  const active = () => progress > 0 && progress < 1;

  function clearHands() {
    if (!handsVisible) return;
    handContext!.clearRect(0, 0, hands.width, hands.height);
    handsVisible = false;
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    typingUntil = nextPress = 0;
    blinkStart = -Infinity;
    blinkQueued = false;
    pressStarts.fill(-Infinity);
    clearHands();
    if (portraitVisible) {
      portraitContext!.clearRect(0, 0, portrait.width, portrait.height);
      portraitVisible = false;
    }
  }

  function schedule() {
    if (!frame && enabled()) frame = requestAnimationFrame(paint);
  }

  function prepare() {
    if (idle) {
      cancelIdleCallback(idle);
      idle = 0;
    }
    if (!enabled() || !image.complete || !image.naturalWidth || (drawHands && paintPortrait)) return;
    try {
      drawHands = createHands(handContext!, image);
      paintPortrait = createPortrait(portraitContext!, image);
    } catch {
      available = false;
      stop();
    }
  }

  function paint(now: number) {
    frame = 0;
    if (!enabled() || !active()) return;
    if (!drawHands || !paintPortrait) prepare();
    if (!available || !drawHands || !paintPortrait) return;

    const typing = now <= typingUntil;
    if (typing && now >= nextPress) {
      const { keystrokes, intervalMs } = studentMotion;
      pressStarts[keystrokes[keystroke % keystrokes.length]] = now;
      nextPress = now + intervalMs[keystroke++ % intervalMs.length];
    }

    let pressing = false;
    for (let finger = 0; finger < taps.length; finger++) {
      const phase = clamp((now - pressStarts[finger]) / studentMotion.pressMs);
      taps[finger] = Math.sin(Math.PI * (phase < .62 ? .5 * phase / .62 : .5 + .5 * (phase - .62) / .38)) ** 2;
      pressing ||= phase < 1;
    }
    if (pressing) {
      drawHands(taps);
      handsVisible = true;
    } else {
      clearHands();
    }

    // Start the blink on its first paint so a delayed frame does not consume the blink.
    if (blinkQueued) {
      blinkQueued = false;
      blinkStart = now;
    }
    const phase = (now - blinkStart) / studentMotion.blinkMs;
    const blinkPending = Number.isFinite(blinkStart) && phase < 1;
    if (poseDirty || blinkPending || (portraitVisible && Number.isFinite(blinkStart))) {
      paintPortrait(progress, blinkPending && phase >= 0 ? Math.sin(Math.PI * phase) ** 2 : 0);
      portraitVisible = true;
      poseDirty = false;
      if (!blinkPending) blinkStart = -Infinity;
    }

    if (typing || pressing || blinkPending) schedule();
    else nextPress = 0;
  }

  function update(next: number, followingScroll: boolean) {
    const previous = progress;
    progress = next;
    if (!enabled() || !active()) {
      stop();
      return;
    }
    const now = performance.now();
    const crossed = studentMotion.blinkAt.some(threshold =>
      (previous < threshold && next >= threshold) || (previous > threshold && next <= threshold));
    if (followingScroll && crossed && now - lastBlink >= studentMotion.blinkGapMs) {
      lastBlink = now;
      blinkQueued = true;
    }
    poseDirty = true;
    schedule();
  }

  function layout(position: PhotoPosition | null) {
    positioned = position !== null;
    if (!position || reduced.matches) {
      stop();
      return;
    }
    positionStudentLayer(hands, studentMotion.hands, position);
    positionStudentLayer(portrait, studentMotion.portrait, position);
    if (enabled() && image.complete && !drawHands && !idle && typeof requestIdleCallback === 'function') {
      idle = requestIdleCallback(prepare);
    }
    if (active() && poseDirty) schedule();
  }

  function onScroll(rawProgress: number) {
    if (!enabled() || rawProgress <= 0 || rawProgress >= .95) return;
    typingUntil = performance.now() + studentMotion.lingerMs;
    schedule();
  }

  function onVisibility() {
    if (document.hidden) stop();
    else if (active()) {
      poseDirty = true;
      schedule();
    }
  }

  document.addEventListener('visibilitychange', onVisibility);
  return { layout, update, onScroll, destroy() {
    document.removeEventListener('visibilitychange', onVisibility);
    if (idle) cancelIdleCallback(idle);
    stop();
  } };
}
