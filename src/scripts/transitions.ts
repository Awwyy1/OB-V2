import { applyFilter } from './filter';
import { canMove } from './motion';

/**
 * Names one photograph on both pages so the browser can move it between them.
 * Only the chosen photo is named: any other named photo would be lifted
 * above the page and fade on its own.
 */
type Prepare = Event & { from: URL; to: URL; direction: string; sourceElement?: Element };
type Swap = Event & { to: URL; newDocument: Document; viewTransition: ViewTransition };

const projectOf = (url: URL) => url.pathname.match(/\/work[/-]([\w-]+?)(?:\.html)?$/)?.[1];
const photoOf = (doc: Document, id?: string) => (id ? doc.querySelector<HTMLElement>(`[data-photo="${id}"]`) : null);
const inView = (el: HTMLElement) => {
  const box = el.getBoundingClientRect();
  return box.bottom > 0 && box.top < innerHeight;
};

// Between services the whole front wall stays in place and its windows open and close.
const serviceOf = (url: URL) => url.pathname.match(/\/services(?:[/-]([\w-]+?))?(?:\.html)?$/);
let facade: { from?: string; to?: string } | undefined;

function nameWindows(doc: Document, visible?: (el: HTMLElement) => boolean) {
  if (!facade) return false;
  const { from, to } = facade;
  // A phone stacks the windows, so only the chosen one can move without crossing the others.
  const narrow = matchMedia('(max-width: 700px)').matches;
  let named = false;
  for (const el of doc.querySelectorAll<HTMLElement>('[data-window]')) {
    const id = el.dataset.window!;
    if ((narrow && id !== (to ?? from)) || (visible && !visible(el))) continue;
    const opens = to ? id === to : id !== from;
    el.style.viewTransitionName = `window-${id}`;
    el.style.setProperty('view-transition-class', opens ? 'opens' : 'closes');
    el.closest('li')?.classList.add('is-open');
    named = true;
  }
  return named;
}

let id: string | undefined;
let previous: string | undefined;

document.addEventListener('astro:before-preparation', (event) => {
  const { from, to, direction, sourceElement } = event as Prepare;
  // On a slow connection the chosen link shows at once that it was pressed.
  document.querySelectorAll('[data-going]').forEach((link) => link.removeAttribute('data-going'));
  sourceElement?.closest('a')?.setAttribute('data-going', '');
  id = direction === 'back' ? (projectOf(from) ?? projectOf(to)) : (projectOf(to) ?? projectOf(from));
  // After the browser's own Back button, the page one step behind is not known.
  previous = direction === 'back' ? undefined : from.pathname;
  const photo = photoOf(document, id);
  if (photo && inView(photo)) photo.style.viewTransitionName = 'photo';
  else id = undefined;
  const [leaving, entering] = [serviceOf(from), serviceOf(to)];
  facade = leaving && entering && !document.documentElement.classList.contains('menu-open') ? { from: leaving[1], to: entering[1] } : undefined;
  if (facade && !nameWindows(document, inView)) facade = undefined;
});

document.addEventListener('astro:before-swap', (event) => {
  const { to, newDocument, viewTransition } = event as Swap;
  const photo = photoOf(newDocument, id);
  if (photo) photo.style.viewTransitionName = 'photo';
  const root = newDocument.documentElement;
  const fromMenu = document.documentElement.classList.contains('menu-open');
  const wall = nameWindows(newDocument);
  root.dataset.move = wall ? 'facade' : !photo ? (fromMenu ? 'sash' : 'wipe') : photo.matches('.project-photo') ? 'grow' : 'shrink';
  // The first screen is taller with motion on, so this must be set before scroll is restored.
  if (canMove()) root.classList.add('motion');
  // The same is true of a filtered wall.
  applyFilter(newDocument, to.searchParams);
  viewTransition.finished.finally(() => {
    document.querySelectorAll<HTMLElement>('[data-photo], [data-window]').forEach((el) => (el.style.viewTransitionName = ''));
  });
});

// A link back to a list plays the same movement in reverse when that list is one step behind,
// so the reader returns to the same place in it. Otherwise it opens the list as any link does.
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest?.<HTMLAnchorElement>('[data-back]');
  if (!link || link.pathname !== previous || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  event.stopPropagation();
  history.back();
}, true);
