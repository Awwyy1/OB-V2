import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from 'astro/config';
import { editor } from './src/lib/editor.mjs';
import { emptyPages } from './src/lib/empty-pages.mjs';
import { launchGuard } from './src/lib/launch-guard.mjs';

const files = (path) => new URL(`./node_modules/${path}`, import.meta.url).pathname;

// The address is needed for sharing images, canonical links and the sitemap.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || (host && `https://${host}`) || undefined;
const hidden = new RegExp(`/(${['404', 'thank-you', ...emptyPages].join('|')})$`);

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  compressHTML: true,
  // Every photo passes through one colour grade before it is resized.
  image: { service: { entrypoint: './src/lib/graded-images.ts' } },
  integrations: [launchGuard(), editor(), ...(site ? [sitemap({ filter: (page) => !hidden.test(page) })] : [])],
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Gloock',
      cssVariable: '--font-display',
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [{ weight: 400, style: 'normal', src: [files('@fontsource/gloock/files/gloock-latin-400-normal.woff2')] }],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Hanken Grotesk',
      cssVariable: '--font-text',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '400 600',
            style: 'normal',
            src: [files('@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2')],
          },
        ],
      },
    },
  ],
});
