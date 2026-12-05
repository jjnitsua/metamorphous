import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

const series = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/series' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum(['casual', 'technical']),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.date(),
    category: z.enum(['casual', 'technical']),
    tags: z.array(z.string()).default([]),
    author: z.string().default('austin'),
    series: reference('series').optional(),
    seriesOrder: z.number().nullable().default(null),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, series };
