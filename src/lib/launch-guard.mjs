import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** A preview may show samples and drafts. Every other build counts as the public site. */
export const isPreview = process.env.SITE_STAGE === 'preview' || process.env.VERCEL_ENV === 'preview' || process.argv.includes('dev');

/** The three values the contact form needs before it can deliver email. */
export const formConnected = ['RESEND_API_KEY', 'CONTACT_TO', 'CONTACT_FROM'].every((key) => Boolean(process.env[key]));

const root = new URL('../content/', import.meta.url).pathname;
const ownPhotosOnly = ['projects', 'team', 'compare'];

async function problemsIn(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await problemsIn(path)));
      continue;
    }
    const name = path.slice(root.length);
    const text = await readFile(path, 'utf8');
    if (/"sample":\s*true|^sample:\s*true/m.test(text)) found.push(`sample content: src/content/${name}`);
    else if (ownPhotosOnly.some((folder) => name.startsWith(`${folder}/`)) && /assets\/(stock|sample)\//.test(text)) {
      found.push(`a stock photo where only our own belong: src/content/${name}`);
    }
  }
  return found;
}

/** Stops the public build while sample content or an unconnected form remains. */
export function launchGuard() {
  return {
    name: 'launch-guard',
    hooks: {
      'astro:build:start': async ({ logger }) => {
        const facts = JSON.parse(await readFile(join(root, 'site.json'), 'utf8'));
        const missing = ['phone', 'email', 'areas', 'registeredName', 'companyNumber', 'registeredOffice'].filter((key) => !facts[key]);
        if (missing.length) logger.warn(`Facts still missing in src/content/site.json: ${missing.join(', ')}`);
        if (isPreview) return;
        const problems = await problemsIn(root);
        if (!formConnected) problems.push('the contact form cannot send email: set RESEND_API_KEY, CONTACT_TO and CONTACT_FROM');
        if (problems.length) throw new Error(`Not ready for the public site.\n- ${problems.join('\n- ')}`);
      },
    },
  };
}
