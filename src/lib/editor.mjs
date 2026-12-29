import { cp } from 'node:fs/promises';

const from = new URL('../../node_modules/@sveltia/cms/dist/', import.meta.url);

/** Puts the editor beside its own page at /admin, so its version is fixed by package.json. */
export function editor() {
  return {
    name: 'editor',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const to = new URL('admin/', dir);
        await cp(new URL('sveltia-cms.js', from), new URL('sveltia-cms.js', to));
        await cp(new URL('chunks/', from), new URL('chunks/', to), { recursive: true, filter: (path) => !path.endsWith('.map') });
      },
    },
  };
}
