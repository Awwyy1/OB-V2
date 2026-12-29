/** Shared by every script: one easing and one way to start on each page. */
export const EASE = 'cubic-bezier(0.72, 0, 0.12, 1)';
export const canMove = () => matchMedia('(prefers-reduced-motion: no-preference)').matches;

/** Runs `setup` on first load and after each page change. The signal ends with the page. */
export function onPage(setup: (signal: AbortSignal) => void) {
  let page = new AbortController();
  setup(page.signal);
  document.addEventListener('astro:before-swap', () => page.abort());
  document.addEventListener('astro:after-swap', () => {
    page = new AbortController();
    setup(page.signal);
  });
}
