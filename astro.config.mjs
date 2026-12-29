import { defineConfig, fontProviders } from 'astro/config';
import { launchGuard } from './src/lib/launch-guard.mjs';

const files = (path) => new URL(`./node_modules/${path}`, import.meta.url).pathname;

export default defineConfig({
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  compressHTML: true,
  // Every photo passes through one colour grade before it is resized.
  image: { service: { entrypoint: './src/lib/graded-images.ts' } },
  integrations: [launchGuard()],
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
