import { onPage } from './motion';

/**
 * A browser does not load a lazy photo while it is hidden behind a closed opening,
 * so the opening would show an empty field first. These photos are fetched one screen early.
 */
onPage((signal) => {
  const watch = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.querySelectorAll('img').forEach((img) => (img.loading = 'eager'));
      watch.unobserve(target);
    }
  }, { rootMargin: '100% 0px' });
  document.querySelectorAll('[data-service], [data-raise], [data-person], .close').forEach((item) => watch.observe(item));
  signal.addEventListener('abort', () => watch.disconnect());
});
