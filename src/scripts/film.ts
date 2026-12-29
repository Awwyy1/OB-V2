import { canMove, onPage } from './motion';

/** The point of the film that stays put while the window opens: the door. */
const FOCUS = { x: 0.6, y: 0.81 };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

onPage((signal) => {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const find = <T extends HTMLElement>(name: string) => hero.querySelector<T>(`[data-${name}]`)!;
  const stage = find('hero-stage');
  const opening = find('opening');
  const film = find('film');
  const media = find('film-media');
  const video = media.querySelector('video')!;
  const button = find<HTMLButtonElement>('film-button');

  if (canMove()) {
    const ratio = Number(media.dataset.height) / Number(media.dataset.width);
    let from = { x: 0, y: 0, w: 1, h: 1, size: 1 };
    let to = from;
    let bottom = 1;
    let run = 1;

    const measure = () => {
      const css = getComputedStyle(document.documentElement);
      const zoom = parseFloat(css.getPropertyValue('--zoom'));
      const bar = parseFloat(css.getPropertyValue('--bar'));
      const outer = stage.getBoundingClientRect();
      const inner = opening.getBoundingClientRect();
      const cover = (w: number, h: number) => Math.max(w, h / ratio);
      from = { x: inner.left - outer.left, y: inner.top - outer.top, w: inner.width, h: inner.height, size: cover(inner.width, inner.height) * zoom };
      to = { x: 0, y: bar, w: outer.width, h: outer.height - bar, size: cover(outer.width, outer.height - bar) };
      bottom = outer.height;
      run = hero.offsetHeight - stage.offsetHeight;
      media.style.width = `${to.size}px`;
      media.style.height = `${to.size * ratio}px`;
      draw();
    };

    const draw = () => {
      const raw = run > 0 ? Math.min(1, Math.max(0, scrollY / (run * 0.88))) : 0;
      const p = raw * raw * (3 - 2 * raw);
      const x = mix(from.x, to.x, p), y = mix(from.y, to.y, p), w = mix(from.w, to.w, p), h = mix(from.h, to.h, p);
      const size = mix(from.size, to.size, p);
      film.style.clipPath = `inset(${y}px ${to.w - x - w}px ${bottom - y - h}px ${x}px)`;
      media.style.transform = `translate(${x + (w - size) * FOCUS.x}px, ${y + (h - size * ratio) * FOCUS.y}px) scale(${size / to.size})`;
    };

    // Move the film out of the window's box so its clip can grow past it.
    stage.append(film);
    hero.classList.add('film-live');
    measure();
    addEventListener('scroll', draw, { passive: true, signal });
    const watch = new ResizeObserver(measure);
    watch.observe(stage);
    signal.addEventListener('abort', () => watch.disconnect());
  }

  // The still picture is enough when the visitor saves data or prefers no movement.
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const label = button.querySelector('span')!;
  const paint = () => {
    label.textContent = video.paused ? 'Play film' : 'Pause film';
    button.classList.toggle('is-paused', video.paused);
  };
  const play = () => {
    if (!video.src) video.src = (innerWidth < 700 ? video.dataset.tall : video.dataset.wide)!;
    video.play().catch(paint);
  };
  let wanted = !saver && canMove();
  video.muted = true;
  button.hidden = false;
  paint();
  video.addEventListener('playing', () => { video.classList.add('is-playing'); paint(); }, { signal });
  video.addEventListener('pause', paint, { signal });
  button.addEventListener('click', () => {
    wanted = video.paused;
    if (wanted) play();
    else video.pause();
  }, { signal });

  const near = new IntersectionObserver(([entry]) => {
    if (entry!.isIntersecting && wanted) play();
    else if (!entry!.isIntersecting) video.pause();
  });
  // Let the poster and the text arrive first.
  const begin = () => near.observe(stage);
  if (document.readyState === 'complete') begin();
  else addEventListener('load', begin, { once: true, signal });
  signal.addEventListener('abort', () => near.disconnect());

  // Words covered by the film must come back into view when the keyboard reaches them.
  hero.addEventListener('focusin', (event) => {
    if ((event.target as Element).closest('.actions, .brand') && scrollY > 0) scrollTo({ top: 0, behavior: 'instant' });
  }, { signal });
});
