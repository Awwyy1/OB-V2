import { EASE, canMove } from './motion';

export const MOST_PHOTOS = 6;

/**
 * A window with six panes stands in for the plain file box.
 * Each photo a visitor adds fills one pane, and can be taken out again.
 */
export function panes(form: HTMLElement, signal: AbortSignal, changed: (tooMany: boolean) => void) {
  const field = form.querySelector<HTMLElement>('[data-panes]')!;
  const input = field.querySelector<HTMLInputElement>('[type="file"]')!;
  const frame = field.querySelector<HTMLElement>('[data-panes-window]')!;
  const label = field.querySelector('label')!;
  let files: { file: File; url: string }[] = [];

  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'pane-add';
  add.id = 'add-photos';
  add.textContent = 'Add photos';
  add.addEventListener('click', () => input.click(), { signal });

  const draw = (fresh = files.length) => {
    frame.replaceChildren(...Array.from({ length: MOST_PHOTOS }, (_, i) => {
      const pane = document.createElement('div');
      pane.className = 'pane';
      const item = files[i];
      if (item) {
        const picture = new Image();
        picture.alt = '';
        // A format this browser cannot show still gets sent. Its name takes the place of the picture.
        picture.onerror = () => picture.replaceWith(Object.assign(document.createElement('span'), { textContent: item.file.name }));
        picture.src = item.url;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'pane-remove';
        remove.setAttribute('aria-label', `Remove photo ${i + 1}`);
        remove.addEventListener('click', () => {
          URL.revokeObjectURL(item.url);
          files = files.filter((other) => other !== item);
          draw();
          changed(false);
          (frame.querySelectorAll<HTMLElement>('.pane-remove')[Math.min(i, files.length - 1)] ?? add).focus();
        }, { signal });
        pane.append(picture, remove);
        if (i >= fresh && canMove()) picture.animate({ clipPath: ['inset(100% 0 0 0)', 'inset(0)'] }, { duration: 500, delay: (i - fresh) * 90, easing: EASE, fill: 'backwards' });
      } else if (i === files.length) pane.append(add);
      return pane;
    }));
  };

  input.addEventListener('change', () => {
    const fresh = files.length;
    const chosen = [...(input.files ?? [])];
    files.push(...chosen.slice(0, MOST_PHOTOS - fresh).map((file) => ({ file, url: URL.createObjectURL(file) })));
    // Emptied, so the same photo can be chosen again after it was taken out.
    input.value = '';
    draw(fresh);
    changed(chosen.length > MOST_PHOTOS - fresh);
    if (files.length < MOST_PHOTOS) add.focus({ preventScroll: true });
  }, { signal });
  signal.addEventListener('abort', () => files.forEach(({ url }) => URL.revokeObjectURL(url)));

  input.hidden = true;
  frame.hidden = false;
  label.htmlFor = add.id;
  draw();

  return {
    button: add,
    files: () => files.map(({ file }) => file),
    clear() {
      files.forEach(({ url }) => URL.revokeObjectURL(url));
      files = [];
      draw();
    },
  };
}
