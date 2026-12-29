import { onPage } from './motion';

onPage((signal) => {
  for (const view of document.querySelectorAll<HTMLElement>('[data-compare]')) {
    const range = view.querySelector<HTMLInputElement>('[data-compare-range]')!;
    const set = (value: number) => {
      const at = Math.min(100, Math.max(0, value));
      range.value = String(at);
      range.setAttribute('aria-valuetext', `${Math.round(at)}% before`);
      view.style.setProperty('--at', `${at}%`);
    };
    const follow = (event: PointerEvent) => {
      const box = view.getBoundingClientRect();
      set(((event.clientX - box.left) / box.width) * 100);
    };
    range.addEventListener('input', () => set(Number(range.value)), { signal });
    view.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      view.setPointerCapture(event.pointerId);
      if (event.pointerType === 'mouse') follow(event);
    }, { signal });
    view.addEventListener('pointermove', (event) => {
      if (view.hasPointerCapture(event.pointerId)) follow(event);
    }, { signal });
    set(50);
  }
});
