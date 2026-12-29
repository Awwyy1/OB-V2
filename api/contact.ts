/**
 * Receives the contact form and hands it to the email service (Resend).
 * It reports success only after the service has accepted the message.
 *
 * Needs three environment variables, entered in Vercel:
 * RESEND_API_KEY, CONTACT_TO, CONTACT_FROM.
 */
const LIMIT = { name: 100, reply: 200, message: 4000, photos: 6, bytes: 4_200_000 };
const SHORT_WAIT = 2500;
const WINDOW = 10 * 60 * 1000;
const PER_WINDOW = 5;

type Answer = { ok: boolean; message: string; fields?: Record<string, string> };

/** Counts messages per visitor. It lives as long as this copy of the function does. */
const recent = new Map<string, number[]>();

function tooMany(visitor: string, now: number): boolean {
  for (const [key, times] of recent) if (now - times.at(-1)! > WINDOW) recent.delete(key);
  const times = (recent.get(visitor) ?? []).filter((time) => now - time < WINDOW);
  times.push(now);
  recent.set(visitor, times);
  return times.length > PER_WINDOW;
}

/** The file type is read from the file itself. The name and the browser's word are not trusted. */
function photoType(bytes: Uint8Array): { type: string; extension: string } | undefined {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { type: 'image/jpeg', extension: 'jpg' };
  if (bytes[0] === 0x89 && text(1, 4) === 'PNG') return { type: 'image/png', extension: 'png' };
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return { type: 'image/webp', extension: 'webp' };
  if (text(4, 8) === 'ftyp' && /^(heic|heix|hevc|mif1|msf1)$/.test(text(8, 12))) return { type: 'image/heic', extension: 'heic' };
  return undefined;
}

const isEmail = (value: string) => /^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]{2,}$/.test(value);
const isPhone = (value: string) => /^[\d\s()+.-]+$/.test(value) && value.replace(/\D/g, '').length >= 9 && value.replace(/\D/g, '').length <= 15;
const line = (value: string) => value.replace(/[\r\n\t]+/g, ' ').trim();
const escape = (value: string) => value.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The page's script asks for JSON. A plain form post gets a page it can read. */
function reply(request: Request, status: number, answer: Answer): Response {
  if (request.headers.get('accept')?.includes('application/json')) {
    return Response.json(answer, { status, headers: { 'cache-control': 'no-store' } });
  }
  if (answer.ok) return new Response(null, { status: 303, headers: { location: '/thank-you' } });
  const details = Object.values(answer.fields ?? {}).map((text) => `<li>${escape(text)}</li>`).join('');
  return new Response(
    `<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Message not sent</title>` +
      `<body style="margin:0;padding:12vh 8vw;background:#5a0d13;color:#fff;font:20px/1.5 sans-serif"><h1>Message not sent</h1><p>${escape(answer.message)}</p><ul>${details}</ul>` +
      `<p><a style="color:inherit" href="/contact">Back to the form</a></p>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );
}

export async function POST(request: Request): Promise<Response> {
  const no = (status: number, message: string, fields?: Record<string, string>) => reply(request, status, { ok: false, message, fields });
  const { RESEND_API_KEY: key, CONTACT_TO: to, CONTACT_FROM: from } = process.env;
  if (!key || !to || !from) return no(503, 'The form is not connected yet, so your message was not sent.');

  // Browsers always say which site a form was sent from.
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !host || !URL.canParse(origin) || new URL(origin).host !== host) return no(403, 'The message did not come from this website, so it was not sent.');
  if (Number(request.headers.get('content-length') ?? 0) > LIMIT.bytes + 100_000) return no(413, 'The photos are too large together. Please send fewer.');

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return no(400, 'The message arrived incomplete, so it was not sent. Please try again.');
  }
  const value = (name: string) => {
    const entry = form.get(name);
    return typeof entry === 'string' ? entry.trim() : '';
  };

  // People leave the hidden box empty and need more than a moment to write.
  const waited = value('waited');
  if (value('website') || (waited && Number(waited) < SHORT_WAIT)) return no(400, 'The message looked automated, so it was not sent. Please wait a moment and try again.');

  const name = line(value('name'));
  const answerTo = line(value('reply'));
  const message = value('message');
  const fields: Record<string, string> = {};
  if (!name) fields.name = 'Please enter your name.';
  else if (name.length > LIMIT.name) fields.name = 'Please use a shorter name.';
  if (!answerTo) fields.reply = 'Please enter a phone number or an email address.';
  else if (answerTo.length > LIMIT.reply || !(isEmail(answerTo) || isPhone(answerTo))) fields.reply = 'Please check the phone number or email address.';
  if (!message) fields.message = 'Please write a line or two about the work.';
  else if (message.length > LIMIT.message) fields.message = 'Please shorten the message to 4,000 characters.';
  else if ((message.match(/https?:\/\/|www\./gi) ?? []).length > 2) fields.message = 'Please leave out some of the links.';

  const photos = form.getAll('photos').filter((file): file is File => typeof file !== 'string' && file.size > 0);
  const attachments: { filename: string; content: string; content_type: string }[] = [];
  if (photos.length > LIMIT.photos) fields.photos = `Please send no more than ${LIMIT.photos} photos.`;
  else if (photos.reduce((sum, file) => sum + file.size, 0) > LIMIT.bytes) fields.photos = 'The photos are too large together. Please send fewer.';
  else {
    for (const [i, file] of photos.entries()) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = photoType(bytes);
      if (!kind) {
        fields.photos = 'One of the files is not a photo. Please use JPEG, PNG, WebP or HEIC.';
        break;
      }
      attachments.push({ filename: `photo-${i + 1}.${kind.extension}`, content: Buffer.from(bytes).toString('base64'), content_type: kind.type });
    }
  }
  if (Object.keys(fields).length) return no(422, 'The message was not sent yet. Please check the marked fields.', fields);

  const visitor = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (tooMany(visitor, Date.now())) return no(429, 'Too many messages in a short time, so this one was not sent. Please try again in ten minutes.');

  // The same press of "Send" keeps its number, so a retry cannot arrive twice.
  const id = value('id');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${key}`,
        'content-type': 'application/json',
        ...(/^[\w-]{16,64}$/.test(id) && { 'idempotency-key': id }),
      },
      body: JSON.stringify({
        from,
        to: to.split(',').map((address) => address.trim()),
        ...(isEmail(answerTo) && { reply_to: answerTo }),
        subject: `Website enquiry from ${name}`,
        text: `Name: ${name}\nPhone or email: ${answerTo}\nPhotos: ${attachments.length}\n\n${message}\n`,
        ...(attachments.length && { attachments }),
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const accepted = response.ok ? ((await response.json()) as { id?: string }) : undefined;
    if (!accepted?.id) {
      // The status is enough to find the cause. The visitor's words stay out of the log.
      console.error(`Email service refused the message: ${response.status}`);
      return no(502, 'Our email service did not accept the message, so it was not sent. Please try again.');
    }
  } catch (error) {
    console.error(`Email service could not be reached: ${error instanceof Error ? error.name : 'unknown'}`);
    return no(502, 'Our email service could not be reached, so the message was not sent. Please try again.');
  }
  return reply(request, 200, { ok: true, message: 'Your message has been sent.' });
}
