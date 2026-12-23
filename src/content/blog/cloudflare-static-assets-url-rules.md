---
title: "Cloudflare Workers 정적 자산 URL 규칙: 슬래시 307·대문자 404를 직접 요청해 봤다"
description: "Cloudflare Workers 정적 자산이 슬래시 없는 주소, index.html, 중복 슬래시, 대문자 경로, 없는 주소를 어떻게 처리하는지 2026년 12월 20일 라이브 사이트에 직접 요청해 표로 정리했습니다. 공식 문서 표와 대조하고 문서에 없는 경우도 적었습니다."
pubDate: 2026-12-20
category: "블로그 자동화"
tags: ["Cloudflare Workers", "Astro", "URL", "리다이렉트", "블로그 자동화"]
draft: false
order: 24
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>끝 슬래시가 다른 주소 확인하기</strong><p>같은 글을 끝에 슬래시가 있는 주소와 없는 주소로 열어 최종 주소와 응답 코드를 각각 메모하세요.</p><p class="check">두 주소가 모두 열리더라도 대표 주소와 내부 링크의 표기가 같은지 한 번 더 봅니다.</p></aside>

이 사이트의 페이지 주소는 전부 슬래시(`/`)로 끝납니다. 사이트맵에 실린 주소도, 본문의 내부 링크도 그렇습니다. 그런데 슬래시를 빼고 들어오거나 주소 끝에 `index.html`을 붙이거나 대문자로 치면 어떻게 되는지 확인한 적은 없었습니다.

2026년 12월 20일 오전 9시 5분경, 라이브 사이트(`https://jadonglog.com`)에 21개 주소를 `curl`로 요청해 결과를 표로 옮겼습니다. 설정을 바꿔 가며 실험한 것이 아니라 지금 설정에서 일어나는 일을 관찰한 기록입니다.

근거는 세 가지입니다.

- 응답 코드와 `Location` 헤더는 위 시각에 라이브 사이트에 직접 요청해 확인한 값입니다.
- 설정값은 이 사이트 저장소의 `wrangler.jsonc`에서 그대로 옮겼습니다.
- 해석의 기준은 2026년 12월 20일에 확인한 Cloudflare Workers 공식 문서 「HTML handling」과 「Static Site Generation(SSG) and custom 404 pages」입니다.

## 이 사이트의 설정

```json
{
  "name": "aijadonglog",
  "compatibility_date": "2026-12-01",
  "assets": {
    "directory": "./dist",
    "html_handling": "auto-trailing-slash",
    "not_found_handling": "404-page"
  }
}
```

문서에 따르면 `html_handling`의 기본값이 `auto-trailing-slash`이고, 이 사이트도 같은 값을 직접 적어 두었습니다. `auto-trailing-slash`는 폴더의 `index.html`을 슬래시 붙은 주소로, 개별 파일 `foo.html`은 슬래시 없는 주소로 내보내는 규칙입니다. Astro가 만든 페이지는 전부 `주소/index.html` 꼴이라서 이 사이트의 모든 페이지가 슬래시로 끝납니다.

이 설정으로 올리는 과정은 [Astro 블로그 로컬 Wrangler 배포에서 GitHub 자동 배포로 갈아타는 구조](/blog/cloudflare-workers-github-auto-deploy/)와 [Astro 블로그를 Cloudflare에 올리다 막힌 3곳](/blog/astro-cloudflare-deploy-3-blocks/)에 따로 적어 두었습니다.

## 직접 요청한 결과

| 요청 주소 | 응답 | `Location` 또는 내용 |
| --- | --- | --- |
| `/` | 200 | `text/html` |
| `/blog` | 307 | `/blog/` |
| `/blog/` | 200 | `text/html` |
| `/blog/adsense-before-ad-code` | 307 | `/blog/adsense-before-ad-code/` |
| `/blog/adsense-before-ad-code/` | 200 | `text/html` |
| `/blog/adsense-before-ad-code/index.html` | 307 | `/blog/adsense-before-ad-code/` |
| `/blog/adsense-before-ad-code?utm_source=test&x=1` | 307 | `/blog/adsense-before-ad-code/?utm_source=test&x=1` |
| `/blog/adsense-before-ad-code/?utm_source=test` | 200 | `text/html` |
| `/blog/adsense-before-ad-code//` | 307 | `/blog/adsense-before-ad-code/` |
| `//blog/` | 307 | `/blog/` |
| `/BLOG/adsense-before-ad-code/` | 404 | `text/html` |
| `/blog/no-such-post/` | 404 | 커스텀 404 페이지 |
| `/category/scripts` | 307 | `/category/scripts/` |
| `/category/scripts/` | 200 | `text/html` |
| `/category/unknown/` | 404 | `text/html` |
| `/privacy`, `/contact` | 307 | 각각 `/privacy/`, `/contact/` |
| `/about/` | 404 | 12월 18일에 지운 페이지 |
| `/rss.xml`, `/sitemap-index.xml` | 200 | `application/xml` |
| `/robots.txt`, `/ads.txt` | 200 | `text/plain` |

한 줄은 이렇게 확인했습니다.

```bash
curl -s -o /dev/null -D - https://jadonglog.com/blog/adsense-before-ad-code | head -4
```

```
HTTP/2 307
date: Sun, 20 Dec 2026 00:07:57 GMT
content-length: 0
location: /blog/adsense-before-ad-code/
```

`HEAD` 요청으로도 `/blog`가 307과 `location: /blog/`를 돌려주는 것을 확인했습니다.

## 307이 하는 일 세 가지

공식 문서 표와 관찰이 맞은 것은 두 가지입니다.

- **폴더에 슬래시 붙이기.** `/blog`가 `/blog/`로 307됩니다. 문서 표의 `/folder → 307 to /folder/`와 같습니다.
- **`index.html` 떼기.** `/blog/adsense-before-ad-code/index.html`이 `/blog/adsense-before-ad-code/`로 307됩니다. 문서 표의 `/folder/index.html → 307 to /folder`와 같습니다.

세 번째는 문서 표에 없는 경우입니다.

- **중복 슬래시 정리.** `/blog/adsense-before-ad-code//`와 `//blog/`가 각각 슬래시 하나짜리 주소로 307됐습니다. 문서의 `auto-trailing-slash` 표에는 이 요청이 적혀 있지 않아서, 이 항목은 이 글의 관찰로만 남깁니다.

쿼리 문자열도 사라지지 않고 `Location`에 그대로 붙었습니다. `?utm_source=test&x=1`을 붙여 슬래시 없이 요청하니 `Location`이 `/blog/adsense-before-ad-code/?utm_source=test&x=1`이었습니다. 이 동작도 문서 표에는 없고 직접 요청해서 확인한 값입니다.

## 대문자는 구분한다

`/BLOG/adsense-before-ad-code/`는 200이 아니라 404였습니다. 문서는 정적 자산 경로를 대소문자로 구분하며, `auto-trailing-slash`에서 `/file`은 `file.html`과 맞아도 `/File`은 맞지 않는다고 적고 있습니다. 대문자 주소를 따로 살리려면 `_redirects` 파일에 규칙을 직접 적어야 한다고 합니다. 이 사이트에는 그런 규칙을 두지 않았습니다.

## 404는 상태 코드와 페이지가 같이 온다

없는 주소 `/blog/no-such-post/`와 없는 카테고리 `/category/unknown/`은 둘 다 HTTP 상태 404와 함께 사이트의 커스텀 404 페이지를 돌려줬습니다. 응답 제목은 `페이지를 찾을 수 없습니다 | AI 자동로그`였습니다. 문서는 `not_found_handling`을 `404-page`로 두면 일치하는 자산이 없을 때 가장 가까운 `404.html`을 404 상태로 내보낸다고 설명합니다.

`/about/`도 404입니다. 12월 18일에 소개 페이지와 메뉴를 지웠기 때문이고, 지운 페이지가 404로 떨어지는지 확인한 셈입니다.

## 200이라고 내용이 있는 것은 아니다

`/ads.txt`는 200과 `text/plain`으로 응답하지만 파일 크기가 0바이트입니다. 주소가 200이라는 사실과 내용이 있다는 사실은 다릅니다. 이 상태가 애드센스에 어떤 의미인지는 [애드센스 코드를 넣기 전에 사이트에서 먼저 고칠 것](/blog/adsense-before-ad-code/)에 적어 두었습니다.

배포 확인 스크립트도 같은 이유로 상태 코드만 보지 않고 리다이렉트를 따라간 뒤 페이지 제목까지 확인합니다. [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)와 [사이트맵 스냅샷 비교 스크립트](/blog/sitemap-snapshot-diff-script/)가 그 도구이고, 사이트맵의 주소를 전부 요청해 200과 제목을 봅니다. [Search Console 사이트맵 제출부터 첫 색인 확인까지](/blog/gsc-sitemap-first-indexing/)에서 정리한 대로 검색엔진에는 슬래시 붙은 최종 주소가 정본으로 제출됩니다.

## 우리 글의 내부 링크는 전부 슬래시로 끝난다

23편 본문에 있는 내부 링크 58개를 세어 보니 슬래시 없이 끝나는 링크는 0개였습니다. 오늘 새 글 5편을 쓰기 전 기준입니다.

```python
import re
from pathlib import Path

links = []
for p in Path("src/content/blog").glob("*.md"):
    body = p.read_text(encoding="utf-8").split("\n---", 1)[1]
    body = re.sub(r"```[\s\S]*?```", " ", body)
    links += re.findall(r"\]\((/[^)\s]*)\)", body)

no_slash = [u for u in links if not u.endswith("/") and "." not in u.rsplit("/", 1)[-1]]
print(len(links), len(no_slash))
```

```
58 0
```

내부 링크를 슬래시 붙은 주소로 써 두면 방문자는 307을 한 번 거치지 않고 바로 페이지를 받습니다. 슬래시 없는 주소로 들어오는 외부 유입은 Cloudflare가 알아서 최종 주소로 보냅니다. 그래서 리다이렉트 규칙을 따로 만들 필요는 없었습니다.

## 정리: 확인할 때 기억할 것

| 상황 | 이 사이트에서 실제로 일어나는 일 |
| --- | --- |
| 슬래시 없이 요청 | 307로 슬래시 붙은 주소로 이동 |
| `index.html`을 붙여 요청 | 307로 폴더 주소로 이동 |
| 슬래시를 두 번 입력 | 307로 슬래시 하나 주소로 이동 |
| 대문자로 요청 | 404 |
| 없는 주소 | 404와 커스텀 404 페이지 |
| 쿼리 문자열이 붙은 요청 | 307 뒤에도 쿼리 문자열 유지 |

## 이 글에서 확인하지 못한 것

`html_handling`을 `force-trailing-slash`나 `drop-trailing-slash`로 바꿔 비교하지는 않았습니다. 다른 설정에서 응답이 어떻게 달라지는지는 문서의 표만 인용한 것입니다. 검색엔진이 307을 거쳐 최종 주소를 색인할 때 시간이 얼마나 걸리는지도 측정하지 않았습니다. 같은 서버에 `www.jadonglog.com` 주소도 연결되어 있지만 이번 요청은 `jadonglog.com`만 보냈습니다.

**이어서 해보기**  
[200 응답이 진짜 글인지 확인하기](/blog/post-deploy-http-check-script/)
