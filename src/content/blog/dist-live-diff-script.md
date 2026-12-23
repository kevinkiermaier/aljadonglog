---
title: "로컬 빌드와 라이브 HTML 비교 스크립트: 배포 전 차이를 줄 단위로 찾기"
description: "로컬 dist와 라이브 사이트를 페이지 단위로 비교해 같음·다름·로컬 없음으로 나누고, 다른 줄을 자주 나온 순서로 보여 주는 파이썬 스크립트입니다. 12월 22일 오전 43개 주소에 돌려 소개 페이지와 문의 페이지 차이를 찾아낸 실제 출력을 담았습니다."
pubDate: 2026-12-22
category: "자동화 스크립트"
tags: ["파이썬", "배포 확인", "사이트맵", "HTML", "자동화 스크립트"]
draft: false
order: 36
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>비교기가 제대로 작동하는지 시험하기</strong><p>테스트용 HTML 두 개를 준비합니다. 첫 번째는 제목 끝에 공백만 넣고 두 번째는 제목의 금액을 바꿉니다.</p><div class="steps"><span>1. 공백만 변경</span><span>2. 실제 값 변경</span><span>3. 두 결과 비교</span></div><p class="check">공백 정규화를 켰을 때 금액 변경까지 사라지지 않는지 확인하세요. HTML 전체와 본문 비교를 나눠 볼 수 있습니다.</p></aside>

[배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)는 사이트맵 주소가 HTTP 200을 돌려주는지 보고, [사이트맵 스냅샷 비교 스크립트](/blog/sitemap-snapshot-diff-script/)는 어제와 달라진 주소를 봅니다. 둘 다 "주소가 있느냐"를 보지, 라이브 페이지 내용이 내가 빌드한 파일과 같은지는 보지 않습니다.

12월 22일 아침에 그 빈칸이 드러났습니다. 라이브 사이트에는 저장소 기준 빌드에 없는 `/about/` 페이지가 있었고, 모든 페이지의 상·하단에 `소개` 링크가 붙어 있었습니다. 200을 돌려주는 주소가 43개여도 내용은 저장소와 달랐던 것입니다. [라이브에만 되살아난 소개 페이지](/blog/about-page-live-only-mismatch/)에 그날의 상황을 적었고, 오늘 그 차이를 찾는 `dist_live_diff.py`를 만들어 돌렸습니다.

근거는 세 가지입니다.

- 스크립트는 2026년 12월 22일 오전 직접 작성해 실행했습니다. 표준 라이브러리만 쓰고 Python 3.12에서 돌렸습니다.
- 대상은 오늘 5편을 쓰기 전 33편 상태의 로컬 빌드 결과물 `dist/`(42개 주소)와 라이브 사이트맵(43개 주소)입니다.
- 아래 실행 결과는 그때의 출력 그대로입니다. 출력 맨 아래 문의 메일 주소만 이 글에서 가렸습니다.

## 무엇을 하나

1. 라이브 `sitemap-0.xml`에서 URL 전체를 뽑습니다.
2. URL을 로컬 `dist/` 안의 파일 경로로 바꿉니다. 끝이 `/`인 주소는 `index.html`을 붙입니다.
3. 라이브 HTML을 요청해 로컬 파일과 문자열 그대로 비교합니다.
4. 다르면 `><` 기준으로 줄을 나눠 unified diff를 만들고, 차이 줄을 모아 몇 번 나왔는지 셉니다.
5. 사이트맵에는 없지만 로컬에는 있는 HTML 파일도 찾습니다.

## 코드

```python
#!/usr/bin/env python3
"""로컬 dist와 라이브 사이트를 페이지 단위로 비교한다.
python3 dist_live_diff.py ./dist https://jadonglog.com
"""
import difflib
import pathlib
import re
import sys
import urllib.request
from collections import Counter

BASE = sys.argv[1] if len(sys.argv) > 1 else "dist"
LIVE = (sys.argv[2] if len(sys.argv) > 2 else "https://jadonglog.com").rstrip("/")
UA = {"User-Agent": "Mozilla/5.0 (dist-live-diff)", "Accept": "*/*"}
dist = pathlib.Path(BASE)


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as res:
        return res.read().decode("utf-8")


def local_file(url):
    path = url.replace(LIVE, "")
    if path.endswith("/"):
        path += "index.html"
    return dist / path.lstrip("/")


sitemap = fetch(LIVE + "/sitemap-0.xml")
urls = re.findall(r"<loc>(.*?)</loc>", sitemap)

same, diff, missing = [], [], []
diff_lines = Counter()
for url in urls:
    lp = local_file(url)
    if not lp.exists():
        missing.append(url)
        continue
    local = lp.read_text(encoding="utf-8")
    live = fetch(url)
    if local == live:
        same.append(url)
        continue
    diff.append(url)
    a = local.replace("><", ">\n<").splitlines()
    b = live.replace("><", ">\n<").splitlines()
    for line in difflib.unified_diff(a, b, lineterm="", n=0):
        if line[:1] in "+-" and line[:3] not in ("+++", "---"):
            diff_lines[line] += 1

local_urls = set()
for p in dist.rglob("*.html"):
    rel = p.relative_to(dist).as_posix()
    if rel == "404.html":
        continue
    local_urls.add(LIVE + "/" + (rel[: -len("index.html")] if rel.endswith("index.html") else rel))
local_only = sorted(local_urls - set(urls))

print(f"라이브 사이트맵 URL {len(urls)}개 · 같음 {len(same)} · 다름 {len(diff)} · 로컬 없음 {len(missing)}")
print(f"라이브에만 있는 URL: {missing}")
print(f"로컬에만 있는 URL: {local_only}")
print("자주 나온 차이 줄 (상위 8개):")
for line, n in diff_lines.most_common(8):
    print(f"  {n:3d}  {line[:110]}")
```

## 실행 결과: 12월 22일 오전, 오늘 5편 배포 전

```
라이브 사이트맵 URL 43개 · 같음 0 · 다름 42 · 로컬 없음 1
라이브에만 있는 URL: ['https://jadonglog.com/about/']
로컬에만 있는 URL: []
자주 나온 차이 줄 (상위 8개):
   84  +<a href="/about/">소개</a>
   42  +</li>
   42  +<li>
    1  -<p>
    1  -<strong>문의 메일 주소를 준비 중입니다.</strong>
    1  +<p>문의 메일: <a href="mailto:…">…</a>
```

읽는 법은 이렇습니다. 페이지 42개가 전부 다르지만, 차이 줄을 모아 보면 원인은 세 가지로 좁혀집니다.

- `+<a href="/about/">소개</a>`가 84번 나왔습니다. 42개 페이지마다 상단 메뉴와 하단 링크, 두 곳에 같은 링크가 붙은 것입니다.
- `+<li>`와 `+</li>`가 42번씩 나온 것은 하단 링크 목록에 항목 하나가 끼어들었기 때문입니다.
- 문의 페이지 한 곳에서 "문의 메일 주소를 준비 중입니다"가 메일 주소로 바뀌었습니다.
- 그리고 라이브에만 있는 주소가 `/about/` 하나입니다.

페이지 수만 보면 "42개가 깨졌다"로 보이지만, 실제로 고칠 곳은 템플릿 두 곳과 문의 페이지 한 곳입니다. 차이 줄을 빈도순으로 세면 이렇게 원인이 좁혀집니다.

## 스크립트가 보지 못하는 것

- HTTP 상태 코드와 응답 시간은 보지 않습니다. 그건 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/), RSS 항목과의 대조는 [RSS 피드 검증 스크립트](/blog/rss-feed-sitemap-check-script/) 몫입니다.
- 브라우저처럼 `Accept: text/html`로 요청하면 Cloudflare가 분석용 스크립트를 응답 끝에 덧붙입니다. 배포한 파일 자체를 비교하려고 이 스크립트는 `Accept: */*`로 요청합니다.
- 사이트맵에 들어가지 않는 정적 파일(CSS, 이미지, `robots.txt`, `ads.txt`)은 비교하지 않습니다.
- 자바스크립트가 실행된 뒤에야 바뀌는 화면은 비교하지 않습니다. 정적 HTML 문자열만 봅니다.

## 다음에 할 것

오늘 배포 뒤에 같은 스크립트를 다시 돌려 `같음 48 · 다름 0 · 로컬 없음 0`이 나오는지 확인합니다. 그리고 다음 정기 배포 전에는 이 스크립트를 먼저 돌려, 라이브에 저장소 밖의 변경이 생겼는지 보는 순서로 루틴에 넣습니다. 스크립트 파일을 저장소 `scripts/`로 옮기는 일은 [발행 전 점검 스크립트가 저장소에 없는 상태](/blog/preflight-script-not-in-repo/)와 함께 미뤄 두었습니다.

**이어서 해보기**  
[소개 페이지가 서로 다를 때](/blog/about-page-live-only-mismatch/)
