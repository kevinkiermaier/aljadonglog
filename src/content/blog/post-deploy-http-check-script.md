---
title: "배포 직후 확인 스크립트: 사이트맵 전체 HTTP 상태, 사라진 주소, RSS 대조를 한 번에"
description: "정적 블로그를 배포한 뒤 사이트맵의 모든 주소가 200이고 제목이 있는지, 지난 배포와 비교해 사라진 주소가 새 주소로 연결되는지, RSS에만 남은 주소가 없는지를 파이썬 표준 라이브러리로 확인하는 방법입니다. 로컬 가상 사이트로 실행한 결과를 함께 싣습니다."
pubDate: 2026-12-18
updated: 2027-01-01
category: "자동화 스크립트"
tags: ["파이썬", "배포 확인", "사이트맵", "RSS", "리디렉트"]
draft: false
order: 17
---

배포하고 나서 하는 확인은 대개 이렇습니다. 홈을 열고, 방금 쓴 글을 열고, 잘 보이면 끝냅니다. 문제는 **방금 쓴 글만 본다**는 점입니다. 예전 글이 이번 배포로 404가 됐는지, 주소를 바꾼 글이 새 주소로 연결되는지, RSS 구독자에게 없는 주소가 나가고 있는지는 확인하지 않습니다.

빌드 성공과 "사이트의 모든 주소가 살아 있다"는 다른 이야기입니다. 그래서 확인 대상을 손으로 고르지 않고 **사이트맵에서 뽑습니다.** 사이트맵은 사이트가 스스로 "이 주소들이 내 페이지"라고 선언한 목록이라, 손으로 만든 체크리스트보다 빠뜨릴 위험이 적습니다.

이 글은 예전에 따로 썼던 사이트맵 전체 상태 확인, 사이트맵 스냅샷 비교, RSS·사이트맵 대조, 로컬 빌드와 라이브 비교 기록을 하나로 합친 것입니다. 스크립트는 표준 라이브러리만 쓰고, 아래 출력은 2027년 1월 1일 로컬에 띄운 가상 사이트로 Python 3.15.3에서 실행한 결과입니다.

## 손으로 확인할 때 생기는 구멍

| 구멍 | 실제로 생기는 일 |
| --- | --- |
| 방금 쓴 글만 확인 | 지난 글이 404가 되어도 모른다 |
| 목록·카테고리 페이지 제외 | 홈은 열어 보지만 카테고리 목록은 안 본다 |
| 상태 코드만 확인 | 200인데 제목이 빈 페이지를 통과시킨다 |
| 지난 목록 없음 | 무엇이 사라졌는지 비교할 수 없다 |
| RSS 미확인 | 구독자에게 없는 주소가 계속 나간다 |

세 번째가 은근합니다. 정적 사이트에서 200은 "파일이 있다"는 뜻이지 "페이지가 제대로 만들어졌다"는 뜻이 아닙니다. 데이터가 비어 목록이 텅 빈 페이지도 200으로 나옵니다. 그래서 상태 코드 옆에 `<title>`이 있는지도 봅니다.

## 스크립트가 하는 일

1. `/sitemap.xml`에서 `<loc>` 주소를 전부 뽑아 하나씩 요청하고, 200이 아니거나 `<title>`이 없으면 문제로 셉니다.
2. 지난번 주소 목록(`before.txt`)과 비교해 **추가된 주소**와 **사라진 주소**를 보여 줍니다. 사라진 주소는 다시 요청해서, 리디렉트를 따라가 200인 새 주소에 닿으면 정상, 아니면 문제로 셉니다.
3. 이번 목록을 `before.new.txt`로 저장합니다. 확인이 끝나면 이 파일을 다음 배포의 `before.txt`로 씁니다.
4. `/rss.xml`의 `<link>` 가운데 사이트맵에 없는 주소를 문제로 셉니다.
5. 문제가 하나라도 있으면 종료 코드 1로 끝납니다.

사이트맵이 여러 파일로 나뉜 사이트(예: `sitemap-index.xml` 아래 `sitemap-0.xml`)라면 1단계에서 `.xml`로 끝나는 `<loc>`를 한 번 더 열어 안쪽 주소를 모으면 됩니다.

## 코드

```python
#!/usr/bin/env python3
"""배포 직후 점검: 사이트맵 주소 전부의 상태·제목, 지난 목록과의 차이, RSS와 사이트맵 대조.
사용법: python3 after_deploy.py https://내주소 before.txt
"""
import pathlib
import re
import sys
import urllib.error
import urllib.request

BASE = sys.argv[1].rstrip("/")
SNAPSHOT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "before.txt")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "after-deploy-check/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            return res.status, res.read().decode("utf-8", "replace"), res.url
    except urllib.error.HTTPError as err:
        return err.code, "", url


def locs(xml, tag):
    return re.findall(rf"<{tag}>\s*([^<\s]+)\s*</{tag}>", xml)


status, xml, _ = fetch(BASE + "/sitemap.xml")
if status != 200:
    raise SystemExit(f"중단: 사이트맵 응답 {status}")
urls = locs(xml, "loc")
problems = 0
for url in urls:
    code, html, _ = fetch(url)
    title = re.search(r"<title>([^<]+)</title>", html)
    if code != 200 or not title:
        problems += 1
        print(f"[문제] {code}{' 제목 없음' if code == 200 else ''} {url}")

now = set(urls)
if SNAPSHOT.exists():
    before = set(SNAPSHOT.read_text(encoding="utf-8").split())
    for url in sorted(now - before):
        print(f"[추가] {url}")
    for url in sorted(before - now):
        code, _, final = fetch(url)  # urllib은 301·302를 따라가 최종 주소를 준다
        moved = final != url and code == 200
        problems += not moved
        print(f"[사라짐] {url} → {final if moved else code}")
SNAPSHOT.with_suffix(".new.txt").write_text("\n".join(sorted(now)) + "\n", encoding="utf-8")

_, rss, _ = fetch(BASE + "/rss.xml")
for link in sorted(set(locs(rss, "link")) - now - {BASE + "/"}):
    problems += 1
    print(f"[RSS에만 있음] {link}")

print(f"사이트맵 {len(urls)}개 · 문제 {problems}건")
sys.exit(1 if problems else 0)
```

`urllib.request.urlopen`은 301·302 리디렉트를 자동으로 따라가고, 응답 객체의 `url` 속성에 최종 주소를 남깁니다. 404 같은 오류 응답은 `HTTPError` 예외로 오므로 따로 잡아 상태 코드만 돌려줍니다([urllib.request 공식 문서](https://docs.python.org/3/library/urllib.request.html), 2027년 1월 1일 확인). 사이트에 따라 기본 User-Agent를 막는 경우가 있어 이름을 붙였습니다.

## 가상 사이트로 실행한 결과

로컬 폴더에 가상 사이트를 만들고 `python3 -m http.server 8765`로 띄웠습니다. 일부러 이렇게 심어 두었습니다.

- `c-post`: 파일은 있지만 `<title>`이 빈 페이지
- `d-post`: 사이트맵에는 있는데 파일이 없는 주소
- `e-post`: RSS에만 남은 주소
- `before.txt`: 지난번 목록에 `old-post/`와, 끝 슬래시가 없는 `b-post`가 들어 있음

```text
$ python3 after_deploy.py http://127.0.0.1:8765 before.txt
[문제] 200 제목 없음 http://127.0.0.1:8765/blog/c-post/
[문제] 404 http://127.0.0.1:8765/blog/d-post/
[추가] http://127.0.0.1:8765/blog/b-post/
[추가] http://127.0.0.1:8765/blog/c-post/
[추가] http://127.0.0.1:8765/blog/d-post/
[사라짐] http://127.0.0.1:8765/blog/b-post → http://127.0.0.1:8765/blog/b-post/
[사라짐] http://127.0.0.1:8765/blog/old-post/ → 404
[RSS에만 있음] http://127.0.0.1:8765/blog/e-post/
사이트맵 5개 · 문제 4건
```

![가상 사이트 점검 결과: 제목 없는 c-post, 404인 d-post, 연결 없이 사라진 old-post, RSS에만 있는 e-post가 문제로 표시되고 b-post는 새 주소로 연결되어 정상](/examples/guides/after-deploy.svg)

결과를 읽는 순서는 이렇습니다.

- **`200 제목 없음 c-post`** — 상태 코드만 봤다면 통과했을 페이지입니다. 빌드에서 본문이 비었는지부터 봅니다.
- **`404 d-post`** — 사이트맵이 없는 페이지를 선언하고 있습니다. 검색 엔진에 404 주소를 제출하는 셈이므로, 글 파일이 빠졌는지 사이트맵 필터가 잘못됐는지 확인합니다.
- **`[사라짐] b-post → b-post/`** — 예전 주소가 끝에 슬래시가 붙은 새 주소로 연결되어 정상으로 셉니다.
- **`[사라짐] old-post/ → 404`** — 예전에 있던 주소가 연결 없이 사라졌습니다. 글을 합치거나 주소를 바꿨다면 새 글로 영구 리디렉트(301)를 걸어야 기존 링크와 북마크가 살아남습니다.
- **`[RSS에만 있음] e-post`** — 구독자가 누르면 404가 될 주소입니다.

## 글을 합치거나 주소를 바꿀 때

비슷한 글이 여러 편 쌓이면 하나로 합치는 편이 독자에게 낫습니다. 이때 예전 주소를 지우기만 하면 바깥에서 걸어 둔 링크가 전부 404가 됩니다. 순서는 이렇게 잡습니다.

1. 합칠 글과 남길 글을 정하고, 예전 주소 → 새 주소 표를 만든다.
2. 호스팅이 지원하는 방식으로 301 리디렉트를 건다. Cloudflare Workers 정적 자산과 Pages는 빌드 결과 폴더의 `_redirects` 파일에 `/예전/ /새/ 301` 형식으로 적을 수 있다([Cloudflare Workers 정적 자산 리디렉트 문서](https://developers.cloudflare.com/workers/static-assets/redirects/)).
3. 배포 전 사이트맵 목록을 `before.txt`로 저장해 둔다.
4. 배포 후 위 스크립트를 돌려 `[사라짐]` 줄이 전부 새 주소로 연결되는지 본다.

[Cloudflare 정적 자산의 끝 슬래시와 대소문자 규칙](/blog/cloudflare-static-assets-url-rules/)도 같이 확인해 두면, 슬래시 하나 차이로 생기는 리디렉트를 문제로 오해하지 않습니다.

## 로컬 빌드와 라이브가 다를 때

배포가 성공했는데 화면이 예상과 다르면, 로컬 빌드 결과와 라이브 HTML을 같은 주소끼리 비교합니다. `curl -s https://내주소/about/ > live.html`로 받은 파일과 `dist/about/index.html`을 `diff`로 비교하면, 라이브에만 남은 예전 문장이나 다른 사람이 직접 올린 파일을 찾을 수 있습니다. CSS 파일 이름처럼 빌드마다 바뀌는 해시는 차이로 나오므로, 본문 영역만 잘라 비교하는 편이 읽기 쉽습니다.

## 이 스크립트가 보지 못하는 것

- **화면에서 실제로 어떻게 보이는지.** 제목이 있어도 본문 레이아웃이 깨졌을 수 있습니다. 중요한 페이지는 휴대폰 폭에서 직접 엽니다.
- **사이트맵에 없는 주소.** 태그 페이지처럼 사이트맵에서 뺀 주소는 확인하지 않습니다. 필요하면 목록 파일에 직접 추가합니다.
- **외부 링크.** 본문이 가리키는 다른 사이트의 상태는 별도로 확인해야 합니다. 일부 사이트는 자동 요청에 403을 돌려주므로 브라우저로 한 번 더 열어 보고 판단합니다.
- **캐시 지연.** 배포 직후 몇 초 동안 예전 응답이 남을 수 있습니다. 문제가 나오면 잠시 뒤 한 번 더 돌려 봅니다.

다음 배포 전에 지금 사이트맵 주소를 `before.txt`로 저장해 두세요. 비교할 목록이 있어야 "무엇이 사라졌는지"를 말할 수 있습니다. 발행 전에 마크다운 단계에서 잡을 수 있는 문제는 [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/)에 정리했습니다.
