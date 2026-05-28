import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    category: z.enum(['casual', 'technical']),
    tags: z.array(z.string()).default([]),
    author: z.string().default('austin'),
    series: z.string().default(''),
    seriesOrder: z.number().nullable().default(null),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };