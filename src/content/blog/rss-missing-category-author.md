---
title: "RSS 53개 항목에 카테고리 태그가 없다: 피드에 빠진 필드 3개"
description: "12월 26일 rss.xml 항목 53개의 태그를 셌습니다. title·link·guid·description·pubDate 5개뿐이고 category·author는 0개입니다. channel에 없는 lastBuildDate·image와 rss.xml.ts가 받는 필드를 정리했습니다."
pubDate: 2026-12-26
category: "실패·보류 기록"
tags: ["RSS", "피드", "보류", "실패 기록", "블로그 자동화"]
draft: false
order: 55
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>피드에서 태그 개수 세기</strong><p>아래 두 명령은 라이브 피드에서 <code>category</code> 태그 수와 <code>item</code> 수를 각각 셉니다.</p><pre>curl -s https://jadonglog.com/rss.xml | grep -o '&lt;category' | wc -l
curl -s https://jadonglog.com/rss.xml | grep -o '&lt;item&gt;' | wc -l</pre><p class="check">첫 수가 0이고 둘째 수가 글 수와 같으면, 항목마다 분류 태그가 하나도 없는 상태입니다.</p></aside>

사이트에는 `https://jadonglog.com/rss.xml`에 RSS 피드가 있습니다. [RSS 피드 검증 스크립트](/blog/rss-feed-sitemap-check-script/)로 항목 수와 링크가 사이트맵과 맞는지 확인하고 있고, 12월 21일 [pubDate를 날짜만 적으면 UTC 자정이 된다](/blog/pubdate-date-only-utc-midnight/)에서는 RSS에 찍히는 날짜를 봤습니다. 그때는 항목이 몇 개이고 날짜가 어떤 값인지만 봤지, 항목마다 어떤 태그가 붙어 있는지는 세지 않았습니다. 오늘 그 부분을 열어 봤더니 항목 53개 어디에도 분류를 적는 `<category>` 태그가 없었습니다.

근거는 네 가지입니다.

- 2026년 12월 26일 오전, 오늘 5편을 배포하기 전 `https://jadonglog.com/rss.xml`에 직접 요청해 받은 응답을 그대로 셌습니다. 항목은 53개입니다.
- 피드를 만드는 코드 `src/pages/rss.xml.ts`와 설치된 `@astrojs/rss` 패키지 4.0.20의 타입 정의(`dist/index.d.ts`)와 출력 코드(`dist/index.js`)를 확인했습니다.
- 태그의 뜻과 선택 여부는 rssboard.org의 RSS 2.0 명세 원문에서 확인했습니다.
- 아래 명령과 표는 직접 실행하고 센 결과 그대로입니다. 오늘 배포 뒤에는 항목이 58개가 됩니다. 필드를 만드는 코드를 고치지 않으므로 태그 구성은 그대로입니다.

## 항목에는 다섯 개 태그만 붙어 있다

| 태그 | 항목 53개 중 붙은 수 |
| --- | --- |
| `title` | 53 |
| `link` | 53 |
| `guid` | 53 |
| `description` | 53 |
| `pubDate` | 53 |
| `category` | 0 |
| `author` | 0 |
| `enclosure` | 0 |
| `content:encoded` | 0 |

다섯 개 태그가 항목 전부에 똑같이 붙어 있고, 나머지는 하나도 없습니다. 채널(`<channel>`)에는 `title`, `description`, `link`, `language` 네 개가 있고 `lastBuildDate`와 `image`가 없습니다.

| channel 태그 | 있음/없음 |
| --- | --- |
| `title`·`description`·`link` | 있음 |
| `language` (`ko`) | 있음 |
| `lastBuildDate` | 없음 |
| `image` | 없음 |
| `atom:link rel="self"` | 없음 (RSS 2.0 명세 밖의 Atom 확장 태그) |

피드 리더는 `title`과 `link`만으로 글 목록을 그립니다. 그래서 이 상태에서도 글은 보입니다. 없는 것은 피드 안에서 글을 분류하고 날짜를 알려 주는 쪽입니다.

## rss.xml.ts는 네 값만 넘긴다

`src/pages/rss.xml.ts`의 항목 부분은 이렇습니다.

```ts
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link: `/blog/${post.id}/`,
    })),
    customData: '<language>ko</language>',
```

글 파일의 프론트매터에는 `category`와 `tags`가 있는데, 위 코드는 `title`, `pubDate`, `description`, `link` 네 값만 항목에 넘깁니다. `category`라는 이름은 RSS 태그 이름과 같지만 여기서는 쓰이지 않습니다.

`@astrojs/rss` 4.0.20의 항목 타입에는 `categories`(문자열 배열), `author`(작성자 이메일 주소), `enclosure`, `customData`가 있습니다. 출력 코드는 `categories`가 배열이면 항목의 `category`로, `author`가 문자열이면 `author`로 그대로 옮깁니다. 지금 코드에는 이 값들을 넣는 줄이 없습니다.

## 명세에서는 선택 항목이다

RSS 2.0 명세는 `<category>`를 `<item>`의 선택 하위 요소로 두고, "필요한 만큼 여러 개 넣어도 된다"고 적습니다. `<author>`도 선택 항목이고 값은 작성자의 이메일 주소입니다. 같은 문단에 "한 사람이 쓰는 블로그라면 `<author>` 요소를 빼는 것이 이치에 맞다"는 문장이 있습니다. 이 사이트 글은 모두 케빈 한 사람이 쓰므로, `author`가 없는 것은 명세가 말하는 경우에 해당합니다.

`<lastBuildDate>`는 채널 내용이 마지막으로 바뀐 시각을 적는 항목이고, `<image>`는 채널을 나타내는 그림입니다. 명세는 `image` 안의 `url`이 GIF·JPEG·PNG 그림이어야 하고 너비 최대값이 144, 높이 최대값이 400이라고 적습니다. 사이트에 있는 그림은 1200×630 크기의 `og.png`와 SVG 파비콘뿐이라, 그대로는 기준에 맞지 않습니다.

## 아직 넣지 않은 이유

코드를 조금만 고치면 되지만 오늘은 손대지 않았습니다.

- 오늘 정기 발행에서 저장소에 올리는 것은 새 글 5편의 마크다운 파일뿐입니다. [사이트맵 lastmod 기록](/blog/sitemap-no-lastmod-yet/)에서 설정 파일을 그날 같이 고치지 않은 것과 같은 이유로, 피드를 만드는 코드는 범위 밖으로 두었습니다.
- `category`에 무엇을 넣을지 정하지 않았습니다. 카테고리 이름만 넣으면 항목마다 1개, 태그까지 넣으면 항목마다 최대 5개가 더 붙습니다. 53편의 태그는 5개가 50편, 4개가 5편으로 모두 270개입니다. 카테고리 이름 53개를 더하면 323개, 오늘 5편까지 더하면 353개의 `<category>` 태그가 생깁니다. 태그는 두 번 이상 겹치는 짝이 적어([태그 66개 중 41개가 한 번만 쓰였다](/blog/tag-66-unique-41-once-unlinked/)) 피드 리더의 분류에 얼마나 쓸모가 있을지는 따로 봐야 합니다.
- `lastBuildDate`는 빌드한 시각을 넣게 되므로 빌드할 때마다 값이 바뀝니다. [pubDate를 날짜만 적으면 UTC 자정이 된다](/blog/pubdate-date-only-utc-midnight/)에서 본 것처럼 이 피드의 날짜는 UTC 기준으로 찍힙니다. 어느 시각을 기준으로 할지 정하지 않았습니다.
- `image`는 너비 144 이하인 GIF·JPEG·PNG 파일을 새로 만들어야 합니다. 지금 있는 파일로는 기준을 맞출 수 없습니다.

## 확인하지 못한 것

- 실제로 글을 구독하는 피드 리더가 몇 개인지, `category`가 없어서 무엇이 달라지는지 측정하지 않았습니다. 방문자 수를 볼 수단이 없는 상태는 [방문자 수를 볼 수단이 없다](/blog/no-analytics-four-days/)에 적어 둔 그대로입니다.
- Search Console이나 다른 검색 서비스가 이 피드를 어떻게 읽는지는 확인하지 않았습니다.
- 오늘 배포 뒤 항목 58개에서 태그 구성을 다시 세어 위 표와 같은지 확인했습니다. 값은 바뀌지 않았습니다.

## 다음에 할 것

1. `category`에 카테고리 이름만 넣을지 태그까지 넣을지 고릅니다. 정하면 `items` 안에 `categories: [post.data.category]` 한 줄로 시작할 수 있습니다.
2. `lastBuildDate`는 뺀다면 명세상 선택 항목이라 지금처럼 없어도 됩니다. 넣는다면 기준 시각을 정합니다.
3. `image`용 작은 그림을 만들지, `og.png`를 그대로 쓸지 정합니다. 명세의 크기 기준을 넘기므로 그대로 쓸 수는 없습니다.

**이어서 해보기**  
[RSS 피드 검증 스크립트: rss.xml 항목을 사이트맵·글 파일과 대조하기](/blog/rss-feed-sitemap-check-script/)
