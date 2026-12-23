---
title: "pubDate를 날짜만 적으면 UTC 자정이 된다: 화면·RSS·메타 태그의 시간대 비교"
description: "글 28편의 발행일은 모두 날짜만 적혀 있고, 그 값이 UTC 자정으로 저장돼 화면에는 한국 시간 09:00, RSS에는 GMT 00:00:00, 메타 태그에는 T00:00:00.000Z로 나옵니다. 세 곳을 라이브 페이지에서 대조하고 사이트맵에 lastmod가 없는 것도 확인했습니다."
pubDate: 2026-12-21
category: "블로그 자동화"
tags: ["pubDate", "시간대", "RSS", "Astro", "블로그 자동화"]
draft: false
order: 32
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>날짜가 하루 밀리는 이유 재현하기</strong><p>2026-12-23T00:00:00Z와 2026-12-23T00:00:00+09:00을 각각 UTC로 표시해 보세요.</p><details><summary>파이썬으로 UTC 날짜 확인하기</summary><pre>from datetime import datetime, timezone
d = datetime.fromisoformat(&quot;2026-12-23T00:00:00+09:00&quot;)
print(d.astimezone(timezone.utc).date())  # 2026-12-22</pre></details><p class="check">첫 값은 23일 0시, 둘째 값은 22일 15시입니다. 달력 날짜만 필요한 값인지 실제 발행 시각인지부터 정하세요.</p></aside>

이 사이트 글의 프론트매터에는 `pubDate: 2026-12-20`처럼 날짜만 적습니다. 그런데 빌드하면 같은 값이 세 곳에 다르게 찍힙니다. 화면에는 "2026년 12월 20일", RSS에는 `Sun, 20 Dec 2026 00:00:00 GMT`, 메타 태그에는 `2026-12-20T00:00:00.000Z`입니다. 왜 이렇게 되는지 코드와 라이브 출력으로 확인했습니다.

근거는 세 가지입니다.

- 2026년 12월 21일, 라이브 글 페이지 HTML과 `/rss.xml`, `/sitemap-0.xml`을 직접 요청해 확인했습니다.
- 저장소의 `src/content.config.ts`, `src/lib/posts.ts`, `src/pages/rss.xml.ts`, `src/layouts/BaseLayout.astro`를 읽었습니다.
- 28편 프론트매터의 `pubDate` 28개 모두 시간이나 시간대 표기 없이 날짜만 있는 것을 확인했습니다.

## 세 곳에 찍히는 값

| 위치 | 출력 | 개수 |
| --- | --- | --- |
| 화면 `<time datetime>` | `2026-12-20T00:00:00.000Z` | 28/28 UTC 자정 |
| 화면 표시 글자 | 2026년 12월 20일 | 28/28 |
| RSS `<pubDate>` | `Sun, 20 Dec 2026 00:00:00 GMT` | 28/28 UTC 00:00:00 |
| 메타 `article:published_time` | `2026-12-20T00:00:00.000Z` | 28/28 |
| 사이트맵 `<lastmod>` | 없음 | 0/37 주소 |

## 왜 UTC 자정이 되나

1. `src/content.config.ts`에서 `pubDate`를 `z.coerce.date()`로 받습니다. 문자열 `"2026-12-20"`을 JavaScript `Date`로 바꿉니다.
2. 날짜만 있는 ISO 형식(`YYYY-MM-DD`)은 ECMAScript 규칙상 **UTC 자정**으로 해석됩니다. 시간대를 적지 않았기 때문입니다.
3. `src/lib/posts.ts`의 `isoDate()`는 `toISOString()`이라 항상 UTC로 `Z`를 붙입니다. 화면의 `<time datetime>`과 `article:published_time`이 이 값을 씁니다.
4. 같은 파일의 `formatDate()`는 `Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul' })`입니다. UTC 자정에 9시간을 더하면 한국 시간 오전 9시이고, 날짜만 표시하니 같은 "2026년 12월 20일"이 됩니다.
5. RSS는 `@astrojs/rss`가 이 `Date`를 RFC 822 형식으로 GMT에 맞춰 씁니다.

날짜가 하루 밀리지 않는 이유는 두 가지가 맞아떨어졌기 때문입니다. 한국 시간이 UTC보다 9시간 빠르고, 표시할 때 시간대를 한국으로 지정했습니다. 만약 표시 시간대가 UTC보다 뒤인 지역이었다면 UTC 자정은 전날이 됩니다.

## 같은 날 5편은 RSS에서 구분이 안 된다

- 12월 20일 글 5편의 RSS `<pubDate>`는 모두 `Sun, 20 Dec 2026 00:00:00 GMT`로 같습니다. 28편 전체가 00:00:00 GMT입니다.
- 사이트 목록은 `pubDate`가 같으면 `order` 오름차순으로 정렬합니다(`src/lib/posts.ts`). 그래서 화면의 순서는 정해져 있습니다.
- RSS 항목 순서도 이 정렬을 그대로 따르지만, pubDate만 보는 피드 리더는 같은 날 5편의 순서를 pubDate로는 구분할 수 없습니다.

## 사이트맵에는 시각이 아예 없다

`/sitemap-0.xml`의 주소 37개 중 `<lastmod>`가 붙은 주소는 0개입니다. 글을 나중에 고쳐도 검색엔진에 "언제 바뀌었는지" 알려 줄 값이 사이트맵에 없습니다. [Search Console 사이트맵 제출부터 첫 색인 확인까지](/blog/gsc-sitemap-first-indexing/)에서 사이트맵을 제출할 때는 이 값을 따로 보지 않았는데, 오늘 세어 보니 0개였습니다. 변경 여부는 [사이트맵 스냅샷 비교 스크립트](/blog/sitemap-snapshot-diff-script/)처럼 주소 목록을 비교하는 쪽으로 확인하고 있습니다.

## 지금의 규칙과 남은 것

- 새 글은 [새 글 파일 만들기 스크립트](/blog/new-post-frontmatter-generator/)가 한국 시간 날짜를 `YYYY-MM-DD`로 적습니다. 위 계산대로 달력 날짜는 한국 날짜와 같습니다.
- 시간까지 적어야 할 일이 생기면(예: 오전 0시 30분 발행) 날짜만 쓰는 규칙을 깨야 합니다. 시간대 표기(`+09:00`) 없이 시각을 적으면 이번처럼 UTC로 해석돼 9시간 어긋납니다.
- 다시 빌드했을 때의 수정 시각이나 `lastmod`를 넣을지는 아직 정하지 않았습니다.
- 피드 값은 [RSS 피드 검증 스크립트](/blog/rss-feed-sitemap-check-script/)로 배포 후 세고, 공유 미리보기 쪽 메타 태그는 [공유 미리보기 태그 점검](/blog/og-twitter-preview-single-image-audit/)에 함께 적었습니다.

**이어서 해보기**  
[구조화 데이터에 넣을 값 대조하기](/blog/no-json-ld-structured-data-yet/)
