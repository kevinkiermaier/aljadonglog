---
title: "매일 5편 발행 루틴에 넣은 사전 점검 6가지: 주제·슬러그 중복을 먼저 막는다"
description: "글 13편이 18편이 되는 동안 매일 5편을 올리는 루틴에서 먼저 확인하는 6가지를 정리했습니다. 파일명이 곧 주소가 되는 Astro glob 로더 구조, 중복 슬러그가 오류 없이 기존 글을 덮어쓰는 이유, 카테고리 이름 오타가 조용히 넘어가는 지점을 코드와 함께 담았습니다."
pubDate: 2026-12-18
category: "블로그 자동화"
tags: ["Astro", "글 발행", "슬러그", "루틴", "블로그 자동화"]
draft: false
order: 14
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>발행 전 검사가 막아야 할 실수</strong><p>작업 사본에서 표지 이미지의 파일명 한 글자만 바꾸고 검사를 돌려 보세요.</p><p class="check">어떤 글의 어떤 경로가 잘못됐는지 보여 주는지 확인하고 원래 이름으로 되돌린 뒤 다시 검사합니다.</p></aside>

하루에 글 5편을 올리기 시작하면 사고는 대개 글 내용이 아니라 **파일 이름과 날짜**에서 납니다. 12월 16일과 17일에 각각 5편을 올려 13편이 됐고, 12월 18일에 5편을 더해 18편이 됩니다. 세 번 반복하면서 같은 실수를 두 번 했고, 그때마다 빌드가 알려 주지 않아서 직접 찾아야 했습니다.

이 글은 매일 5편을 올리는 루틴에서 **글을 쓰기 전에 먼저 보는 점검 6가지**를 정리한 것입니다. 근거는 이 저장소의 설정 파일(`src/content.config.ts`, `src/lib/posts.ts`, `src/lib/categories.ts`)과 12월 16~17일에 실제로 겪은 일입니다. 사이트 구조는 이 블로그와 같고, Astro의 콘텐츠 컬렉션을 쓰는 사이트라면 점검 항목도 거의 같습니다.

## 1. 파일명이 곧 주소다

이 블로그의 콘텐츠 컬렉션은 파일 이름에서 주소를 만듭니다.

```ts
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    order: z.number().default(100),
  }),
});
```

글 목록의 링크는 `post.id`로 만듭니다.

```ts
export function postHref(post: Post): string {
  return `/blog/${post.id}/`;
}
```

glob 로더에서 `id`는 `base` 기준 상대 경로에서 확장자를 뺀 값입니다. 그래서 `src/content/blog/gsc-sitemap-first-indexing.md`는 `/blog/gsc-sitemap-first-indexing/`이 됩니다. 프론트매터에 따로 `slug`를 두지 않은 이유가 이것입니다. **주소를 바꾸고 싶으면 파일 이름을 바꿔야 하고, 파일 이름을 바꾸면 주소가 바뀝니다.** 그래서 파일 이름은 발행한 뒤에 손대지 않는 값으로 취급합니다.

## 2. 슬러그 중복은 오류가 아니라 덮어쓰기다

가장 위험한 점검 항목입니다. 같은 이름으로 파일을 하나 더 만들면 빌드는 성공하고 오류도 나지 않습니다. 그냥 기존 파일이 새 내용으로 바뀝니다.

글 수로 확인할 수 있습니다. 13편인 상태에서 5편을 새로 썼는데 그중 하나가 기존 이름과 같았다면, 발행 뒤 사이트는 **17편**이 됩니다. 18편이 아니라요. 그리고 5편 중 1편은 조용히 사라진 것처럼 보이지만, 실제로는 12월 16일에 쓴 글이 오늘 내용으로 교체된 것입니다. 원래 글이 무엇이었는지는 git 기록을 열기 전에는 알 수 없습니다.

그래서 글을 쓰기 전에 파일 이름 목록을 먼저 뽑습니다.

```bash
ls src/content/blog/*.md | xargs -n1 basename | sed 's/\.md$//'
```

이걸 새 글의 슬러그 다섯 개와 눈으로 대조합니다. 대조를 자동으로 하려고 [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/)에 검사를 하나 더 붙일 예정인데, 아직은 손으로 합니다. 5편이면 30초 걸리는 일입니다.

## 3. 같은 날짜 글이 5편이면 순서는 order로 정해진다

정렬 코드는 이렇게 생겼습니다.

```ts
return posts.sort((a, b) => {
  const diff = b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
  if (diff !== 0) return diff;
  const orderDiff = (a.data.order ?? 100) - (b.data.order ?? 100);
  if (orderDiff !== 0) return orderDiff;
  return a.id.localeCompare(b.id);
});
```

날짜가 다르면 날짜 내림차순, **같은 날짜면 `order` 오름차순**입니다. 같은 날 5편을 올리면 `order`가 없을 때는 `id` 알파벳순으로 나옵니다. 그러면 오늘 쓴 5편의 순서가 의도와 상관없이 정해지고, 홈 맨 위에 걸리는 대표 글도 뜻밖의 글이 됩니다. 홈은 목록의 첫 글을 크게 보여 주기 때문입니다.

`order`가 없을 때 기본값은 100입니다. 5편 전부 기본값이면 결국 `id` 순서로 돌아갑니다. 그래서 발행할 때마다 `order`를 **기존 최댓값 다음 번호부터** 매깁니다. 12월 17일까지 13편의 `order`는 1~13이었고, 오늘 5편은 14~18입니다.

```bash
grep -h '^order:' src/content/blog/*.md | sort -t: -k2 -n | tail -3
```

## 4. 카테고리 이름 한 글자 오타는 조용히 넘어간다

카테고리는 네 개이고, 목록·필터·카테고리 페이지의 경로는 이름에서 나옵니다.

```ts
export function categorySlugOf(name: string): string {
  return categoryByName(name)?.slug ?? 'blog-automation';
}
```

이름이 네 개 중 어디에도 없으면 **예외를 던지지 않고 `blog-automation`을 돌려줍니다.** 프론트매터에 `AI 도구 실험` 대신 `AI도구 실험`이라고 쓰면, 글이 빌드에 실패하는 게 아니라 블로그 자동화 카테고리로 분류됩니다. 글은 정상으로 보이고, 카테고리 개수만 조금 이상해집니다.

점검 방법은 단순합니다. 발행 전에 카테고리 값만 뽑아 네 개와 대조합니다.

```bash
grep -h '^category:' src/content/blog/*.md | sort | uniq -c
```

12월 17일 기준 결과는 `블로그 자동화` 4편, `AI 도구 실험` 3편, `실패·보류 기록` 3편, `자동화 스크립트` 3편이었습니다. 오늘 5편을 더하면 5·4·4·5가 됩니다. 네 카테고리의 편차를 1편 안쪽으로 두는 것이 지금 정한 배분 규칙입니다. 특정 카테고리만 10편씩 쌓이면 홈의 첫 화면이 한 종류 글로 채워지기 때문입니다.

## 5. 주제 중복은 제목이 아니라 검색 의도로 본다

슬러그가 달라도 같은 것을 묻는 글 두 편은 서로 손해입니다. 독자에게는 같은 내용이 두 번 보이고, 검색엔진에는 어느 쪽을 보여 줄지 판단할 근거가 줄어듭니다. 이런 현상을 키워드 잠식이라고 부르는데, **제 사이트에서 실제로 순위가 어떻게 갈리는지는 아직 측정하지 않았습니다.** 지금은 규칙으로 미리 막는 단계입니다.

지금까지 쓴 13편을 주제 단위로 늘어놓으면 이렇게 됩니다.

| 슬러그 | 카테고리 | 다루는 것 |
| --- | --- | --- |
| astro-cloudflare-deploy-3-blocks | 블로그 자동화 | 배포에서 막힌 세 지점 |
| cloudflare-workers-github-auto-deploy | 블로그 자동화 | GitHub 자동 배포 구조 |
| gsc-sitemap-first-indexing | 블로그 자동화 | 사이트맵 제출과 색인 확인 |
| adsense-before-ad-code | 블로그 자동화 | 애드센스 코드 전 사이트 점검 |
| claude-vs-codex-blog-workflow | AI 도구 실험 | 두 도구의 비용·속도 비교 |
| make-vs-n8n-vs-python-automation | AI 도구 실험 | 자동화 도구 선택 |
| ai-draft-tells-six-patterns | AI 도구 실험 | 초안 문장 패턴 |
| adsense-low-value-content-checklist | 실패·보류 기록 | 가치 없는 콘텐츠 거절 |
| naver-adpost-hold-5-blogs | 실패·보류 기록 | 애드포스트 보류 점검 |
| no-node-build-portable-node | 실패·보류 기록 | node 없는 환경의 빌드 |
| naver-upload-kit-python | 자동화 스크립트 | 붙여넣기용 업로드 키트 |
| adsense-revenue-reverse-calculator | 자동화 스크립트 | 목표 수익 역산 |
| python-publish-checklist-script | 자동화 스크립트 | 발행 전 점검 스크립트 |

새 글 5편을 정할 때 이 표를 보고 **이미 다룬 주제와 겹치지 않는 것**을 고릅니다. 겹치는 주제를 더 깊게 쓸 값어치는 있지만, 그럴 때는 새 글이 아니라 기존 글을 고치는 쪽을 택합니다. 제목과 설명이 검색 결과에서 경쟁하지 않게 하려는 것입니다.

## 6. 사전 점검 6가지

정리하면 발행 전에 보는 것은 여섯 가지입니다. 전부 명령 한 줄이나 눈으로 30초면 끝나는 것들입니다.

| 점검 | 확인 방법 | 놓쳤을 때 |
| --- | --- | --- |
| 슬러그 중복 | 파일 이름 목록과 대조 | 기존 글이 조용히 덮어써짐 |
| 파일 이름 형식 | 영문 소문자·하이픈인지 | 한글 주소가 되거나 링크가 깨짐 |
| `order` | 기존 최댓값 다음 번호 | 같은 날 글 순서가 알파벳순 |
| 카테고리 이름 | 네 개와 정확히 일치 | 다른 카테고리로 조용히 분류됨 |
| 주제 중복 | 기존 13편 주제표와 대조 | 같은 검색어를 두 글이 나눠 가짐 |
| 내부 링크 | `/blog/{슬러그}/`가 실존하는지 | 404 |

마지막 항목은 스크립트가 잡아 줍니다. 앞의 다섯 개는 아직 사람이 봅니다. 자동화 순서를 정한다면 슬러그 중복과 카테고리 오타부터 넣는 게 맞습니다. 이 둘은 빌드가 침묵하는 종류의 실수라서, 사람이 봐야만 발견됩니다.

## 오늘 18편이 되고 나서 확인할 것

발행 뒤에는 홈의 기준일과 글 수를 봅니다. 기준일은 **목록의 첫 글 날짜**라서, 오늘 글이 하나라도 들어가면 `2026년 12월 18일`로 바뀌어야 합니다.

```bash
curl -s https://jadonglog.com/ | grep -oE '글 <strong>[0-9]+편|20[0-9]{2}년 [0-9]{1,2}월 [0-9]{1,2}일' | head -3
```

글 수가 18편이 아니면 슬러그 중복이나 `draft: true`를 먼저 의심합니다. `draft`는 스키마 기본값이 `false`라서, 값을 아예 빼면 발행됩니다. 초안으로 두려던 글이 목록에 올라오는 쪽이 더 흔한 사고입니다.

아직 확인하지 못한 것은 이 루틴이 검색 결과에 어떤 영향을 주는지입니다. 하루 5편이라는 속도가 색인에 도움이 되는지 해가 되는지는 Search Console에 데이터가 쌓여야 판단할 수 있고, 지금은 제출한 지 하루이틀 지난 상태입니다. 그 결과는 [사이트맵 제출과 색인 확인 순서](/blog/gsc-sitemap-first-indexing/)에 이어서 적을 예정입니다.

**이어서 해보기**  
[발행 체크리스트의 최소 테스트](/blog/python-publish-checklist-script/)
