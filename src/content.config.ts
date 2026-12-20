import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

const series = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/series' }),
  schema: z.object({
    plannedParts: z.number().int().positive().optional(),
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
    showIndex: z.boolean().default(false),
    draft: z.boolean().default(false),
    // Optional active-recall questions. Answering them unlocks a butterfly (series posts only).
    quiz: z
      .array(
        z.object({
          question: z.string(),
          options: z.array(z.string()).min(2),
          answer: z.number().int().min(0),
          explanation: z.string(),
        }),
      )
      .default([]),
  }),
});

export const collections = { posts, series };
