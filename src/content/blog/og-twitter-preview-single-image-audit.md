---
title: "공유 미리보기 태그 점검: 사이트맵 37개 주소가 모두 같은 og.png 한 장을 쓴다"
description: "글 28편을 포함한 라이브 주소 37개의 og:image·twitter 카드·canonical을 직접 확인했습니다. 모든 주소가 같은 1200×630 og.png 한 장을 쓰는 상태와, 공유했을 때 생기는 일, 글마다 다른 이미지를 주려면 먼저 정할 것을 정리했습니다."
pubDate: 2026-12-21
category: "블로그 자동화"
tags: ["OG 이미지", "메타 태그", "Astro", "이미지", "블로그 자동화"]
draft: false
order: 29
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>공유 미리보기가 구별되는지 확인하기</strong><p>같은 카테고리의 두 글을 메신저의 내 대화창에 붙여 넣고 제목과 대표 이미지가 어떻게 보이는지 비교하세요.</p><p class="check">이미지가 같다면 작은 화면에서 잘리는 제목 앞부분만으로도 두 글을 구분할 수 있는지 확인합니다.</p></aside>

글 주소를 카카오톡이나 슬랙에 붙이면 제목과 설명, 썸네일이 뜹니다. 이 미리보기가 어디서 오는지 확인한 적은 없었습니다. 오늘 사이트맵에 실린 주소 37개를 모두 요청해서 `<head>`에 들어 있는 공유용 메타 태그를 세어 봤습니다.

근거는 세 가지입니다.

- 2026년 12월 21일 오전, 라이브 `https://jadonglog.com/sitemap-0.xml`의 주소 37개(블로그 글 28편 + 홈·목록·카테고리 5개·연락처·개인정보 9개)를 직접 요청해 HTML의 `<head>`를 확인했습니다. 오늘 5편을 쓰기 전 기준입니다.
- 저장소 `src/layouts/BaseLayout.astro`와 `public/` 폴더를 함께 읽었습니다.
- `public/og.png`는 파일을 직접 열어 1200×630, 20,841바이트인 것을 확인했습니다.

## 확인한 값

| 항목 | 결과 |
| --- | --- |
| 사이트맵 주소 | 37개 (글 28, 나머지 9) |
| canonical이 자기 주소와 같은 페이지 | 37/37 |
| `og:image`가 있는 페이지 | 37/37 |
| `og:image`가 `https://jadonglog.com/og.png`인 페이지 | 37/37 |
| `twitter:card`가 `summary_large_image`인 페이지 | 37/37 |
| 글 페이지의 `og:type` | 28/28 `article` (나머지 9개는 `website`) |
| 글 페이지의 `article:published_time`·`article:author` | 28/28 있음 |
| `og:image:width`·`height`·`alt`·`type` | 37개 모두 없음 |

`BaseLayout.astro`를 보면 `og:image`와 `twitter:image`가 상수 하나(`/og.png`)로 박혀 있습니다. 글 제목이나 슬러그를 쓰지 않습니다. 그래서 어떤 글을 공유해도 미리보기 그림이 같습니다. 글 28편은 물론 홈과 카테고리 페이지까지 37개 주소가 전부 같은 그림입니다.

## 공유했을 때 무엇이 보이나

- `og:title`은 글 제목 뒤에 " | AI 자동로그"가 붙습니다. 예를 들어 "Cloudflare Workers 정적 자산 URL 규칙: 슬래시 307·대문자 404를 직접 요청해 봤다 | AI 자동로그"입니다.
- `og:description`은 홈 카드에 쓰는 description과 같은 값입니다.
- 이미지는 1200×630 PNG 한 장이고, `og:image:alt`가 없어서 그림에 무엇이 있는지 기계가 읽을 설명도 없습니다.
- 사이트에 있는 이미지 파일은 `public/favicon.svg`와 `public/og.png` 두 개뿐입니다. 본문 이미지가 0장인 상태는 [글 23편에 본문 이미지가 0장](/blog/blog-posts-zero-images-audit/)에서 적었는데, 공유용 이미지도 한 장뿐인 셈입니다.

## 왜 문제인가

글이 33편이 되면 목록에서 제목과 함께 보이는 썸네일이 전부 똑같습니다. 독자 입장에서는 어떤 글이 새 글인지 그림만으로 구분되지 않습니다.

파일을 나중에 바꾸는 방법도 조심해야 합니다. `/og.png` 응답 헤더를 보면 `cache-control: public, max-age=0, must-revalidate`이고 `cf-cache-status: HIT`였습니다. 같은 주소의 파일을 갈아 끼우면 Cloudflare나 외부 서비스 캐시에 예전 그림이 한동안 남을 수 있습니다. 글마다 그림을 따로 두면 이 문제도 피할 수 있습니다.

## 글마다 다른 이미지를 주려면

아직 정한 것은 없고, 만들려면 아래를 먼저 정해야 합니다.

1. `BaseLayout.astro`에 이미지 주소를 받는 prop을 추가하고, 글 frontmatter에서 넘길지
2. 파일 이름 규칙: `/og/<슬러그>.png`처럼 글마다 새 주소를 쓸지
3. 그림 형식: 글 제목을 넣은 1200×630 PNG를 빌드할 때 만들지, 미리 만들어 두는지. 제목이 긴 글(현재 최대 59자)의 줄바꿈과 한글 글꼴도 정해야 합니다.
4. 이미지가 없는 글에 지금의 `og.png`를 그대로 쓸지

주소 규칙을 정할 때는 [Cloudflare Workers 정적 자산 URL 규칙](/blog/cloudflare-static-assets-url-rules/)에서 확인한 슬래시·대소문자 처리 기준을 그대로 따라야 합니다.

공유 미리보기에 쓰이는 설명 문장의 길이는 [AI 초안 28편 제목·설명 길이 점검](/blog/ai-draft-28-title-description-lengths/)에 따로 셌습니다. 날짜 메타 태그(`article:published_time`) 쪽은 [pubDate를 날짜만 적으면 UTC 자정이 된다](/blog/pubdate-date-only-utc-midnight/)에, 피드에 실리는 값은 [RSS 피드 검증 스크립트](/blog/rss-feed-sitemap-check-script/)에 적었습니다. 발행 전 점검([발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/))의 11개 항목에도 공유용 메타 태그 검사는 없습니다.

**이어서 해보기**  
[어떤 장면을 캡처할까?](/blog/blog-posts-zero-images-audit/)
