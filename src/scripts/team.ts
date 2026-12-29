import { onPage } from './motion';

/** A second photo is raised over the portrait: by pointing, by tapping or with a key. */
onPage((signal) => {
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-look]')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      const open = button.closest('[data-person]')!.classList.toggle('is-on-site');
      button.setAttribute('aria-pressed', String(open));
    }, { signal });
  }
});
