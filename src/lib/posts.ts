import { statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { getCollection, type CollectionEntry } from 'astro:content';

import { selectPublished } from './publication.mjs';
import existingIds from './published-20261226.json';
import reviews from './reviews.json';

export type Post = CollectionEntry<'blog'>;

/** 발행된 글만. 날짜 내림차순, 같은 날짜는 order 오름차순. */
export async function getPublishedPosts(): Promise<Post[]> {
  const posts: Post[] = selectPublished(await getCollection('blog'), existingIds, reviews);
  const assets = resolve('public') + sep;
  for (const post of posts) {
    const review = (reviews as Record<string, { visual: string; material: string }>)[post.id];
    if (!review) continue;
    for (const url of [review.visual, review.material]) {
      const path = resolve(assets, '.' + url);
      const file = path.startsWith(assets) && statSync(path, { throwIfNoEntry: false });
      if (!file || !file.isFile() || !file.size) throw new Error('Missing practice asset: ' + url);
    }
  }
  return posts.sort((a, b) => {
    const diff = b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
    if (diff !== 0) return diff;
    const orderDiff = (a.data.order ?? 100) - (b.data.order ?? 100);
    if (orderDiff !== 0) return orderDiff;
    return a.id.localeCompare(b.id);
  });
}

export function postHref(post: Post): string {
  return `/blog/${post.id}/`;
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Seoul',
  }).format(date);
}

export function isoDate(date: Date): string {
  return date.toISOString();
}

/** 본문(마크다운)에서 코드 블록과 기호를 걷어내고 글자 수를 센다. */
export function plainTextLength(markdown: string): number {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
  const withoutHtml = withoutCode.replace(/<[^>]+>/g, ' ');
  const withoutLinks = withoutHtml.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  const withoutMarkup = withoutLinks.replace(/[#>*_`|\-]/g, ' ');
  return withoutMarkup.replace(/\s+/g, '').length;
}

/** 한국어 읽기 속도 초당 약 8자(분당 약 500자) 기준. 최소 1분. */
export function readingTime(markdown: string): number {
  const chars = plainTextLength(markdown);
  return Math.max(1, Math.round(chars / 500));
}
