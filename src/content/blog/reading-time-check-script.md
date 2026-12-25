---
title: "글마다 'N분 읽기'가 맞는지 라이브 48편에서 대조하는 파이썬 스크립트"
description: "글 페이지에 표시되는 'N분 읽기'가 사이트 계산식과 같은지 라이브 48편에서 확인하는 스크립트입니다. 화면 표시와 계산이 48편 모두 일치했고 3분 10편·4분 20편 같은 분포가 나왔습니다. Math.round와 Python round()의 반올림 차이와 한계를 정리했습니다."
pubDate: 2026-12-25
category: "자동화 스크립트"
tags: ["파이썬", "배포 확인", "읽기 시간", "글 발행", "자동화 스크립트"]
draft: false
order: 52
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>글 페이지에서 'N분 읽기'만 뽑아 보기</strong><p>본문이 아닌 머리 부분에 표시되는 글자만 뽑습니다.</p><pre>curl -s https://jadonglog.com/blog/external-link-audit-script/ | grep -o '[0-9]*분 읽기'</pre><p class="check">이 글의 화면에 보이는 분 수와 같은 숫자가 나와야 합니다. 나오지 않으면 템플릿의 문구가 바뀐 것이니 스크립트의 정규식도 함께 고쳐야 합니다.</p></aside>

글 페이지 머리에는 `케빈 · 2026년 12월 24일 · 4분 읽기`처럼 읽는 데 걸릴 시간이 붙습니다. 이 숫자는 `src/lib/posts.ts`의 `readingTime()` 함수가 글 마크다운을 읽어 계산합니다. 코드 블록과 HTML 태그, 마크다운 기호를 걷어낸 글자 수를 500으로 나누고 반올림하며, 최소값은 1분입니다. [발행 전 점검 스크립트](/blog/python-publish-checklist-script/)가 같은 기준으로 "N분"을 찍지만, 정작 라이브 페이지에 표시되는 숫자가 이 계산과 같은지 확인한 적은 없었습니다.

어제 [발행 뒤 숫자 대조 스크립트](/blog/publish-count-consistency-script/)는 홈과 목록의 글 수를 셌습니다. 오늘은 그 옆에 `reading_time_check.py`를 만들어 글마다 표시되는 분 수를 계산값과 맞춰 봤습니다.

근거는 세 가지입니다.

- 스크립트는 2026년 12월 25일 직접 작성해 실행했습니다. 표준 라이브러리(`urllib.request`, `re`)만 쓰고 Python 3.12에서 돌렸습니다.
- 대상은 이 글을 쓰기 전 라이브에 있던 `src/content/blog/`의 마크다운 48편입니다. 오늘 5편은 빠졌습니다.
- 아래 코드와 출력은 실제로 돌린 결과 그대로입니다. 이 스크립트도 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 확인하나

1. 글마다 프론트매터를 뺀 본문을 읽어 사이트의 `plainTextLength()`와 같은 순서로 코드 블록·HTML 태그·링크 주소·마크다운 기호를 걷어냅니다.
2. 남은 글자 수를 500으로 나누고, 사이트와 같은 반올림 규칙으로 분을 계산합니다. 최소 1분입니다.
3. 라이브 페이지 `https://jadonglog.com/blog/{슬러그}/`에 요청을 보내 `N분 읽기` 글자를 찾습니다.
4. 화면의 숫자와 계산한 숫자를 비교하고, 화면에 나온 분 수의 분포를 출력합니다.

## 코드

```python
#!/usr/bin/env python3
"""글마다 표시되는 'N분 읽기'가 계산식과 맞는지 라이브 페이지에서 확인한다.
python3 reading_time_check.py src/content/blog
"""
import collections
import pathlib
import re
import sys
import urllib.request

BASE = "https://jadonglog.com"


def plain_text(md):
    """site의 plainTextLength와 같은 순서로 코드·태그·기호를 걷어낸다."""
    t = re.sub(r"```[\s\S]*?```", " ", md)
    t = re.sub(r"<[^>]+>", " ", t)
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t)
    t = re.sub(r"[#>*_`|\-]", " ", t)
    return re.sub(r"\s+", "", t)


def minutes(md):
    # JavaScript Math.round(x)는 .5를 올린다. Python round()와 다르므로 floor(x+0.5)를 쓴다.
    return max(1, int(len(plain_text(md)) / 500 + 0.5))


root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
posts = sorted(root.glob("*.md"))
match = 0
missing = []
diffs = []
dist = collections.Counter()
for p in posts:
    md = p.read_text(encoding="utf-8").split("\n---", 1)[1]
    want = minutes(md)
    url = f"{BASE}/blog/{p.stem}/"
    req = urllib.request.Request(url, headers={"User-Agent": "reading-time-check/1.0"})
    html = urllib.request.urlopen(req, timeout=20).read().decode("utf-8")
    m = re.search(r"(\d+)분 읽기", html)
    if not m:
        missing.append(p.stem)
        continue
    got = int(m.group(1))
    dist[got] += 1
    if got == want:
        match += 1
    else:
        diffs.append(f"{p.stem}: 화면 {got}분 / 계산 {want}분 ({len(plain_text(md))}자)")

print(f"글 {len(posts)}편 · 화면에 'N분 읽기'가 있는 글 {sum(dist.values())}편 (없는 글 {len(missing)}편)")
print(f"계산식과 일치 {match}편 · 불일치 {len(diffs)}편")
print("화면 표시 분포:", " / ".join(f"{k}분 {v}편" for k, v in sorted(dist.items())))
if diffs:
    print("불일치:")
    for line in diffs:
        print("  " + line)
if missing:
    print("표시 없음:", ", ".join(missing))
```

## 실행 결과: 48편 기준

```
글 48편 · 화면에 'N분 읽기'가 있는 글 48편 (없는 글 0편)
계산식과 일치 48편 · 불일치 0편
화면 표시 분포: 3분 10편 / 4분 20편 / 5분 8편 / 6분 5편 / 7분 2편 / 8분 2편 / 9분 1편
```

## 읽어 본 결과

48편 모두 화면의 숫자와 계산한 숫자가 같았습니다. 'N분 읽기'가 없는 글도 없었습니다. 분포는 4분이 20편으로 가장 많고(48편의 41.7%), 3분 10편, 5분 8편, 6분 5편 순입니다. 7분 이상은 5편입니다.

가장 긴 글은 [월 목표 수익 넣으면 필요한 방문자·글 수 뽑아주는 애드센스 역산 계산기 (+파이썬·웹 코드)](/blog/adsense-revenue-reverse-calculator/)로 글자 수 4,715자, 9분입니다. 가장 짧은 글은 [로컬 빌드와 라이브 HTML 비교 스크립트: 배포 전 차이를 줄 단위로 찾기](/blog/dist-live-diff-script/)로 1,329자, 3분입니다. 가장 짧은 글도 2.66분이라 최소값 1분이 적용된 글은 없었습니다.

계산식을 옮기다 한 곳 조심한 부분이 있습니다. JavaScript의 `Math.round()`는 2.5를 3으로 올리지만, Python의 `round()`는 2.5를 짝수인 2로 내립니다. 글자 수 1,250자가 나오면 사이트는 3분, Python 기본 반올림은 2분으로 갈립니다. 그래서 스크립트는 `round()` 대신 `int(x + 0.5)`를 씁니다. 이번 48편에는 500으로 나눈 값이 정확히 .5인 글이 없었지만, 다음 글에서는 생길 수 있습니다.

## 스크립트가 보지 못하는 것

- 계산식과 화면 표시가 같은지만 봅니다. "500자에 1분"이라는 기준이 실제 사람의 읽는 속도와 맞는지는 측정하지 않았습니다.
- HTML에서 `N분 읽기`라는 글자를 정규식으로 찾습니다. 템플릿 문구가 "약 N분"처럼 바뀌면 못 찾습니다.
- 라이브 페이지만 봅니다. 배포 전에 돌리면 이전 빌드의 숫자를 보게 됩니다.
- 글자 수 계산은 사이트 함수의 처리 순서를 그대로 옮긴 것이라, 사이트 함수가 바뀌면 스크립트도 함께 고쳐야 합니다.
- 오늘 5편은 빠진 48편 기준입니다. 오늘 쓴 글을 더하면 분포와 평균이 조금 달라집니다.

## 다음에 할 것

1. 오늘 5편을 배포한 뒤 53편으로 다시 돌려, 48편 기준 값과 어디가 달라졌는지 봅니다.
2. 배포 뒤 확인 순서에 넣습니다. 지금은 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)로 HTTP 200을 보고 [발행 뒤 숫자 대조 스크립트](/blog/publish-count-consistency-script/)로 글 수를 본 다음, 이 스크립트로 표시값을 봅니다.
3. 이 스크립트도 저장소 밖에 있으니, 점검 스크립트를 저장소로 옮길 때 함께 정리할지 정합니다.

**이어서 해보기**  
[발행 뒤 숫자 대조 스크립트: 홈 48·카테고리 12·사이트맵 59·RSS 48](/blog/publish-count-consistency-script/)
