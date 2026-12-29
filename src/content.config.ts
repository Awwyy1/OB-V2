import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** `sample: true` puts a "Sample" tag on the page and blocks the production build. */
const sample = z.boolean();
const json = (name: string) => glob({ pattern: '*.json', base: `./src/content/${name}` });

const projects = defineCollection({
  loader: json('projects'),
  schema: ({ image }) =>
    z.object({
      sample,
      order: z.number(),
      title: z.string(),
      job: z.enum(['Extension', 'Loft conversion', 'Full refurbishment', 'Kitchens and bathrooms']),
      area: z.string().optional(),
      house: z.string().optional(),
      year: z.number().optional(),
      story: z.array(z.string()),
      photos: z.array(z.object({ src: image(), alt: z.string() })).min(1),
    }),
});

const services = defineCollection({
  loader: json('services'),
  schema: ({ image }) =>
    z.object({
      sample,
      order: z.number(),
      /** The window opens between the two parts of the name. */
      name: z.tuple([z.string(), z.string()]),
      photo: image(),
    }),
});

const team = defineCollection({
  loader: json('team'),
  schema: ({ image }) =>
    z.object({ sample, order: z.number(), name: z.string(), role: z.string(), line: z.string().optional(), portrait: image(), alt: z.string() }),
});

const blog = defineCollection({
  loader: json('blog'),
  schema: ({ image }) =>
    z.object({ sample, draft: z.boolean(), order: z.number(), title: z.string(), summary: z.string(), category: z.string(), cover: image(), alt: z.string() }),
});

export const collections = { projects, services, team, blog };
