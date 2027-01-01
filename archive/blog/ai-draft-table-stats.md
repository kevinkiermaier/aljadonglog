---
title: "AI 초안 53편의 표 102개: 표가 든 글 44편, 가장 큰 표는 19행"
description: "12월 26일 53편의 마크다운 표를 세었습니다. 표가 있는 글은 44편(83.0%), 표는 102개, 데이터 행은 569개입니다. 가장 큰 표는 19행이고 열은 2~6개입니다. 빌드한 HTML에는 103개가 있어 차이가 나는 이유와 파이프가 든 칸을 세는 함정을 함께 정리했습니다."
pubDate: 2026-12-26
category: "AI 도구 실험"
tags: ["AI 글쓰기", "표", "통계", "마크다운", "AI 도구 실험"]
draft: false
order: 54
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>글 파일 하나에서 표 개수 세기</strong><p>아래 명령은 구분선 줄 수를 셉니다. 구분선 한 줄이 마크다운 표 하나입니다.</p><pre>grep -c '| --- |' src/content/blog/daily-five-posts-day10-review.md</pre><p class="check">daily-five-posts-day10-review 파일은 5가 나옵니다. 다만 코드 블록 안에 같은 모양의 예시가 있으면 함께 세므로, 펜스 안을 빼고 세는 코드가 따로 필요합니다.</p></aside>

12월 23일 [AI 초안에서 긴 문장 찾기, 파이썬으로 1,267문장 분석하기](/blog/ai-draft-sentence-length-stats/)에서는 문장을, 12월 24일 [AI 초안 43편의 코드 블록 100개 중 40개에 언어 표시가 없다](/blog/ai-draft-code-block-audit/)에서는 코드 블록을, 12월 25일 [AI 초안 48편의 소제목 298개 중 214개가 한 번만 쓰였다](/blog/ai-draft-heading-names-audit/)에서는 소제목을 셌습니다. 오늘은 글 안의 표를 셌습니다. AI 초안이 숫자와 비교표를 얼마나 자주, 어떤 크기로 넣는지 보려는 것입니다.

근거는 네 가지입니다.

- 대상은 2026년 12월 26일 오늘 5편을 쓰기 전 `src/content/blog/`의 마크다운 53편입니다.
- 글마다 프론트매터를 뺀 본문을 줄 단위로 읽어, 줄이 백틱 세 개로 시작하면 코드 블록 안으로 보고 건너뛰었습니다. 코드 블록 밖에서 파이프로 채운 줄 바로 다음에 `| --- |` 꼴 구분선이 오면 표 하나로 셌습니다.
- 표의 크기는 헤더 줄을 뺀 데이터 행 수와 헤더 줄의 칸 수로 셌습니다. 굵게나 링크 같은 서식은 그대로 두고 칸 수만 나눴습니다.
- 빌드 결과 `dist/blog/*/index.html`의 `<table` 개수와 대조했습니다. 아래 코드와 출력은 Python 3.12에서 직접 돌린 결과 그대로입니다. 이 스크립트는 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 셌나

1. 본문을 줄 단위로 읽어 코드 블록(백틱 세 개로 여는 줄과 닫는 줄 사이)을 건너뜁니다.
2. 코드 블록 밖에서 `| --- | --- |` 꼴의 구분선 줄을 찾습니다. 그 바로 앞줄이 헤더 줄입니다.
3. 구분선 다음에 이어지는, 파이프로 시작하는 줄을 데이터 행으로 셉니다. 헤더 줄은 세지 않습니다.
4. 표마다 데이터 행 수와 헤더의 칸 수를 기록하고 글별·열 수별로 모읍니다.

## 세는 코드

```python
#!/usr/bin/env python3
"""AI 초안 글 본문의 마크다운 표를 센다.
python3 table_audit.py src/content/blog
"""
import collections
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
sep = re.compile(r"^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$")


def cell_count(line):
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    return len(s.split("|"))


posts = sorted(root.glob("*.md"))
tables = []
for p in posts:
    body = p.read_text(encoding="utf-8").split("\n---", 1)[1]
    lines = body.split("\n")
    inside = False
    i = 0
    while i < len(lines):
        line = lines[i]
        if line.startswith("```"):
            inside = not inside
            i += 1
            continue
        if not inside and sep.match(line) and i > 0 and "|" in lines[i - 1]:
            cols = cell_count(lines[i - 1])
            j = i + 1
            rows = 0
            while j < len(lines) and lines[j].strip().startswith("|"):
                rows += 1
                j += 1
            tables.append((p.stem, rows, cols))
            i = j
            continue
        i += 1

with_table = len({t[0] for t in tables})
rows_total = sum(t[1] for t in tables)
print(f"글 {len(posts)}편 · 표가 있는 글 {with_table}편 ({with_table / len(posts) * 100:.1f}%) · 표 {len(tables)}개")
print(f"데이터 행 합계 {rows_total}개 · 표 한 개당 평균 {rows_total / len(tables):.1f}행 · 평균 {sum(t[2] for t in tables) / len(tables):.1f}열")
print("열 수 분포:", " / ".join(f"{c}열 {n}개" for c, n in sorted(collections.Counter(t[2] for t in tables).items())))
print("데이터 행이 가장 많은 표:")
for slug, rows, cols in sorted(tables, key=lambda t: (-t[1], t[0]))[:5]:
    print(f"  {rows}행 {cols}열  {slug}")
print("표가 없는 글:", ", ".join(sorted(set(p.stem for p in posts) - {t[0] for t in tables})))
```

## 실행 결과: 53편 기준

```
글 53편 · 표가 있는 글 44편 (83.0%) · 표 102개
데이터 행 합계 569개 · 표 한 개당 평균 5.6행 · 평균 3.1열
열 수 분포: 2열 32개 / 3열 42개 / 4열 21개 / 5열 3개 / 6열 4개
데이터 행이 가장 많은 표:
  19행 3열  cloudflare-static-assets-url-rules
  18행 5열  ai-draft-18-posts-structure-stats
  13행 3열  daily-five-posts-preflight-checks
  12행 3열  dist-output-size-audit
  11행 3열  python-publish-checklist-script
표가 없는 글: about-page-live-only-mismatch, ai-draft-code-block-audit, ai-draft-paragraph-openers, dist-live-diff-script, external-link-audit-script, publish-count-consistency-script, reading-time-check-script, rss-feed-sitemap-check-script, tag-overlap-link-suggest-script
```

## 읽어 본 숫자

53편 가운데 44편(83.0%)에 표가 있고, 표가 없는 글은 9편입니다. 표는 모두 102개이고 데이터 행은 569개입니다. 표 한 개에 평균 5.6행, 3.1열이 붙습니다.

열 수로는 3열이 42개로 가장 많고, 2열 32개, 4열 21개, 5열 3개, 6열 4개입니다. 2~3열 표가 74개로 전체의 72.5%입니다. 칸이 두세 개인 작은 표가 대부분입니다.

| 카테고리 | 글 | 표가 있는 글 | 표 |
| --- | --- | --- | --- |
| 블로그 자동화 | 14편 | 14편 | 39개 |
| AI 도구 실험 | 13편 | 11편 | 31개 |
| 실패·보류 기록 | 13편 | 12편 | 21개 |
| 자동화 스크립트 | 13편 | 7편 | 11개 |

표가 없는 9편을 카테고리로 나누면 자동화 스크립트가 6편([로컬 빌드와 라이브 HTML 비교 스크립트](/blog/dist-live-diff-script/), [외부 링크 점검 스크립트](/blog/external-link-audit-script/), [발행 뒤 숫자 대조 스크립트](/blog/publish-count-consistency-script/), [읽는 시간 대조 스크립트](/blog/reading-time-check-script/), [RSS 피드 검증 스크립트](/blog/rss-feed-sitemap-check-script/), [태그 겹침으로 내부 링크 후보 찾기 스크립트](/blog/tag-overlap-link-suggest-script/)), AI 도구 실험이 2편([코드 블록 감사](/blog/ai-draft-code-block-audit/), [문단 첫 두 단어](/blog/ai-draft-paragraph-openers/)), 실패·보류 기록이 1편([라이브에만 되살아난 소개 페이지](/blog/about-page-live-only-mismatch/))입니다. 자동화 스크립트 13편 중 7편에만 표가 있습니다. 코드 블록과 번호 목록이 표 자리를 대신하는 구조입니다.

표를 많이 넣은 글은 비교 글이나 점검 표가 붙은 글입니다. 표를 6개 넣은 글은 [Claude vs Codex 블로그 자동화 실전 비교](/blog/claude-vs-codex-blog-workflow/)와 [블로그 자동화 Make vs n8n vs 파이썬](/blog/make-vs-n8n-vs-python-automation/)입니다. 5개를 넣은 글은 [애드센스 역산 계산기](/blog/adsense-revenue-reverse-calculator/), [열흘째 점검](/blog/daily-five-posts-day10-review/), [Search Console 사이트맵 제출](/blog/gsc-sitemap-first-indexing/)입니다.

가장 큰 표는 [Cloudflare Workers 정적 자산 URL 규칙](/blog/cloudflare-static-assets-url-rules/)의 19행 3열 표입니다. 그다음이 [AI 초안 18편을 숫자로 세어 봤다](/blog/ai-draft-18-posts-structure-stats/)의 18행 5열 표입니다. 열이 가장 많은 표는 6열짜리 4개로, 이 18편 통계 글의 7행 6열 표와 [AI 초안 23편의 '근거' 표시 감사](/blog/ai-draft-evidence-labels-audit/)의 4행 6열 표, [열흘째 점검](/blog/daily-five-posts-day10-review/)의 4행 6열 표, [매일 글 5편을 올릴 때 어디서 시간이 걸릴까?](/blog/daily-five-posts-timing-record/)의 5행 6열 표입니다.

## 빌드한 HTML에는 103개가 나온다

53편으로 빌드한 로컬 `dist/`에서 같은 수를 세면 1개가 더 나옵니다.

```bash
grep -o '<table' dist/blog/*/index.html | wc -l
```

이 값이 103입니다. 마크다운 표 102개보다 1개 많습니다. 차이는 [애드센스 역산 계산기](/blog/adsense-revenue-reverse-calculator/) 글에서 납니다. 그 글에는 마크다운 표가 5개 있고, 계산기 위젯 마크업에 직접 쓴 `<table>` 한 개가 더 있습니다. 위의 세는 코드는 마크다운 구분선 줄만 보므로 HTML로 직접 쓴 표는 세지 않습니다. 이 글의 102개는 마크다운 표 기준입니다. 오늘 5편이 표 11개를 더하므로 58편으로 빌드하면 이 값은 114가 됩니다.

## 파이프가 든 셀은 칸 수가 다르게 세진다

[글 43편에 구조화 데이터(JSON-LD)가 0건](/blog/no-json-ld-structured-data-yet/) 글의 표에는 셀 안에 파이프가 든 행이 하나 있습니다. 소스에는 `제목 + \\| AI 자동로그`처럼 적혀 있고, 빌드한 HTML에는 `<code>| AI 자동로그</code>` 한 칸으로 정상 렌더링됩니다. 그런데 이 줄을 파이프 글자로만 나누면 3칸 표가 4칸으로 세집니다. 이번 집계에서 열 수를 헤더 줄만 보고 센 이유가 여기 있습니다. 데이터 행의 칸 수까지 검사하는 점검을 넣으려면 역슬래시로 이스케이프한 파이프를 먼저 걷어내야 합니다.

## 이 숫자로 말할 수 없는 것

- 표의 개수와 크기만 셉니다. 표 안의 숫자가 맞는지, 표가 문장보다 읽기 쉬운지는 재지 않았습니다.
- 마크다운 파이프 표만 셉니다. 계산기 위젯처럼 HTML로 직접 쓴 표는 빠집니다.
- 코드 블록 안의 파이프 예시는 표로 세지 않았습니다. 반대로 인라인 코드 안의 파이프는 데이터 행의 칸 수를 어긋나게 합니다.
- 53편 기준이며 오늘 5편은 빠졌습니다. 오늘 쓴 글에도 표가 들어가면 다음에 다시 세면 102개보다 늘어납니다.
- '표 한 개당 평균 행'은 소수 첫째 자리로 반올림한 값입니다.

## 다음에 할 것

1. 오늘 5편을 배포한 뒤 58편으로 다시 돌려 102개에서 얼마나 늘었는지 봅니다.
2. 칸 수 검사를 넣어 헤더와 데이터 행의 칸 수가 다른 표를 찾아냅니다. 지금까지 확인된 것은 이스케이프한 파이프가 든 1행입니다.
3. [발행 전 점검 스크립트](/blog/python-publish-checklist-script/)에 '표가 없는 글'을 경고하는 항목은 넣지 않았습니다. 표 유무가 글의 품질 기준은 아니기 때문입니다.

**이어서 해보기**  
[AI 초안 43편의 코드 블록 100개 중 40개에 언어 표시가 없다](/blog/ai-draft-code-block-audit/)
