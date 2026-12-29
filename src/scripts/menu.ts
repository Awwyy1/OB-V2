import { EASE, canMove, onPage } from './motion';

/** "/" and "/index.html" are the same page. */
const pathOf = ({ pathname }: { pathname: string }) => pathname.replace(/index\.html$/, '');

onPage((signal) => {
  const root = document.documentElement;
  const button = document.querySelector<HTMLButtonElement>('[data-menu-button]')!;
  const label = button.querySelector<HTMLElement>('[data-menu-label]')!;
  const menu = document.querySelector<HTMLElement>('[data-menu]')!;
  const page = document.querySelector<HTMLElement>('[data-page]')!;
  const links = [...menu.querySelectorAll<HTMLAnchorElement>('[data-menu-link]')];
  let top = 1;
  let shown = '';

  const show = (id: string, still = false) => {
    if (id === shown) return;
    shown = id;
    links.forEach((link) => link.classList.toggle('is-shown', link.dataset.menuLink === id));
    const photo = menu.querySelector<HTMLElement>(`[data-menu-photo="${id}"]`);
    if (!photo) return;
    photo.style.zIndex = String(++top);
    if (!still && canMove()) photo.animate({ clipPath: ['inset(100% 0 0 0)', 'inset(0)'] }, { duration: 550, easing: EASE });
  };

  const set = (open: boolean) => {
    root.classList.toggle('menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Close' : 'Menu';
    menu.inert = !open;
    page.inert = open;
  };
  const isOpen = () => root.classList.contains('menu-open');

  show('work', true);
  button.addEventListener('click', () => set(!isOpen()), { signal });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      set(false);
      button.focus();
    }
  }, { signal });

  for (const link of links) {
    const id = link.dataset.menuLink!;
    link.addEventListener('pointerenter', () => show(id), { signal });
    link.addEventListener('focus', () => show(id), { signal });
  }

  // On the home page the section is put in place first, then the page comes back down over the menu.
  menu.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    if (!link || event.metaKey || event.ctrlKey) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || pathOf(url) !== pathOf(location)) return;
    event.preventDefault();
    event.stopPropagation();
    const target = url.hash ? document.querySelector<HTMLElement>(url.hash) : document.body;
    set(false);
    // offsetTop ignores the raised position of the page.
    scrollTo({ top: url.hash && target ? target.offsetTop : 0, behavior: 'instant' });
    target?.querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1');
    target?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, { signal });
});
