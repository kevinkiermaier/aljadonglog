---
title: "사이트맵 59개 주소에 lastmod가 없다: 고친 글 43편의 수정 날짜를 알릴 수 없다"
description: "12월 25일 라이브 sitemap-0.xml의 59개 주소에 lastmod·changefreq·priority가 하나도 없었습니다. 전날 고친 글 43편의 수정 날짜도 사이트맵에는 없습니다. 응답과 설정을 확인한 기록, 아직 고치지 않은 이유, 넣으려면 정해야 할 것을 정리했습니다."
pubDate: 2026-12-25
category: "실패·보류 기록"
tags: ["사이트맵", "lastmod", "보류", "실패 기록", "Astro"]
draft: false
order: 50
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>사이트맵에 날짜가 붙었는지 세기</strong><p>아래 명령은 사이트맵 주소 수와 `lastmod` 개수를 각각 셉니다.</p><pre>curl -s https://jadonglog.com/sitemap-0.xml | grep -o '&lt;loc&gt;' | wc -l
curl -s https://jadonglog.com/sitemap-0.xml | grep -o '&lt;lastmod&gt;' | wc -l</pre><p class="check">첫 수가 주소 수, 둘째 수가 수정 날짜가 붙은 주소 수입니다. 둘째 수가 0이면 날짜 정보가 하나도 없는 것입니다.</p></aside>

12월 24일 새벽 소유자가 43편의 글을 고쳤습니다. 제목을 바꾼 글이 8편이고, 43편 전체에 실습 예시 상자와 이어서 해보기 링크를 더했습니다. 이 사실은 [매일 5편 발행 9일째 점검](/blog/daily-five-posts-day9-review/)에 적어 두었습니다. 그런데 이렇게 글을 고쳐도 검색엔진에 그 사실을 알려 줄 수단이 있는지 확인한 적이 없었습니다. 사이트맵에는 마지막 수정 날짜를 적는 `lastmod`라는 값이 있습니다. 오늘 라이브 사이트맵에서 이 값을 찾아봤고, 59개 주소 어디에도 없었습니다.

근거는 네 가지입니다.

- 2026년 12월 25일 오전, `https://jadonglog.com/sitemap-0.xml`과 `sitemap-index.xml`에 직접 요청해 `lastmod`, `changefreq`, `priority`가 나오는 횟수를 셌습니다.
- `astro.config.mjs`의 사이트맵 설정과 `package.json`에 적힌 `@astrojs/sitemap` 버전(^3.7.8, 설치된 버전 3.7.8)을 확인했습니다.
- `node_modules/@astrojs/sitemap/dist/schema.js`에서 사이트맵 도구가 받는 설정 항목을 확인했습니다.
- `git show --stat b2b60a6`과 파일별 커밋 횟수로 고친 글 수를 셌습니다.

## 확인한 것

| 확인 항목 | 결과 |
| --- | --- |
| `sitemap-0.xml` 주소 수 | 59개 |
| `lastmod`가 붙은 주소 | 0개 |
| `changefreq`가 붙은 주소 | 0개 |
| `priority`가 붙은 주소 | 0개 |
| `sitemap-index.xml`의 `lastmod` | 0개 |
| 주소 한 줄의 모양 | `<url><loc>https://jadonglog.com/</loc></url>` |

59개는 글 48편과 고정 페이지 11개입니다. 고정 페이지는 홈, `/about/`, `/blog/`, `/category/`, 카테고리 4개, `/contact/`, `/privacy/`, `/terms/`입니다. [발행 뒤 숫자 대조 스크립트](/blog/publish-count-consistency-script/)에서 확인한 59와 같은 수입니다.

## 왜 비어 있나

사이트맵은 Astro의 `@astrojs/sitemap` 도구가 빌드 때 만듭니다. 설정 파일 `astro.config.mjs`에서 사이트맵에 넘긴 값은 하나뿐입니다.

```js
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
```

`filter`는 어떤 주소를 넣을지 정하는 항목입니다. 이 도구가 받는 설정에는 `lastmod`, `changefreq`, `priority`, `serialize`가 따로 있습니다. `lastmod`는 날짜 값을, `serialize`는 주소마다 다른 값을 붙이는 함수를 받습니다. 설정에 이 항목들이 없으면 도구는 날짜를 쓰지 않습니다. grep으로 센 0개는 이 설정과 맞습니다.

## 고친 글은 있지만 사이트맵은 그대로다

파일별로 `git log`를 세어 보면 48편 가운데 43편이 커밋 두 개에 나옵니다. 처음 발행한 커밋과, 12월 24일 01시 14분의 커밋 `b2b60a6`입니다. 이 커밋 하나에서 바뀐 블로그 글 파일이 43개입니다. 나머지 5편은 12월 24일 오전에 새로 쓴 글이라 커밋이 하나뿐입니다.

글 페이지에도 수정 날짜는 없습니다. 글 머리에는 발행일만 `<time>` 태그로 찍히고, 구조화 데이터는 아직 0건입니다([글 43편에 구조화 데이터(JSON-LD)가 0건](/blog/no-json-ld-structured-data-yet/)). RSS의 `pubDate`도 처음 발행한 날짜 그대로입니다. 지금 이 사이트에서 "이 글은 언제 고쳤다"고 말하는 곳은 사이트맵, 글 페이지, RSS 어디에도 없습니다.

## 아직 고치지 않은 이유

원인은 설정 한 줄이지만 오늘 손대지 않았습니다. 이유는 세 가지입니다.

- 오늘 정기 발행에서 저장소에 올리는 것은 새 글 5편 파일입니다. 설정 파일을 함께 고치면 [매일 5편 발행 루틴](/blog/daily-five-posts-preflight-checks/)에서 눈으로 보고 승인하던 범위 밖의 변경이 됩니다.
- 날짜를 어디서 가져올지 정하지 못했습니다. 프론트매터에 `updated` 같은 필드를 새로 만들려면 [글 형식 검사](/blog/new-post-frontmatter-generator/)와 48편의 프론트매터를 함께 봐야 합니다. 반대로 git의 마지막 커밋 날짜를 쓰려면 빌드가 git 기록에 의존하게 됩니다.
- `lastmod`를 모든 주소에 같은 날짜로 붙이는 설정도 있습니다. 이 경우 오늘 고치지 않은 글까지 오늘 고친 것처럼 적히므로, 정확한 날짜를 알려 주려던 목적과 어긋납니다.

## 확인하지 못한 것

- Search Console이 이 사이트맵을 어떻게 읽고 있는지는 이 글에서 화면을 보지 않았습니다.
- `lastmod`가 없을 때 색인이 늦어지는지, 얼마나 불리한지는 측정하지 않았습니다. 사이트에는 방문자·색인 지표를 볼 수단이 없습니다([방문자 수를 볼 수단이 없다](/blog/no-analytics-four-days/)).
- 고치지 않았으므로 `lastmod`를 넣은 뒤의 결과도 아직 모릅니다.

## 다음에 할 것

1. 날짜의 출처를 하나 고릅니다. 프론트매터 필드와 git 커밋 날짜 중 어느 쪽이 이 사이트에서 관리하기 쉬운지 비교합니다.
2. 고른 뒤 `serialize`에서 글 주소(`/blog/…/`)에만 `lastmod`를 붙이고, 빌드 결과 `sitemap-0.xml`에 날짜가 몇 개 붙었는지 위 명령으로 셉니다. 오늘 5편을 더한 주소 59개가 64개가 되어도 날짜 필드는 여전히 0개입니다.
3. `sitemap-index.xml`의 `lastmod`도 함께 채워지는지 봅니다.

**이어서 해보기**  
[사이트맵 스냅샷 비교 스크립트: 어제와 달라진 주소만 골라 보여 주기](/blog/sitemap-snapshot-diff-script/)
