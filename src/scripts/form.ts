import { onPage } from './motion';

const messages: Record<string, string> = {
  name: 'Please enter your name.',
  reply: 'Please enter a phone number or an email address.',
  message: 'Please write a line or two about the work.',
};

onPage((signal) => {
  const form = document.querySelector<HTMLFormElement>('[data-form]');
  if (!form) return;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;

  const check = (field: HTMLInputElement) => {
    const bad = !field.value.trim();
    const error = document.getElementById(`${field.id}-error`)!;
    error.textContent = bad ? messages[field.name]! : '';
    field.setAttribute('aria-invalid', String(bad));
    if (bad) field.setAttribute('aria-describedby', error.id);
    else field.removeAttribute('aria-describedby');
    return !bad;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = [...form.querySelectorAll<HTMLInputElement>('[required]')];
    const wrong = fields.filter((field) => !check(field));
    status.textContent = '';
    if (wrong[0]) return wrong[0].focus();
    // Never claim a message was sent. The real sender arrives with the contact page.
    status.textContent = 'This is a preview of the site, so nothing was sent. Your text is still here.';
  }, { signal });
  form.addEventListener('input', (event) => {
    const field = event.target as HTMLInputElement;
    if (field.getAttribute('aria-invalid') === 'true') check(field);
  }, { signal });
});
