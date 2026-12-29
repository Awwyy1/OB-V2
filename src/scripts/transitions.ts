import { applyFilter } from './filter';
import { canMove } from './motion';

/**
 * Names one photograph on both pages so the browser can move it between them.
 * Only the chosen photo is named: any other named photo would be lifted
 * above the page and fade on its own.
 */
type Prepare = Event & { from: URL; to: URL; direction: string };
type Swap = Event & { to: URL; newDocument: Document; viewTransition: ViewTransition };

const projectOf = (url: URL) => url.pathname.match(/\/work[/-]([\w-]+?)(?:\.html)?$/)?.[1];
const photoOf = (doc: Document, id?: string) => (id ? doc.querySelector<HTMLElement>(`[data-photo="${id}"]`) : null);
const inView = (el: HTMLElement) => {
  const box = el.getBoundingClientRect();
  return box.bottom > 0 && box.top < innerHeight;
};

let id: string | undefined;
let cameFromList = false;

document.addEventListener('astro:before-preparation', (event) => {
  const { from, to, direction } = event as Prepare;
  id = direction === 'back' ? (projectOf(from) ?? projectOf(to)) : (projectOf(to) ?? projectOf(from));
  cameFromList = !projectOf(from);
  const photo = photoOf(document, id);
  if (photo && inView(photo)) photo.style.viewTransitionName = 'photo';
  else id = undefined;
});

document.addEventListener('astro:before-swap', (event) => {
  const { to, newDocument, viewTransition } = event as Swap;
  const photo = photoOf(newDocument, id);
  if (photo) photo.style.viewTransitionName = 'photo';
  const root = newDocument.documentElement;
  const fromMenu = document.documentElement.classList.contains('menu-open');
  root.dataset.move = !photo ? (fromMenu ? 'sash' : 'wipe') : photo.matches('.project-photo') ? 'grow' : 'shrink';
  // The first screen is taller with motion on, so this must be set before scroll is restored.
  if (canMove()) root.classList.add('motion');
  // The same is true of a filtered wall.
  applyFilter(newDocument, to.searchParams);
  viewTransition.finished.finally(() => {
    document.querySelectorAll<HTMLElement>('[data-photo]').forEach((el) => (el.style.viewTransitionName = ''));
  });
});

// "Back to our work" plays the same movement in reverse when the list is one step behind.
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest?.('[data-back]');
  if (!link || !cameFromList || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  event.stopPropagation();
  history.back();
}, true);
