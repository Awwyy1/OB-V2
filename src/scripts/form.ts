import { onPage } from './motion';
import { MOST_PHOTOS, panes } from './panes';

const messages: Record<string, string> = {
  name: 'Please enter your name.',
  reply: 'Please enter a phone number or an email address.',
  message: 'Please write a line or two about the work.',
};
const MOST_BYTES = 4_000_000;

/** Phone photos are far larger than an email can carry, so each one is redrawn smaller first. */
async function shrink(file: File, side: number, quality: number): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const scale = Math.min(1, side / Math.max(picture.naturalWidth, picture.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(picture.naturalWidth * scale);
    canvas.height = Math.round(picture.naturalHeight * scale);
    canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
    return blob ?? file;
  } catch {
    // The browser cannot read this file. The server decides whether it is a photo.
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function prepare(files: File[]): Promise<Blob[] | undefined> {
  for (const [side, quality] of [[1800, 0.82], [1400, 0.74], [1000, 0.68]] as const) {
    const photos: Blob[] = [];
    for (const file of files) photos.push(await shrink(file, side, quality));
    if (photos.reduce((sum, { size }) => sum + size, 0) <= MOST_BYTES) return photos;
  }
  return undefined;
}

onPage((signal) => {
  const form = document.querySelector<HTMLFormElement>('[data-form]');
  if (!form) return;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const button = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const opened = performance.now();
  let id = crypto.randomUUID();
  let sending = false;

  const mark = (field: HTMLElement, text: string, name = field.id) => {
    const error = document.getElementById(`${name}-error`)!;
    error.textContent = text;
    if (text) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', error.id);
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
    return !text;
  };
  const check = (field: HTMLInputElement) => mark(field, field.value.trim() ? '' : messages[field.name]!);
  const photosNote = (text: string) => mark(photos.button, text, 'photos');
  const photos = panes(form, signal, (tooMany) => {
    id = crypto.randomUUID();
    photosNote(tooMany ? `There is room for ${MOST_PHOTOS} photos. The others were left out.` : '');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    status.textContent = '';
    const fields = [...form.querySelectorAll<HTMLInputElement>('[required]')];
    const wrong = fields.filter((field) => !check(field));
    if (wrong[0]) return wrong[0].focus();

    if (form.dataset.connected !== 'true') {
      // Never claim that a message was sent.
      status.textContent = 'This is a preview of the site, so nothing was sent. Your text is still here.';
      return;
    }

    sending = true;
    button.setAttribute('aria-disabled', 'true');
    button.textContent = 'Sending';
    try {
      const data = new FormData(form);
      data.delete('photos');
      const pictures = await prepare(photos.files());
      if (!pictures) {
        photosNote('The photos are too large together. Please take one out.');
        photos.button.focus();
        return;
      }
      pictures.forEach((photo, i) => data.append('photos', photo, `photo-${i + 1}`));
      data.set('id', id);
      data.set('waited', String(Math.round(performance.now() - opened)));
      const response = await fetch(form.action, { method: 'POST', body: data, headers: { accept: 'application/json' }, signal: AbortSignal.timeout(40_000) });
      const answer = (await response.json().catch(() => null)) as { ok?: boolean; message?: string; fields?: Record<string, string> } | null;
      if (signal.aborted) return;
      if (response.ok && answer?.ok) {
        form.reset();
        photos.clear();
        id = crypto.randomUUID();
        status.textContent = 'Your message has been sent. Thank you.';
        return;
      }
      status.textContent = answer?.message ?? 'The message was not sent. Your text is still here, so please try again.';
      const marked = Object.entries(answer?.fields ?? {}).flatMap(([name, text]) => {
        const field = name === 'photos' ? photos.button : form.querySelector<HTMLElement>(`#${name}`);
        if (field) mark(field, text, name);
        return field ? [field] : [];
      });
      marked[0]?.focus();
    } catch {
      status.textContent = 'The message could not be sent. Check your connection and try again. Your text is still here.';
    } finally {
      sending = false;
      button.removeAttribute('aria-disabled');
      button.textContent = 'Send';
    }
  }, { signal });

  form.addEventListener('input', (event) => {
    // A changed message is a new message.
    if (!sending) id = crypto.randomUUID();
    const field = event.target as HTMLInputElement;
    if (field.getAttribute('aria-invalid') === 'true') check(field);
  }, { signal });
});
