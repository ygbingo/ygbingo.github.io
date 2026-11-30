import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({
    base: './content/post',
    pattern: '*.md',
    generateId: ({ entry }) => entry.replace(/\.md$/, '').normalize('NFC'),
  }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).nullish().transform((tags) => tags ?? []),
    description: z.string().optional(),
    slug: z.string().optional(),
  }),
});

export const collections = { posts };
