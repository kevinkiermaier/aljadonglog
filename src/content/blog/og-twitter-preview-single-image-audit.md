---
title: "정적 블로그 메타데이터 점검표: 공유 미리보기·JSON-LD·사이트맵 lastmod·RSS 필드·파비콘"
description: "Astro 같은 정적 블로그의 빌드 결과에서 공유 미리보기 태그, 구조화 데이터(JSON-LD), 사이트맵 lastmod, RSS 항목 필드, 파비콘 파일이 빠졌는지 파이썬 하나로 확인하는 방법과, 빠진 항목 가운데 무엇부터 채울지 판단 기준을 정리했습니다."
pubDate: 2026-12-21
updated: 2027-01-01
category: "블로그 자동화"
tags: ["메타데이터", "Open Graph", "JSON-LD", "사이트맵", "RSS"]
draft: false
order: 29
---

정적 블로그를 처음 만들면 화면에 보이는 것부터 챙기게 됩니다. 글 목록, 본문, 다크 모드. 반면 `<head>` 안의 메타데이터와 사이트맵·RSS 같은 기계용 파일은 한번 만들어 두면 다시 열어 보지 않습니다. 그래서 카카오톡에 글 주소를 공유했을 때 모든 글이 같은 이미지로 보이거나, 고친 글의 수정 날짜가 어디에도 안 나가는 일이 생깁니다.

이 글은 빌드 결과 폴더(`dist`)를 읽어 다섯 가지 메타데이터를 한 번에 확인하는 파이썬 스크립트와, 빠진 항목 중 무엇부터 채울지 정하는 기준입니다. 예전에는 공유 미리보기 이미지, JSON-LD, 사이트맵 lastmod, RSS 분류 필드, 파비콘을 각각 따로 점검해 썼는데, 한 표로 보는 편이 판단하기 쉬워 합쳤습니다.

아래 출력은 가상 빌드 폴더로 2027년 1월 1일 Python 3.15.3에서 실행한 결과입니다. 공식 명세는 같은 날 원문을 열어 확인했습니다.

## 확인하는 다섯 가지

| 항목 | 어디서 쓰이나 | 빠지면 |
| --- | --- | --- |
| 공유 미리보기 (og:title·og:description·og:image·twitter:card) | 메신저·SNS 링크 카드 | 제목만 뜨거나, 모든 글이 같은 그림으로 보인다 |
| canonical | 검색 엔진의 대표 주소 판단 | 끝 슬래시·파라미터가 다른 주소가 따로 취급될 수 있다 |
| JSON-LD (BlogPosting) | 검색 엔진이 글의 제목·날짜·작성자를 읽는 구조화 데이터 | 검색 엔진이 HTML에서 추측한다 |
| 사이트맵 lastmod | 고친 글을 다시 읽어 가라는 신호 | 수정 날짜를 알릴 방법이 없다 |
| RSS pubDate·category·author | 피드 리더의 날짜 정렬과 분류 | 날짜순 정렬이 어긋나거나 분류가 안 된다 |
| favicon.ico·apple-touch-icon.png | 브라우저 탭, 휴대폰 홈 화면 바로가기 | 아이콘 자리가 비고 서버 로그에 404가 쌓인다 |

## 스크립트

```python
#!/usr/bin/env python3
"""빌드 결과 폴더의 메타데이터 점검: 공유 미리보기, JSON-LD, 사이트맵 lastmod, RSS 필드, 아이콘.
사용법: python3 meta_check.py dist
"""
import collections
import json
import pathlib
import re
import sys

dist = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "dist")
pages = sorted(dist.rglob("index.html"))
if not pages:
    raise SystemExit(f"중단: {dist}에 index.html이 없습니다")

REQUIRED = ['rel="canonical"', 'property="og:title"', 'property="og:description"',
            'property="og:image"', 'name="twitter:card"']
images = collections.Counter()
for page in pages:
    html = page.read_text(encoding="utf-8")
    head = html.split("</head>")[0]
    rel = page.parent.relative_to(dist).as_posix()
    name = "/" if rel == "." else f"/{rel}/"
    missing = [tag.split('"')[1] for tag in REQUIRED if tag not in head]
    image = re.search(r'property="og:image" content="([^"]+)"', head)
    if image:
        images[image.group(1)] += 1
    ld = re.findall(r'<script type="application/ld\+json">(.*?)</script>', head, re.S)
    types = [json.loads(block).get("@type") for block in ld]
    print(f"{name:12} 빠진 태그 {missing or '없음'} · JSON-LD {types or '없음'}")

print("og:image 사용 횟수:", dict(images))
for xml in sorted(dist.glob("sitemap*.xml")):
    text = xml.read_text(encoding="utf-8")
    print(f"{xml.name}: 주소 {text.count('<loc>')}개 중 lastmod {text.count('<lastmod>')}개")
rss = dist / "rss.xml"
if rss.exists():
    items = re.findall(r"<item>(.*?)</item>", rss.read_text(encoding="utf-8"), re.S)
    for field in ("pubDate", "category", "author"):
        print(f"RSS 항목 {len(items)}개 중 <{field}> 있는 항목 {sum(f'<{field}>' in i for i in items)}개")
for icon in ("favicon.svg", "favicon.ico", "apple-touch-icon.png"):
    print(f"{icon}: {'있음' if (dist / icon).exists() else '없음 → 요청하면 404'}")
```

HTML 파서를 쓰지 않고 `</head>` 앞부분에서 문자열을 찾습니다. 빌드 도구가 만드는 `<head>`는 형식이 일정해서 이 정도로 충분하고, 설치할 것이 없습니다. 속성 순서가 다르게 나오는 빌드 도구라면 정규식을 조정해야 합니다.

## 가상 빌드 폴더로 실행한 결과

글 2편(`/blog/a/`, `/blog/b/`)과 홈이 든 가상 `dist` 폴더를 만들었습니다. 두 글은 같은 `og.png`를 쓰고, b 글에만 JSON-LD를 넣었습니다. 홈에는 일부러 메타 태그를 넣지 않았습니다.

```text
$ python3 meta_check.py dist
/blog/a/     빠진 태그 없음 · JSON-LD 없음
/blog/b/     빠진 태그 없음 · JSON-LD ['BlogPosting']
/            빠진 태그 ['canonical', 'og:title', 'og:description', 'og:image', 'twitter:card'] · JSON-LD 없음
og:image 사용 횟수: {'https://example.com/og.png': 2}
sitemap-0.xml: 주소 3개 중 lastmod 1개
RSS 항목 2개 중 <pubDate> 있는 항목 1개
RSS 항목 2개 중 <category> 있는 항목 1개
RSS 항목 2개 중 <author> 있는 항목 0개
favicon.svg: 있음
favicon.ico: 없음 → 요청하면 404
apple-touch-icon.png: 없음 → 요청하면 404
```

![가상 빌드 폴더 점검 결과: 홈에 공유 미리보기 태그 5개가 모두 없고, 글 2편이 같은 og.png를 쓰며, JSON-LD는 1편, 사이트맵 lastmod는 3개 중 1개, RSS author는 0개, favicon.ico와 apple-touch-icon.png는 없음](/examples/guides/meta-check.svg)

## 무엇부터 채울까

빠진 항목이 많아 보이지만 전부 같은 무게는 아닙니다. 공식 명세 기준으로 나누면 이렇습니다.

**1순위: 홈과 목록 페이지의 공유 미리보기 태그.** 블로그 주소를 처음 공유할 때 가장 많이 쓰이는 것이 홈입니다. [Open Graph 프로토콜](https://ogp.me/)은 og:title, og:type, og:image, og:url을 기본 메타데이터로 둡니다. 레이아웃 파일 한 곳에 넣으면 모든 페이지에 적용됩니다.

**2순위: 글마다 다른 og:image.** 같은 그림이 모든 글에 쓰이면 메신저에서 글끼리 구분이 안 됩니다. 글 표지 이미지가 있다면 프론트매터에 경로를 두고 레이아웃에서 그 값을 쓰게 하면 됩니다. 표지가 없는 글은 사이트 기본 이미지로 두되, 적어도 자주 공유하는 글부터 바꿉니다.

**3순위: 사이트맵 lastmod.** Google은 사이트맵 안내에서 `lastmod` 값이 일관되게 정확할 때 사용하고, `changefreq`와 `priority`는 무시한다고 밝히고 있습니다([Google 사이트맵 만들기 문서](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)). 정확하지 않은 날짜를 넣는 것보다는 비워 두는 편이 낫습니다. 글을 실제로 고쳤을 때만 날짜가 바뀌도록 프론트매터에 수정일(`updated` 같은 값)을 두고 그 값을 쓰는 방식이 안전합니다.

**4순위: JSON-LD.** Google의 [Article 구조화 데이터 문서](https://developers.google.com/search/docs/appearance/structured-data/article)는 필수 속성 없이 headline, image, datePublished, dateModified, author 같은 권장 속성을 둡니다. 없어도 검색 엔진은 HTML에서 제목과 날짜를 읽지만, 날짜 표기가 여러 곳에 흩어진 블로그라면 넣어 두는 편이 혼동을 줄입니다. 최소 형태는 이 정도입니다.

```html
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"BlogPosting","headline":"글 제목",
 "datePublished":"2027-01-01","dateModified":"2027-01-01","author":{"@type":"Person","name":"작성자"}}
</script>
```

**5순위: RSS category와 author.** [RSS 2.0 명세](https://www.rssboard.org/rss-specification)에서 item의 하위 요소는 모두 선택이고, title이나 description 중 하나만 있으면 됩니다. `author`는 작성자의 **이메일 주소**를 적는 필드라서, 주소를 공개하고 싶지 않다면 비워 두는 것이 맞습니다. 반면 `pubDate`가 빠진 항목은 피드 리더에서 날짜순 정렬이 어긋나므로, 위 출력처럼 항목 하나라도 pubDate가 없으면 먼저 고칩니다.

**상황에 따라: 아이콘 파일.** `<link rel="icon">`으로 SVG 아이콘을 지정해 두었다면 최신 브라우저 탭에는 문제가 없습니다. 다만 아이콘 링크를 읽지 않는 프로그램이나 휴대폰 홈 화면 추가 기능은 `/favicon.ico`, `/apple-touch-icon.png` 같은 정해진 주소를 직접 요청하는 경우가 있습니다. 서버 로그에 이 두 주소의 404가 자주 보이면 PNG로 한 장씩 만들어 두면 됩니다.

## 날짜 표기도 함께 확인한다

메타데이터를 고칠 때 자주 같이 걸리는 것이 날짜입니다. 프론트매터에 `pubDate: 2027-01-01`처럼 날짜만 적으면 UTC 자정으로 해석되어, 한국 시간으로는 오전 9시가 됩니다. 화면·RSS·메타 태그가 각각 다른 시간대로 표시될 수 있으니 [pubDate를 날짜만 적으면 UTC 자정이 된다](/blog/pubdate-date-only-utc-midnight/)를 함께 보세요.

## 이 점검으로 알 수 없는 것

- 공유 카드가 실제로 어떻게 보이는지는 서비스마다 캐시와 규칙이 다릅니다. 태그를 고친 뒤에도 예전 카드가 한동안 보일 수 있습니다.
- JSON-LD의 문법이 맞는지만 보고, 검색 결과에 어떻게 반영될지는 알 수 없습니다. 구조화 데이터는 검색 결과 표시를 보장하지 않습니다.
- lastmod 날짜가 실제 수정과 맞는지는 스크립트가 판단할 수 없습니다. 날짜를 어디서 가져오는지 빌드 설정을 직접 확인해야 합니다.

같은 상황이라면 먼저 `npm run build` 뒤에 위 스크립트를 돌려 홈 페이지 줄부터 보세요. 레이아웃 한 곳만 고치면 되는 항목이 가장 많이 걸려 있을 가능성이 큽니다. 배포 후 주소 전체의 응답 확인은 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)에 정리했습니다.
