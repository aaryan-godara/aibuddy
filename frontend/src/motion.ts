import { flushSync } from 'react-dom';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const all = (selector: string, scope: ParentNode = document) =>
  Array.from(scope.querySelectorAll<HTMLElement>(selector));

let active: ViewTransition | undefined;
function sweep(back: boolean) {
  root.classList.remove('sweep', 'reverse');
  if (reduce.matches) return;
  root.classList.toggle('reverse', back);
  root.classList.add('sweep');
}
export function changePage(commit: () => void, changed: boolean, back = false) {
  active?.skipTransition();
  clearSweep();
  if (!changed || reduce.matches) return commit();
  if (!document.startViewTransition) {
    commit();
    sweep(back);
    return;
  }
  active = document.startViewTransition(() => {
    flushSync(commit);
    sweep(back);
  });
  void active.ready.catch(() => {});
  const current = active;
  void current.finished.finally(() => { if (active === current) { active = undefined; clearSweep(); } });
}
function clearSweep() {
  root.classList.remove('sweep', 'reverse');
}
function onEnd(event: AnimationEvent) {
  if (event.animationName === 'sweep') clearSweep();
}
root.addEventListener('animationend', onEnd);
reduce.addEventListener('change', clearSweep);

// The site intentionally sends no referrer. Pass only a direction across
// full document navigations, without persisting paths or sign-in parameters.
type Destination = { url: string; index: number };
type Swap = Event & { activation?: { navigationType: string; from?: Destination; entry: Destination }; viewTransition?: ViewTransition };
const directionKey = 'ridge-navigation';
let submission = false;
function submitting(event: SubmitEvent) { submission = !event.defaultPrevented; }
function leaving(event: Swap) {
  const next = event.activation?.entry;
  const from = event.activation?.from;
  const target = next?.url && new URL(next.url);
  if (!target || target.origin !== location.origin || target.pathname === location.pathname ||
      target.hash || submission || reduce.matches || event.activation?.navigationType === 'reload') {
    event.viewTransition?.skipTransition();
  } else {
    const back = next.index >= 0 && from && next.index < from.index;
    try { sessionStorage.setItem(directionKey, back ? 'back' : 'forward'); } catch { /* Optional effect. */ }
  }
  submission = false;
  clearSweep();
}
function reveal(event?: Swap) {
  try {
    const direction = sessionStorage.getItem(directionKey);
    sessionStorage.removeItem(directionKey);
    if (direction && !reduce.matches) sweep(direction === 'back');
    else if (!root.classList.contains('sweep')) event?.viewTransition?.skipTransition();
  } catch { event?.viewTransition?.skipTransition(); }
}
document.addEventListener('submit', submitting);
window.addEventListener('pageswap', leaving);
window.addEventListener('pagereveal', reveal);
reveal();

const watched = '.workspace-panel, .dashboard-summary, .course-card, .landing-questions details, .impact-row, fieldset, .page-heading';
const visible = new Set<HTMLElement>();
const measured = new Map<HTMLElement, { top: number; height: number }>();
let dirty = true;
let frame = 0;
let total = 1;
let hero: HTMLElement | null;
let focused: HTMLElement | undefined;

function queue() {
  if (!frame) frame = requestAnimationFrame(update);
}
function measure() { dirty = true; queue(); }
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const node = entry.target as HTMLElement;
    if (entry.isIntersecting) {
      visible.add(node);
      node.classList.add('entered');
    } else visible.delete(node);
    node.classList.toggle('on-screen', entry.isIntersecting);
  }
  measure();
});
const resize = new ResizeObserver(measure);
function register(node: HTMLElement, add: boolean) {
  for (const el of [...(node.matches(watched) ? [node] : []), ...all(watched, node)]) {
    if (add) {
      observer.observe(el);
      resize.observe(el);
    } else {
      observer.unobserve(el);
      resize.unobserve(el);
      visible.delete(el);
    }
  }
}
const mutations = new MutationObserver(records => {
  for (const record of records) {
    record.removedNodes.forEach(node => { if (node instanceof HTMLElement) register(node, false); });
    record.addedNodes.forEach(node => { if (node instanceof HTMLElement) register(node, true); });
  }
  measure();
});
function update() {
  frame = 0;
  const y = window.scrollY;
  const height = innerHeight;
  const stacked = innerWidth <= 760;
  const focus = y + height * (stacked ? .68 : .5);
  if (dirty) {
    dirty = false;
    total = Math.max(1, root.scrollHeight - height);
    hero = document.querySelector('.ridgeline-hero-image');
    measured.clear();
    for (const node of visible) {
      const rect = node.getBoundingClientRect();
      measured.set(node, { top: y + rect.top, height: rect.height });
    }
  }
  const paused = document.querySelector('input:focus,textarea:focus,select:focus,:focus-visible,dialog[open],details.workspace-menu[open],canvas:active') ||
    !window.getSelection()?.isCollapsed || Array.from(document.querySelectorAll('video')).some(video => !video.paused);
  root.style.setProperty('--read', String(clamp(y / total)));
  hero?.style.setProperty('--depth', clamp(y / height) * 36 + 'px');
  let nearest: HTMLElement | undefined;
  let distance = Infinity;
  for (const node of visible) {
    const rect = measured.get(node);
    if (!rect) continue;
    if (!paused && !node.matches('.page-heading')) {
      const d = Math.abs(rect.top + rect.height / 2 - focus);
      if (d < distance) { distance = d; nearest = node; }
    }
  }
  if (!paused && focused !== nearest) {
    focused?.classList.remove('in-focus');
    nearest?.classList.add('in-focus');
    focused = nearest;
  }
}

const app = document.getElementById('root')!;
register(app, true);
resize.observe(app);
mutations.observe(app, { childList: true, subtree: true });
window.addEventListener('scroll', queue, { passive: true });
window.addEventListener('resize', measure);
window.addEventListener('pageshow', measure);
document.addEventListener('visibilitychange', measure);
document.fonts.ready.then(measure);
if (import.meta.hot) import.meta.hot.dispose(() => {
  document.removeEventListener('submit', submitting);
  root.removeEventListener('animationend', onEnd);
  reduce.removeEventListener('change', clearSweep);
  window.removeEventListener('pageswap', leaving);
  window.removeEventListener('pagereveal', reveal);
  mutations.disconnect();
  observer.disconnect();
  resize.disconnect();
  window.removeEventListener('scroll', queue);
  window.removeEventListener('resize', measure);
  window.removeEventListener('pageshow', measure);
  document.removeEventListener('visibilitychange', measure);
  cancelAnimationFrame(frame);
});
