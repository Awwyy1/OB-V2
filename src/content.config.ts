import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** `sample: true` puts a "Sample" tag on the page and blocks the public build. */
const sample = z.boolean().default(false);
const json = (name: string) => glob({ pattern: '*.json', base: `./src/content/${name}` });

/** The editor saves an empty box as "" or null. Both mean "not filled in". */
const blank = (value: unknown) => (value === '' || value === null ? undefined : value);
const text = z.preprocess(blank, z.string().optional());
/** Written by the editor when entries are dragged. A new entry goes to the end. */
const order = z.number().default(999);

const projects = defineCollection({
  loader: json('projects'),
  schema: ({ image }) =>
    z.object({
      sample,
      order,
      title: z.string(),
      service: reference('services'),
      area: text,
      house: text,
      year: z.preprocess(blank, z.number().optional()),
      story: z.string(),
      photos: z.array(z.object({ src: image(), alt: z.string() })).min(1),
    }),
});

const services = defineCollection({
  loader: json('services'),
  schema: ({ image }) =>
    z.object({
      order,
      name: z.string(),
      /** One job of this kind, shown beside a project. */
      job: z.string(),
      photo: image(),
      alt: z.string(),
      intro: z.string(),
      /** Shown by search engines under the title. */
      summary: text,
      questions: z.array(z.object({ question: z.string(), answer: z.string() })),
      article: z.preprocess(blank, reference('blog').optional()),
    }),
});

const team = defineCollection({
  loader: json('team'),
  schema: ({ image }) =>
    z.object({
      sample,
      order,
      name: z.string(),
      role: z.string(),
      line: text,
      portrait: image(),
      alt: z.string(),
      second: z.preprocess(blank, image().optional()),
      secondAlt: text,
    }),
});

const compare = defineCollection({
  loader: json('compare'),
  schema: ({ image }) => z.object({ sample, show: z.boolean().default(false), before: image(), beforeAlt: z.string(), after: image(), afterAlt: z.string() }),
});

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      sample,
      /** Drafts are visible in a preview only. */
      draft: z.boolean().default(false),
      lead: z.boolean().default(false),
      title: z.string(),
      summary: z.string(),
      category: z.string(),
      cover: image(),
      alt: z.string(),
      date: z.coerce.date(),
      measures: z.array(z.object({ figure: z.string(), text: z.string() })).default([]),
      sources: z.array(z.object({ title: z.string(), url: z.url() })).default([]),
    }),
});

export const collections = { projects, services, team, compare, blog };
