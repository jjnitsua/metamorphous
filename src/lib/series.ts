import { getCollection, type CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'posts'>;
type Series = CollectionEntry<'series'>;

export function publicationCount(series: Series, count: number): string {
  const planned = series.data.plannedParts;
  return planned
    ? `${count} of ${Math.max(count, planned)} parts published`
    : `${count} ${count === 1 ? 'part' : 'parts'}`;
}

function byOrder(a: Post, b: Post): number {
  const ao = a.data.seriesOrder ?? Infinity;
  const bo = b.data.seriesOrder ?? Infinity;
  return ao !== bo ? ao - bo : a.data.date.getTime() - b.data.date.getTime();
}

/** Published posts in a series, ordered by seriesOrder then date. */
export async function getSeriesPosts(seriesId: string): Promise<Post[]> {
  const posts = await getCollection(
    'posts',
    (p) => !p.data.draft && p.data.series?.id === seriesId,
  );
  const sorted = posts.sort(byOrder);

  const orders = sorted.map((p) => p.data.seriesOrder);
  if (orders.some((o) => o === null)) {
    console.warn(`[series] "${seriesId}": a post is missing seriesOrder`);
  }
  if (new Set(orders).size !== orders.length) {
    console.warn(`[series] "${seriesId}": duplicate seriesOrder values`);
  }
  return sorted;
}

/** Series context for a single post, or null if it's standalone. */
export async function getSeriesContext(post: Post) {
  if (!post.data.series) return null;
  const seriesId = post.data.series.id;
  const [seriesEntries, parts] = await Promise.all([
    getCollection('series', (s) => s.id === seriesId),
    getSeriesPosts(seriesId),
  ]);
  const series = seriesEntries[0];
  if (!series) {
    throw new Error(
      `Post "${post.id}" references unknown series "${seriesId}". ` +
        `Create src/content/series/${seriesId}.md or fix the frontmatter.`,
    );
  }
  const index = parts.findIndex((p) => p.id === post.id);
  if (index === -1) return null; // draft post: no series context

  if (series.data.category !== post.data.category) {
    console.warn(`[series] "${seriesId}": post "${post.id}" category differs from series`);
  }
  return {
    series,
    part: index + 1,
    total: Math.max(series.data.plannedParts ?? 0, parts.length),
    prev: parts[index - 1] ?? null,
    next: parts[index + 1] ?? null,
  };
}

/** Series in a section that have at least one published post, with counts. */
export async function getSectionSeries(category: 'casual' | 'technical') {
  const all = await getCollection('series', (s) => s.data.category === category);
  const result: { series: Series; count: number }[] = [];
  for (const series of all) {
    const count = (await getSeriesPosts(series.id)).length;
    if (count > 0) result.push({ series, count });
  }
  return result;
}
