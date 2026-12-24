---
title: "발행 뒤 숫자 대조 스크립트: 홈 48·카테고리 12·사이트맵 59·RSS 48"
description: "배포 뒤 라이브 홈·전체 글·카테고리 페이지·사이트맵·RSS의 글 수가 서로 같은지 한 번에 세는 파이썬 스크립트입니다. 12월 24일 48편 배포 뒤 실행해 다섯 곳이 모두 맞는지 확인한 실제 출력과 한계를 정리했습니다."
pubDate: 2026-12-24
category: "자동화 스크립트"
tags: ["파이썬", "배포 확인", "글 발행", "사이트맵", "자동화 스크립트"]
draft: false
order: 48
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>사이트맵과 RSS 개수 직접 세기</strong><p>터미널에서 두 명령을 실행해 사이트맵 주소 수와 RSS 항목 수를 각각 세어 보세요.</p><pre>curl -s https://jadonglog.com/sitemap-0.xml | grep -o '&lt;loc&gt;' | wc -l
curl -s https://jadonglog.com/rss.xml | grep -o '&lt;item&gt;' | wc -l</pre><p class="check">사이트맵은 글 말고 고정 페이지도 들어 있어 RSS 개수보다 큽니다. 두 수가 어떤 차이인지 글 주소만 골라 세어 비교해 보세요.</p></aside>

배포 확인 스크립트는 이제 여러 개 있습니다. [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)는 사이트맵 주소마다 HTTP 200과 페이지 제목을 보고, [사이트맵 스냅샷 비교 스크립트](/blog/sitemap-snapshot-diff-script/)는 어제와 달라진 주소를 보고, [RSS 피드 검증 스크립트](/blog/rss-feed-sitemap-check-script/)는 RSS 항목과 사이트맵의 글을 대조합니다. 그런데 홈 화면에 표시되는 "글 48편"이나 카테고리 필터의 숫자, 카테고리 페이지의 카드 수는 따로 확인하지 않았습니다. 상태 코드가 모두 200이어도 페이지 안의 숫자 하나가 다른 수를 세고 있을 수 있습니다.

오늘 `count_check.py`를 만들어 오늘 5편을 배포한 뒤 라이브 사이트에 돌렸습니다.

근거는 세 가지입니다.

- 스크립트는 2026년 12월 24일 직접 작성해 실행했습니다. 표준 라이브러리(`urllib.request`, `re`)만 쓰고 Python 3.12에서 돌렸습니다.
- 대상은 `https://jadonglog.com`의 홈, `/blog/`, 카테고리 페이지 4개, `/sitemap-0.xml`, `/rss.xml`입니다. 기대값은 `src/content/blog/`의 마크다운 48편(오늘 5편 포함)에서 뽑았습니다.
- 아래 코드와 출력은 배포 뒤 실행한 결과 그대로입니다. 이 스크립트도 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 검사하나

1. 로컬 마크다운 48편을 읽어 전체 글 수와 카테고리별 글 수, 가장 최신 `pubDate`를 구합니다.
2. 홈 HTML에서 기준일(`<strong>…</strong> 기준`), 상단 글 수(`글 <strong>N편</strong>`), 카테고리 필터 탭 다섯 개의 숫자, 글 카드 수(`class="post-card"`)를 읽습니다.
3. `/blog/`의 "전체 (N)" 표시와 카드 수를 읽습니다.
4. 카테고리 페이지 4개의 카드 수를 읽습니다.
5. `/sitemap-0.xml`의 전체 주소 수, 글 주소(`/blog/<슬러그>/`) 수, 고정 페이지 수를 세고 고정 경로 11개가 빠지지 않았는지 봅니다.
6. `/rss.xml`의 `<item>` 수를 셉니다.
7. 각 값을 기대값과 비교해 OK 또는 NG로 출력합니다.

## 코드

```python
#!/usr/bin/env python3
"""배포 뒤 라이브 페이지의 글 수가 서로 같은지 센다.
python3 count_check.py src/content/blog
"""
import collections
import datetime
import pathlib
import re
import sys
import urllib.request

BASE = "https://jadonglog.com"
CATS = {
    "blog-automation": "블로그 자동화",
    "ai-tools": "AI 도구 실험",
    "failure-log": "실패·보류 기록",
    "scripts": "자동화 스크립트",
}
FIXED = [
    "/", "/about/", "/blog/", "/category/",
    "/category/blog-automation/", "/category/ai-tools/",
    "/category/failure-log/", "/category/scripts/",
    "/contact/", "/privacy/", "/terms/",
]


def get(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "count-check/1.0"})
    return urllib.request.urlopen(req, timeout=20).read().decode("utf-8")


root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
local = collections.Counter()
latest = ""
for p in sorted(root.glob("*.md")):
    fm = p.read_text(encoding="utf-8").split("\n---", 1)[0]
    cat = re.search(r'^category:\s*"?([^"\n]+)"?\s*$', fm, re.M).group(1)
    date = re.search(r"^pubDate:\s*(\S+)", fm, re.M).group(1)
    local[cat] += 1
    latest = max(latest, date)
total = sum(local.values())
d = datetime.date.fromisoformat(latest)
expect_date = f"{d.year}년 {d.month}월 {d.day}일"

checks = []
home = get("/")
hero_date = re.search(r"<strong>([^<]+)</strong> 기준", home).group(1)
hero_total = int(re.search(r"글 <strong>(\d+)편</strong>", home).group(1))
tabs = {slug: int(n) for slug, n in re.findall(
    r'data-filter="([^"]+)"[^>]*>\s*[^<]*<span class="count">(\d+)</span>', home)}
checks.append(("홈 기준일", hero_date, expect_date))
checks.append(("홈 상단 글 수", hero_total, total))
checks.append(("홈 카드 수", home.count('class="post-card'), total))
checks.append(("홈 필터 전체", tabs["all"], total))
for slug, name in CATS.items():
    checks.append((f"홈 필터 {name}", tabs[slug], local[name]))

blog = get("/blog/")
checks.append(("전체 글 페이지 표시", int(re.search(r"전체 \((\d+)\)", blog).group(1)), total))
checks.append(("전체 글 페이지 카드", blog.count('class="post-card'), total))
for slug, name in CATS.items():
    page = get(f"/category/{slug}/")
    checks.append((f"카테고리 {name} 카드", page.count('class="post-card'), local[name]))

locs = re.findall(r"<loc>([^<]+)</loc>", get("/sitemap-0.xml"))
blog_urls = [u for u in locs if re.search(r"/blog/[a-z0-9-]+/$", u)]
fixed_urls = [u for u in locs if not re.search(r"/blog/[a-z0-9-]+/$", u)]
checks.append(("사이트맵 글 주소", len(blog_urls), total))
checks.append(("사이트맵 고정 페이지", len(fixed_urls), len(FIXED)))
checks.append(("사이트맵 전체 URL", len(locs), total + len(FIXED)))
missing = [p for p in FIXED if BASE + p not in locs]
checks.append(("사이트맵 고정 경로 누락", len(missing), 0))

rss_items = len(re.findall(r"<item>", get("/rss.xml")))
checks.append(("RSS item", rss_items, total))

print(f"글 파일 {total}편 (" + " / ".join(f"{n} {local[n]}" for n in CATS.values()) + f") · 최신 날짜 {latest}")
for name, actual, expected in checks:
    ok = actual == expected
    print(f"[{'OK' if ok else 'NG'}] {name}: {actual}" + ("" if ok else f" (기대 {expected})"))
bad = sum(1 for _, actual, expected in checks if actual != expected)
print(f"결과: {len(checks)}개 항목 중 일치 {len(checks) - bad}개, 불일치 {bad}개")
```

## 실행 결과: 48편 배포 뒤

```
글 파일 48편 (블로그 자동화 12 / AI 도구 실험 12 / 실패·보류 기록 12 / 자동화 스크립트 12) · 최신 날짜 2026-12-24
[OK] 홈 기준일: 2026년 12월 24일
[OK] 홈 상단 글 수: 48
[OK] 홈 카드 수: 48
[OK] 홈 필터 전체: 48
[OK] 홈 필터 블로그 자동화: 12
[OK] 홈 필터 AI 도구 실험: 12
[OK] 홈 필터 실패·보류 기록: 12
[OK] 홈 필터 자동화 스크립트: 12
[OK] 전체 글 페이지 표시: 48
[OK] 전체 글 페이지 카드: 48
[OK] 카테고리 블로그 자동화 카드: 12
[OK] 카테고리 AI 도구 실험 카드: 12
[OK] 카테고리 실패·보류 기록 카드: 12
[OK] 카테고리 자동화 스크립트 카드: 12
[OK] 사이트맵 글 주소: 48
[OK] 사이트맵 고정 페이지: 11
[OK] 사이트맵 전체 URL: 59
[OK] 사이트맵 고정 경로 누락: 0
[OK] RSS item: 48
결과: 19개 항목 중 일치 19개, 불일치 0개
```

## 읽어 본 결과

숫자를 세는 곳은 홈·전체 글 목록·카테고리 페이지·사이트맵·RSS 다섯 곳입니다. 다섯 곳이 모두 48편으로 같았습니다. 카테고리별로도 홈 필터와 카테고리 페이지 카드 수가 각각 12편으로 로컬 마크다운 파일의 수와 맞았습니다.

사이트맵 전체 URL은 59개입니다. 글 주소 48개와 고정 페이지 11개입니다. 고정 페이지는 홈, `/about/`, `/blog/`, `/category/`, 카테고리 4개, `/contact/`, `/privacy/`, 그리고 오늘 새벽에 더해진 `/terms/`입니다. 글 48편만 세면 RSS와 같은 48이지만, 사이트맵은 고정 페이지가 들어가서 59가 맞습니다. 그래서 스크립트에서 글 주소와 고정 주소를 나눠 셌습니다.

배포 전 라이브(43편, 고정 페이지 11개)에서도 같은 스크립트가 19개 항목 모두 일치로 나왔습니다. 오늘 배포 뒤 값만 48과 59로 바뀌었습니다. [매일 5편 발행 9일째 점검](/blog/daily-five-posts-day9-review/)에서 손으로 적은 표와도 같은 숫자입니다.

## 스크립트가 보지 못하는 것

- 개수만 봅니다. 페이지에 실린 제목이나 설명, 링크가 맞는지는 보지 않습니다. 예를 들어 글이 하나 빠지고 다른 글이 두 번 실려도 수가 같으면 통과로 나옵니다.
- 홈·카테고리 HTML의 클래스 이름과 태그 모양을 기준으로 셉니다. 템플릿이 바뀌어 `class="post-card"`나 필터 탭의 구조가 달라지면 스크립트도 고쳐야 합니다.
- 사이트맵 주소가 실제로 200인지는 보지 않습니다. 그 일은 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)가 합니다.
- RSS 항목이 사이트맵 글과 같은 주소인지, 최신순인지도 보지 않습니다. [RSS 피드 검증 스크립트](/blog/rss-feed-sitemap-check-script/)가 확인합니다.
- 사람이 배포 뒤에 직접 돌려야 합니다. 정기 발행 실행에 자동으로 붙이지는 않았습니다.

## 다음에 할 것

1. 정기 배포 뒤 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/) → 이 스크립트 → [RSS 피드 검증 스크립트](/blog/rss-feed-sitemap-check-script/) 순서로 돌립니다.
2. 고정 페이지가 늘면 스크립트의 `FIXED` 목록도 함께 고칩니다. 오늘 `/terms/`가 늘었을 때처럼 목록에 빠진 경로가 있으면 "고정 경로 누락" 항목이 NG로 잡습니다.
3. 이 스크립트 파일도 저장소 밖에 있으니, 점검 스크립트를 저장소로 옮길 때 함께 정리할지 정합니다.

**이어서 해보기**  
[RSS 피드 검증 스크립트: rss.xml 항목을 사이트맵·글 파일과 대조하기](/blog/rss-feed-sitemap-check-script/)
