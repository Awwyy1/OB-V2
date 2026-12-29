import { onPage } from './motion';

/** A second photo opens over the portrait. A mouse opens it by pointing, a finger or a key by pressing. */
onPage((signal) => {
  for (const person of document.querySelectorAll<HTMLElement>('[data-person]')) {
    const button = person.querySelector<HTMLButtonElement>('[data-look]');
    if (!button) continue;
    button.hidden = false;
    const toggle = () => {
      const open = person.classList.toggle('is-on-site');
      button.setAttribute('aria-pressed', String(open));
    };
    button.addEventListener('click', toggle, { signal });
    person.querySelector('.portrait')!.addEventListener('pointerup', (event) => {
      if ((event as PointerEvent).pointerType === 'touch') toggle();
    }, { signal });
  }
});
