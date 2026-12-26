---
title: "AI 초안 53편의 인라인 코드 1,019개: 가장 자주 감싼 말은 order 19번"
description: "12월 26일 53편의 인라인 코드 1,019개를 세었습니다. 서로 다른 내용 467개 중 278개(59.5%)가 한 번만 쓰였고, 가장 자주 감싼 말은 order 19번, src/content/blog/ 17번입니다. 공백만 걸린 11개도 정리했습니다."
pubDate: 2026-12-26
category: "AI 도구 실험"
tags: ["AI 글쓰기", "인라인 코드", "통계", "마크다운", "AI 도구 실험"]
draft: false
order: 58
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>글 하나에서 백틱으로 감싼 말 세기</strong><p>아래 명령은 글 파일에서 백틱으로 감싼 말을 한 줄에 하나씩 뽑아 셉니다.</p><pre>grep -o '`[^`]*`' src/content/blog/reading-time-check-script.md | wc -l</pre><p class="check">reading-time-check-script 파일은 23이 나오지만, 이 글에서 세는 코드로 세면 16개입니다. 코드 블록 안의 예시와 코드 블록을 여는 백틱까지 함께 세기 때문입니다.</p></aside>

12월 24일 [AI 초안 43편의 코드 블록 100개 중 40개에 언어 표시가 없다](/blog/ai-draft-code-block-audit/)에서는 펜스로 감싼 코드 블록을 셌습니다. 12월 25일 [AI 초안 48편의 소제목 298개 중 214개가 한 번만 쓰였다](/blog/ai-draft-heading-names-audit/)에서는 소제목을 셌습니다. 오늘은 본문 한 줄 안에서 백틱 한 겹으로 감싼 말, 인라인 코드를 셌습니다. AI 초안이 파일 이름·필드 이름·경로를 얼마나 자주 코드 모양으로 쓰는지 보려는 것입니다.

근거는 네 가지입니다.

- 대상은 2026년 12월 26일 오늘 5편을 쓰기 전 `src/content/blog/`의 마크다운 53편입니다.
- 글마다 프론트매터를 뺀 본문을 줄 단위로 읽어, 줄이 백틱 세 개로 시작하면 코드 블록 안으로 보고 건너뛰었습니다.
- 코드 블록 밖의 줄에서 백틱과 백틱 사이에 줄바꿈 없이 든 글자만 셌습니다. 그 글자가 공백뿐이면 뺐습니다(아래에 따로 적었습니다).
- 아래 코드와 출력은 Python 3.12에서 직접 돌린 결과 그대로입니다. 이 스크립트는 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 셌나

1. 본문을 줄 단위로 읽어 코드 블록(백틱 세 개로 여는 줄과 닫는 줄 사이)을 건너뜁니다.
2. 남은 줄에서 백틱 한 겹으로 감싼 부분을 찾습니다. 한 줄 안에서 여러 번 나오면 여러 개로 셉니다.
3. 감싼 글자를 그대로 비교합니다. 대소문자와 슬래시를 바꾸지 않았습니다.
4. 글마다 개수를 세고, 많이 나온 글자와 한 번만 나온 글자를 나눕니다.

## 세는 코드

```python
#!/usr/bin/env python3
"""AI 초안 글 본문의 인라인 코드(백틱으로 감싼 말)를 센다.
python3 inline_code_audit.py src/content/blog
"""
import collections
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
posts = sorted(root.glob("*.md"))
counts = collections.Counter()
per_post = {}
blank = 0
for p in posts:
    body = p.read_text(encoding="utf-8").split("\n---", 1)[1]
    lines = []
    inside = False
    for line in body.split("\n"):
        if line.startswith("```"):
            inside = not inside
            continue
        if not inside:
            lines.append(line)
    codes = []
    for text in re.findall(r"`([^`\n]+)`", "\n".join(lines)):
        if text.strip() == "":
            blank += 1          # 백틱 글자를 보여 주려고 백틱을 여러 개 쓴 곳
            continue
        codes.append(text)
    per_post[p.stem] = len(codes)
    counts.update(codes)

total = sum(per_post.values())
once = sum(1 for c, n in counts.items() if n == 1)
vals = sorted(per_post.values())
print(f"글 {len(posts)}편 · 인라인 코드 {total}개 · 서로 다른 내용 {len(counts)}개")
print(f"한 번만 나온 내용 {once}개 ({once / len(counts) * 100:.1f}%) · 두 번 이상 {len(counts) - once}개")
print(f"글당 개수: 최소 {vals[0]} · 중간값 {vals[len(vals) // 2]} · 최대 {vals[-1]} · 평균 {total / len(posts):.1f}")
print("공백만 든 채 걸린 것:", blank, "개 (제외)")
print("자주 감싼 말 10개:")
for text, n in counts.most_common(10):
    print(f"  {n}회  {text}")
print("많이 쓴 글 3편:", ", ".join(f"{s}({n})" for s, n in sorted(per_post.items(), key=lambda x: -x[1])[:3]))
print("하나도 없는 글:", ", ".join(s for s, n in per_post.items() if n == 0))
```

## 실행 결과: 53편 기준

```
글 53편 · 인라인 코드 1019개 · 서로 다른 내용 467개
한 번만 나온 내용 278개 (59.5%) · 두 번 이상 189개
글당 개수: 최소 0 · 중간값 15 · 최대 91 · 평균 19.2
공백만 든 채 걸린 것: 11 개 (제외)
자주 감싼 말 10개:
  19회  order
  17회  src/content/blog/
  16회  scripts/
  16회  /blog/
  16회  lastmod
  15회  /about/
  15회  ads.txt
  15회  pubDate
  11회  robots.txt
  11회  new_post.py
많이 쓴 글 3편: cloudflare-static-assets-url-rules(91), no-json-ld-structured-data-yet(67), gsc-sitemap-first-indexing(49)
하나도 없는 글: ai-draft-tells-six-patterns, ai-review-pass-second-call, make-vs-n8n-vs-python-automation
```

## 읽어 본 숫자

53편에 인라인 코드는 모두 1,019개입니다. 서로 다른 내용은 467개이고, 이 가운데 278개(59.5%)는 한 번만 쓰였습니다. 나머지 189개가 두 번 이상 나왔습니다. 글자 하나하나를 비교한 값이라, 뜻이 같고 띄어쓰기가 다른 말은 다른 내용으로 셉니다.

글당 개수는 중간값 15개, 평균 19.2개, 가장 많은 글은 91개입니다. 구간별로 나누면 다음과 같습니다.

| 글당 인라인 코드 | 글 수 |
| --- | --- |
| 0개 | 3편 |
| 1~9개 | 17편 |
| 10~19개 | 12편 |
| 20~29개 | 10편 |
| 30개 이상 | 11편 |

하나도 없는 글 3편은 [AI 초안이 티나는 문장 6가지](/blog/ai-draft-tells-six-patterns/), [AI 초안 검수를 따로 맡긴 두 번째 호출](/blog/ai-review-pass-second-call/), [블로그 자동화 Make vs n8n vs 파이썬](/blog/make-vs-n8n-vs-python-automation/)입니다. 셋 다 문장으로 설명하는 글입니다.

가장 많이 감싼 말 10개를 보면, 명령어가 아니라 값과 이름입니다.

| 감싼 말 | 횟수 | 이 사이트에서 가리키는 것 |
| --- | --- | --- |
| `order` | 19회 | 프론트매터의 정렬 값 |
| `src/content/blog/` | 17회 | 글 파일 폴더 |
| `scripts/` | 16회 | 스크립트 폴더 |
| `/blog/` | 16회 | 내부 링크 주소의 앞부분 |
| `lastmod` | 16회 | 사이트맵 수정 날짜 항목 |
| `/about/` | 15회 | 소개 페이지 주소 |
| `ads.txt` | 15회 | 애드센스를 위한 파일 이름 |
| `pubDate` | 15회 | 발행 날짜 필드 |
| `robots.txt` | 11회 | 크롤링 규칙 파일 이름 |
| `new_post.py` | 11회 | 새 글 파일을 만드는 스크립트 이름 |

상위 10개를 합쳐도 151개로 전체의 14.8%입니다. 나머지는 대부분 한두 번씩만 쓴 파일 이름과 값입니다.

가장 많이 쓴 글은 [Cloudflare Workers 정적 자산 URL 규칙](/blog/cloudflare-static-assets-url-rules/) 91개입니다. 이어서 [글 43편에 구조화 데이터(JSON-LD)가 0건](/blog/no-json-ld-structured-data-yet/) 67개, [Search Console 사이트맵 제출](/blog/gsc-sitemap-first-indexing/) 49개입니다. 요청한 주소와 응답 헤더·메타 태그 값을 하나하나 코드 모양으로 적는 글이 앞에 섭니다.

## 공백만 든 채 걸린 11개

백틱 글자 자체를 보여 줄 때는 백틱을 여러 개 써서 감쌉니다. [AI 초안 43편의 코드 블록 감사](/blog/ai-draft-code-block-audit/)는 코드 블록을 여는 백틱 세 개를 그대로 보여 주려고 백틱 네 개, 공백, 백틱 세 개, 공백, 백틱 네 개를 이어 붙인 표기를 3군데에 썼습니다. [AI 초안 18편을 숫자로 세어 봤다](/blog/ai-draft-18-posts-structure-stats/)와 [소제목 이름 감사](/blog/ai-draft-heading-names-audit/)에는 이 표기가 1군데씩, [AI 초안 33편 문단 499개의 첫 두 단어](/blog/ai-draft-paragraph-openers/)에는 백틱 한 개를 백틱 세 개로 감싼 표기가 1군데 있습니다. 모두 4편, 6군데입니다.

백틱 한 겹만 찾는 정규식은 이 표기의 안쪽을 인라인 코드로 읽습니다. 백틱 네 개로 감싼 표기에서는 공백 한 칸이 두 번씩 걸려 10번, 백틱 세 개로 감싼 표기에서는 1번, 모두 11번 걸렸습니다. 글자가 공백뿐인 것은 인라인 코드로 보지 않고 따로 뺐습니다. 빼지 않았다면 1,030개로 세어졌을 것입니다. 같은 글자라도 몇 개로 감쌌는지에 따라 세어지는 값이 달라집니다.

## 이 숫자로 말할 수 없는 것

- 인라인 코드의 개수와 글자만 셉니다. 그 값이 맞는지, 코드 모양으로 쓰는 것이 읽기 좋은지는 재지 않았습니다.
- 백틱으로 감싼 표기만 셉니다. 굵게나 링크로 강조한 파일 이름은 빠집니다.
- 코드 블록 안의 글자는 세지 않습니다. 다만 코드 블록은 백틱 세 개로 시작하는 줄로만 판단하므로, 백틱을 여러 개 쓴 표기는 코드 블록으로 보지 않고 그대로 셉니다.
- 53편 기준이며 오늘 5편은 빠졌습니다.
- 공백뿐인 글자를 뺀 판단은 정규식의 모양에 따른 것입니다. 백틱을 여러 개 쓴 표기 가운데 다른 모양이 나오면 이 셈은 다시 틀어집니다.

## 다음에 할 것

1. 오늘 5편을 배포한 뒤 58편으로 다시 돌려 1,019개와 비교합니다.
2. 백틱을 여러 개 쓴 표기까지 제대로 읽으려면 정규식을 백틱 개수에 맞춰 여닫는 방식으로 바꿔야 합니다. 지금은 공백만 든 것을 빼는 쪽으로 막았습니다.
3. [발행 전 점검 스크립트](/blog/python-publish-checklist-script/)는 인라인 코드를 걷어내고 검사합니다. 이 글의 셈과 코드 블록을 가려내는 규칙이 서로 같은지 한 번 나란히 봐야 합니다.

**이어서 해보기**  
[AI 초안 43편의 코드 블록 100개 중 40개에 언어 표시가 없다](/blog/ai-draft-code-block-audit/)
