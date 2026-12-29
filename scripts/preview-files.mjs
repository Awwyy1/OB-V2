/**
 * Flattens a finished preview build into one folder with relative links,
 * so it can be opened from a host that does not serve from the root.
 * Usage: node scripts/preview-files.mjs <output folder>
 */
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';

const from = new URL('../dist/', import.meta.url).pathname;
const to = process.argv[2];
if (!to) throw new Error('Name the output folder.');

const about =
  'Preview of a building company website, led by film and photography: home, our work, services, team, blog and contact. Deep red and white, large serif headings, a full-screen menu. Projects and team are marked as samples, articles as drafts.';

// "/services/carpentry-joinery" becomes "services-carpentry-joinery.html".
const flat = (path) => `${path.replace(/^\/|\/$/g, '').replaceAll('/', '-') || 'index'}.html`;

const relative = (text) =>
  text
    .replace(/<meta (?:property|name)="(?:og|twitter):image[^>]*>/g, '')
    .replace(/(["'(]|, |&quot;)\/_astro\//g, '$1assets/')
    .replace(/(["'(])\/film\//g, '$1film/')
    .replace(/<link rel="(?:icon|apple-touch-icon)" href="\/(?!favicon\.svg)[^>]*>/g, '')
    .replace('href="/favicon.svg"', 'href="favicon.svg"')
    .replace('</title>', `</title><meta name="claude:search" content="${about}">`)
    .replace(/href="(\/[\w/-]*)((?:\?[^"#]*)?(?:#[\w-]*)?)"/g, (_, path, rest) => `href="${flat(path)}${rest}"`);

// Two sizes of each photo are enough for a preview: one near 900 px, one near 1800 px.
const near = (list, width) => list.reduce((a, b) => (Math.abs(b.w - width) < Math.abs(a.w - width) ? b : a));
const used = new Map();
const short = (path) => {
  if (!used.has(path)) used.set(path, `assets/p${String(used.size + 1).padStart(2, '0')}${extname(path)}`);
  return used.get(path);
};
const lighter = (html) =>
  html.replace(/<img [^>]*>/g, (tag) => {
    const set = tag.match(/srcset="([^"]+)"/)?.[1].split(', ').map((item) => ({ url: item.split(' ')[0], w: parseInt(item.split(' ')[1]) }));
    if (!set) return tag;
    const keep = [...new Set([near(set, 900), near(set, 1800)])];
    return tag
      .replace(/srcset="[^"]+"/, `srcset="${keep.map(({ url, w }) => `${short(url)} ${w}w`).join(', ')}"`)
      .replace(/ src="[^"]+"/, ` src="${short(keep.at(-1).url)}"`);
  });

await rm(to, { recursive: true, force: true });
await mkdir(join(to, 'assets'), { recursive: true });
await cp(join(from, 'film'), join(to, 'film'), { recursive: true });
await cp(join(from, 'favicon.svg'), join(to, 'favicon.svg'));
const page = async (source, name) => writeFile(join(to, name), relative(lighter(await readFile(join(from, source), 'utf8'))));
for (const file of await readdir(from, { recursive: true })) {
  if (file.endsWith('.html') && !file.startsWith('admin')) await page(file, flat(file.slice(0, -5) === 'index' ? '' : file.slice(0, -5)));
}
for (const [path, name] of used) await cp(join(from, path), join(to, name));
// Scripts and fonts keep their names, because they refer to each other.
for (const file of await readdir(join(from, '_astro'), { recursive: true })) {
  if (!/\.(js|css|woff2)$/.test(file)) continue;
  const target = join(to, 'assets', file);
  await mkdir(dirname(target), { recursive: true });
  if (file.endsWith('.woff2')) await cp(join(from, '_astro', file), target);
  else await writeFile(target, (await readFile(join(from, '_astro', file), 'utf8')).replace(/(["'(])\/_astro\//g, '$1./'));
}
