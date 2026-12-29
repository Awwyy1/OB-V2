import { onPage } from './motion';

onPage((signal) => {
  const lines = [...document.querySelectorAll<HTMLElement>('[data-service]')];
  const windows = [...lines, ...document.querySelectorAll<HTMLElement>('[data-raise]')];
  if (!windows.length) return;

  // Wide screens: the window belongs exactly where the first part of the name ends.
  const place = () => {
    for (const line of lines) {
      const first = line.querySelector<HTMLElement>('.service-name span')!;
      line.style.setProperty('--join', `${first.offsetLeft + first.offsetWidth + parseFloat(getComputedStyle(line).fontSize) * 0.24}px`);
    }
  };
  place();
  document.fonts.ready.then(place);
  addEventListener('resize', place, { signal });

  // Phones: each window opens once as it comes into view.
  document.documentElement.classList.add('can-watch');
  const watch = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) target.classList.add('is-open');
  }, { rootMargin: '0px 0px -28% 0px', threshold: 0.2 });
  windows.forEach((item) => watch.observe(item));
  signal.addEventListener('abort', () => watch.disconnect());
});
