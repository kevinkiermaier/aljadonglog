---
title: "글 43편에 구조화 데이터(JSON-LD)가 0건 — BlogPosting 스키마를 아직 안 넣었다"
description: "12월 23일 빌드한 HTML 54개에 application/ld+json 스크립트가 0건입니다. canonical·og 메타 태그는 있지만 BlogPosting 스키마는 아직 안 넣었습니다. 확인 명령과 지금 붙은 메타 태그, 다음에 넣을 최소 예시를 정리했습니다."
pubDate: 2026-12-23
category: "실패·보류 기록"
tags: ["보류", "구조화 데이터", "JSON-LD", "BlogPosting", "실패 기록"]
draft: false
order: 42
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>구조화 데이터에 넣을 값 대조하기</strong><p>글 하나에서 화면에 표시된 제목, 작성자, 발행일을 먼저 적습니다. 마크업을 추가한 뒤 리치 결과 테스트에서 같은 페이지를 검사하세요.</p><p class="check">화면의 날짜와 도구가 읽은 날짜가 다르면 시간대를 먼저 대조합니다. 검사 통과와 검색 노출은 별개입니다.</p></aside>

12월 21일 [공유 미리보기 태그 점검](/blog/og-twitter-preview-single-image-audit/)에서는 `<head>` 안의 `og:`·`twitter:` 메타 태그를 봤고, 12월 22일 [pubDate를 날짜만 적으면 UTC 자정이 된다](/blog/pubdate-date-only-utc-midnight/)에서는 `article:published_time` 값을 봤습니다. 오늘은 같은 `<head>` 안에서 구조화 데이터(JSON-LD)를 찾아봤습니다. 결과부터 적으면 빌드한 HTML 어디에도 없습니다.

근거는 세 가지입니다.

- 12월 23일 오늘 5편을 포함해 빌드한 `dist/`의 HTML 54개(사이트맵 53개 주소 + `404.html`)를 대상으로 했습니다.
- `grep`으로 `<script type="application/ld+json">` 태그가 들어간 파일을 찾았습니다. 결과는 0개 파일입니다.
- `src/layouts/BaseLayout.astro`와 `src/pages/blog/[slug].astro`를 읽어, 글 페이지의 `<head>`에 실제로 어떤 태그가 들어가는지 확인했습니다.

## 지금 글 페이지의 `<head>`에 있는 것

| 태그 | 있음/없음 | 값의 예(12월 22일 글) |
| --- | --- | --- |
| `<title>` | 있음 | 제목 + `\| AI 자동로그` |
| `meta name="description"` | 있음 | 글 설명 |
| `link rel="canonical"` | 있음 | `https://jadonglog.com/blog/ai-draft-paragraph-openers/` |
| `og:type`·`og:site_name`·`og:url` | 있음 | `article`, `AI 자동로그` |
| `og:title`·`og:description`·`og:image` | 있음 | 제목, 설명, `https://jadonglog.com/og.png` |
| `article:published_time` | 있음 | `2026-12-22T00:00:00.000Z` |
| `article:author` | 있음 | `케빈` |
| `twitter:card`·`twitter:title`·`twitter:image` | 있음 | `summary_large_image` |
| `<script type="application/ld+json">` | 없음 | 0건 |

메타 태그는 사람이 보는 화면 밖에서 검색엔진과 공유 미리보기에 제목·설명·날짜를 알려 주는 값입니다. 이것들은 `src/layouts/BaseLayout.astro`에서 글마다 값이 채워지도록 되어 있습니다. 반면 구조화 데이터는 `@type`으로 "이 페이지는 블로그 글이다"라는 종류까지 적어 두는 JSON 블록입니다.

## 0건인지 확인하는 명령

```bash
# 빌드한 HTML 가운데 ld+json 스크립트 태그가 든 파일 수
grep -rlF '<script type="application/ld+json"' dist --include='*.html' | wc -l
# 0

# 비교용: 빌드한 HTML 전체
find dist -name '*.html' | wc -l
# 54

# 소스 템플릿(.astro, .ts)에도 없는지
grep -rn 'ld+json' src/ --include='*.astro' --include='*.ts' | wc -l
# 0
```

`src/pages`에는 홈, 전체 글, 카테고리 목록, 카테고리별 페이지, 소개, 문의, 개인정보처리방침, 글 페이지, 404, 그리고 `rss.xml.ts`가 있습니다. 이 가운데 글 페이지는 `BaseLayout.astro`를 거치고, 그 안에는 `og:`·`twitter:`·`article:published_time` 같은 메타 태그와 canonical이 있지만 JSON-LD 스크립트는 없습니다. 그래서 HTML 54개가 전부 0건입니다.

## 다음에 넣을 최소 JSON-LD 예시

아직 넣지 않았지만, 필요할 값은 이미 프론트매터에 다 있습니다. 제목은 `title`, 요약은 `description`, 날짜는 `pubDate`, 작성자는 `케빈`, 주소는 글의 canonical URL입니다. 그 값으로 만들 최소 예시는 이렇습니다.

```json
{
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": "AI 초안 33편 문단 499개의 첫 두 단어: '이 글은' 15번, '근거는 세' 8번",
  "description": "AI 초안 33편의 문단 499개를 세어 첫 두 단어가 무엇인지 확인했습니다.",
  "datePublished": "2026-12-22T00:00:00.000Z",
  "dateModified": "2026-12-22T00:00:00.000Z",
  "author": { "@type": "Person", "name": "케빈" },
  "publisher": { "@type": "Organization", "name": "AI 자동로그" },
  "mainEntityOfPage": {
    "@type": "WebPage",
    "@id": "https://jadonglog.com/blog/ai-draft-paragraph-openers/"
  }
}
```

`datePublished`는 지금 `article:published_time`에 나가는 것과 같은 값입니다. [pubDate를 날짜만 적으면 UTC 자정이 된다](/blog/pubdate-date-only-utc-midnight/)에서 본 대로 `2026-12-22`처럼 날짜만 적으면 UTC 자정, 곧 한국 시간 오전 9시로 저장됩니다. JSON-LD에도 같은 값을 넣으면 두 곳의 날짜가 어긋나지 않습니다.

글 페이지마다 다른 값이 들어가야 하므로, 지금 구조로는 `<BaseLayout>`에 제목·날짜·주소를 넘겨 받아 `<script type="application/ld+json">` 안에 JSON을 찍는 방식이 됩니다. 글 페이지 템플릿은 이미 `post.data.title`, `post.data.description`, `post.data.pubDate`, `post.data.tags`를 넘기고 있어서, 넘길 값을 더 만드는 일보다 JSON을 안전하게 직렬화하는 쪽을 먼저 봐야 합니다. 제목에 따옴표나 역슬래시가 들어갈 수 있기 때문입니다.

## 왜 아직 넣지 않았나

- 12월 16일부터 22일까지는 글이 늘어날 때마다 생기는 문제(중복 슬러그, 날짜 정렬, 배포 불일치)를 먼저 다루느라 `<head>`는 검증만 하고 바꾸지 않았습니다.
- 넣은 뒤에 확인할 절차를 아직 정하지 않았습니다. 지금은 `grep`으로 0건인지만 보는 상태이고, JSON-LD를 넣은 다음 검증할 도구(구조화 데이터 검사 도구나 [RSS·사이트맵 검증 스크립트](/blog/rss-feed-sitemap-check-script/))도 아직 그 항목이 없습니다.
- 구조화 데이터를 넣는다고 검색 결과가 바뀐다는 보장은 없습니다. [Search Console 사이트맵 제출부터 첫 색인 확인까지](/blog/gsc-sitemap-first-indexing/)에서 본 것처럼 검색 노출은 아직 확인 전이라, 지금은 사이트 쪽에서 할 수 있는 정리부터 하는 단계입니다.

## 이 기록으로 말할 수 없는 것

- 검색 결과에 날짜·작성자 같은 추가 정보가 붙는지, 붙지 않는지는 이 사이트에서 측정하지 않았습니다.
- 다른 곳에서 쓰는 JSON-LD와 비교하지 않았고, 구조화 데이터 항목을 더 넣을지(예: 글 목록·카테고리 경로를 위한 것)도 정하지 않았습니다.
- `dist/`의 숫자는 12월 23일 오전 빌드 기준입니다. 글이 늘어나면 HTML 수는 같이 늘어납니다.

## 다음에 할 것

1. `BaseLayout.astro`에 글 페이지용 `BlogPosting` JSON-LD를 추가하고, `datePublished`·`author`·`mainEntityOfPage` 값이 기존 메타 태그와 같은지 확인합니다.
2. [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/)나 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)에 `ld+json` 유무를 세는 줄을 붙입니다. 지금은 위 `grep` 한 줄로 직접 셉니다.
3. 넣은 뒤 [로컬 빌드와 라이브 HTML 비교 스크립트](/blog/dist-live-diff-script/)로 빌드와 라이브의 차이가 없는지 봅니다.

**이어서 해보기**  
[날짜가 하루 밀리는 이유 재현하기](/blog/pubdate-date-only-utc-midnight/)
