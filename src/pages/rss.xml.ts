import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPublishedPosts } from '../lib/posts';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  return rss({
    title: 'AI 자동로그',
    description:
      'AI 도구로 블로그와 업무를 자동화하면서 직접 해 보고, 실패하고, 고친 과정을 기록합니다.',
    site: context.site ?? 'https://jadonglog.com',
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link: `/blog/${post.id}/`,
    })),
    customData: '<language>ko</language>',
  });
}
