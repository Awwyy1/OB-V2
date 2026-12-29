import { arrange, postSlot } from '../lib/wall';
import { EASE, canMove, onPage } from './motion';

const KEY = 'show';

/** Shows one kind of item and hangs the rest of the wall again. Also runs on a page before it appears. */
export function applyFilter(doc: Document, query: URLSearchParams) {
  const wall = doc.querySelector<HTMLElement>('[data-wall]');
  if (!wall) return;
  const buttons = [...wall.querySelectorAll<HTMLButtonElement>('[data-kind]')];
  const asked = query.get(KEY) ?? '';
  const kind = buttons.some((button) => button.dataset.kind === asked) ? asked : '';
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.kind === kind));

  const items = [...wall.querySelectorAll<HTMLElement>('[data-of]')];
  for (const item of items) item.hidden = Boolean(kind) && item.dataset.of !== kind;
  const shown = items.filter((item) => !item.hidden);
  const photos = shown.every((item) => item.dataset.landscape);
  const slots = photos ? arrange(shown.map((item) => item.dataset.landscape === 'true')) : shown.map((_, i) => postSlot(i));
  shown.forEach((item, i) => {
    item.dataset.slot = slots[i];
    if (slots[i] === 'wide' || slots[i] === 'lead') item.querySelector('img')?.setAttribute('sizes', '100vw');
  });
  wall.dataset.first = slots[0] ?? '';
  return shown.length;
}

applyFilter(document, new URLSearchParams(location.search));

onPage((signal) => {
  const wall = document.querySelector<HTMLElement>('[data-wall]');
  const filter = wall?.querySelector<HTMLElement>('[data-filter]');
  if (!wall || !filter) return;
  const status = wall.querySelector<HTMLElement>('[data-filter-status]')!;
  let turn = 0;

  // Photos in view close like windows, the wall is hung again, and the new ones open.
  const inView = () => [...wall.querySelectorAll<HTMLElement>('[data-of]:not([hidden]) .photo')].filter((photo) => {
    const box = photo.getBoundingClientRect();
    return box.bottom > 0 && box.top < innerHeight;
  });
  const move = (frames: Keyframe[], duration: number) =>
    Promise.allSettled(inView().map((photo) => photo.animate(frames, { duration, easing: EASE, fill: 'forwards' }).finished));
  const clear = () => wall.querySelectorAll<HTMLElement>('.photo').forEach((photo) => photo.getAnimations().forEach((animation) => animation.cancel()));

  filter.addEventListener('click', async (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-kind]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const mine = (turn += 1);
    const kind = button.dataset.kind!;
    const url = new URL(location.href);
    if (kind) url.searchParams.set(KEY, kind);
    else url.searchParams.delete(KEY);
    // The page change code keeps the scroll position in this state, so it is passed on.
    history.replaceState(history.state, '', url);
    for (const other of filter.querySelectorAll('[data-kind]')) other.setAttribute('aria-pressed', String(other === button));
    if (canMove()) await move([{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 100% 0)' }], 320);
    if (mine !== turn || signal.aborted) return;
    clear();
    const count = applyFilter(document, url.searchParams);
    status.textContent = `${button.textContent}: ${count} shown.`;
    if (canMove()) {
      await move([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0)' }], 620);
      if (mine === turn) clear();
    }
  }, { signal });
});
