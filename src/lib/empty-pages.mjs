import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { isPreview } from './launch-guard.mjs';

// This file also runs from inside the built pages, so the path starts at the project and not here.
const root = `${process.cwd()}/src/content/`;
const files = (folder) => (existsSync(root + folder) ? readdirSync(root + folder) : []);
const published = files('blog').filter((name) => name.endsWith('.md') && (isPreview || !/^draft:\s*true/m.test(readFileSync(`${root}blog/${name}`, 'utf8'))));

/** Pages that have nothing to show yet. The menu, the sitemap and search engines leave them out. */
export const emptyPages = Object.entries({ work: files('projects'), team: files('team'), blog: published })
  .filter(([, list]) => !list.some((name) => /\.(json|md)$/.test(name)))
  .map(([page]) => page);
