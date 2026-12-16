export interface Category {
  slug: string;
  name: string;
  description: string;
}

/** 네 채널의 카테고리. 기존 사이트의 경로와 이름·설명을 그대로 유지한다. */
export const categories: Category[] = [
  {
    slug: 'blog-automation',
    name: '블로그 자동화',
    description: '블로그 운영을 AI로 줄인 과정과 기준',
  },
  {
    slug: 'ai-tools',
    name: 'AI 도구 실험',
    description: 'Claude·Codex 등 AI 도구를 실제 업무에 써 본 기록',
  },
  {
    slug: 'failure-log',
    name: '실패·보류 기록',
    description: '승인 보류, 오류, 잘못된 판단과 고친 방법',
  },
  {
    slug: 'scripts',
    name: '자동화 스크립트',
    description: '직접 만든 파이썬·자동화 스크립트와 사용법',
  },
];

export function categoryBySlug(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}

export function categoryByName(name: string): Category | undefined {
  return categories.find((c) => c.name === name);
}

export function categorySlugOf(name: string): string {
  return categoryByName(name)?.slug ?? 'blog-automation';
}

export function categoryHref(name: string): string {
  return `/category/${categorySlugOf(name)}/`;
}
