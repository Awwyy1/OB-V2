import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** A preview may show sample content. Every other build counts as production. */
export const isPreview = process.env.SITE_STAGE === 'preview' || process.env.VERCEL_ENV === 'preview';

const root = new URL('../content/', import.meta.url).pathname;

async function samples(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await samples(path)));
    else if (/"sample":\s*true|^sample:\s*true/m.test(await readFile(path, 'utf8'))) found.push(path.slice(root.length));
  }
  return found;
}

/** Stops a production build while sample content or an unconnected form remains. */
export function launchGuard() {
  return {
    name: 'launch-guard',
    hooks: {
      'astro:build:start': async () => {
        if (isPreview) return;
        const problems = (await samples(root)).map((file) => `sample content: src/content/${file}`);
        const site = JSON.parse(await readFile(join(root, 'site.json'), 'utf8'));
        if (!site.formConnected) problems.push('the contact form does not send email yet: src/content/site.json');
        if (problems.length) throw new Error(`Not ready for the public site.\n- ${problems.join('\n- ')}`);
      },
    },
  };
}
