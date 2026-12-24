---
title: "AI 초안 43편의 코드 블록 100개 중 40개에 언어 표시가 없다"
description: "12월 24일 43편의 코드 펜스 100개를 세어 봤습니다. 코드가 있는 글은 34편, 언어 표시가 있는 블록은 60개, 없는 블록은 40개였습니다. 언어별 분포와 표시 없는 블록이 빌드 HTML에서 어떻게 그려지는지, 세는 스크립트와 한계를 정리했습니다."
pubDate: 2026-12-24
category: "AI 도구 실험"
tags: ["AI 글쓰기", "코드 블록", "통계", "마크다운", "AI 도구 실험"]
draft: false
order: 45
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>펜스 여는 줄에 언어 이름 붙여 보기</strong><p>같은 코드를 펜스 여는 줄 끝에 아무것도 쓰지 않은 블록과 <code>bash</code>를 붙인 블록으로 각각 넣어 보고, 화면에서 색이 어떻게 다른지 비교해 보세요.</p><pre>echo hello</pre><p class="check">글에 적은 코드가 셸 명령이면 <code>bash</code>, 파이썬이면 <code>python</code>처럼 실제로 돌릴 수 있는 이름을 고르세요.</p></aside>

12월 23일 [AI가 쓴 제목 38개 중 35개가 비슷했다](/blog/ai-draft-title-colon-pattern/)와 [AI 초안에서 긴 문장 찾기, 파이썬으로 1,267문장 분석하기](/blog/ai-draft-sentence-length-stats/)에서는 글의 겉모양을 숫자로 봤습니다. 오늘은 같은 AI 초안 안에서 코드 블록을 셌습니다. [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/)는 끊긴 링크와 태그, 금지 표현을 보지만 코드 펜스에 언어 이름이 붙었는지는 보지 않습니다.

근거는 네 가지입니다.

- 2026년 12월 24일 오늘 5편을 쓰기 전 `src/content/blog/`의 마크다운 43편을 대상으로 했습니다.
- 본문에서 줄이 ```` ``` ````로 시작하는 펜스를 여는 줄과 닫는 줄로 짝지었습니다. 여는 줄에서 세 개의 백틱 뒤에 붙은 문자열을 언어 표시로 셌습니다.
- 빌드 결과 `dist/blog/no-node-build-portable-node/index.html`과 `dist/blog/daily-five-posts-preflight-checks/index.html`에서 `<pre>` 태그의 `data-language` 값과 색을 입히는 `<span style=…>` 개수를 읽었습니다.
- 아래 코드와 출력은 Python 3.12에서 직접 돌린 결과 그대로입니다. 이 스크립트도 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 셌나

1. 글마다 프론트매터를 뺀 본문을 줄 단위로 읽어 ```` ``` ````로 시작하는 줄이 나오면 펜스를 하나 엽니다. 다음 ```` ``` ```` 줄에서 닫습니다.
2. 펜스를 열 때 뒤에 붙은 이름(`bash`, `python` 등)이 있으면 언어 표시로 세고, 없으면 "없음"으로 셉니다.
3. 코드 펜스를 뺀 나머지 본문에서 인라인 코드(백틱 한 개로 감싼 코드) 개수도 셉니다.
4. 글별로 실제로 쓰인 언어 목록과 개수를 출력합니다.

## 세는 코드

```python
#!/usr/bin/env python3
"""글 본문의 코드 펜스와 언어 표시를 센다.
python3 code_block_audit.py src/content/blog
"""
import collections
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
posts = sorted(root.glob("*.md"))
langs = collections.Counter()
blocks = posts_with_code = nolang = inline = 0
for p in posts:
    body = p.read_text(encoding="utf-8").split("\n---", 1)[1]
    inside = False
    has = False
    for line in body.split("\n"):
        if line.startswith("```"):
            if not inside:
                inside = True
                has = True
                blocks += 1
                tag = line[3:].strip()
                if tag:
                    langs[tag] += 1
                else:
                    nolang += 1
            else:
                inside = False
    if has:
        posts_with_code += 1
    inline += len(re.findall(r"`[^`\n]+`", re.sub(r"```[\s\S]*?```", " ", body)))

print(f"글 {len(posts)}편 · 코드 펜스 {blocks}개 (있는 글 {posts_with_code}편, 없는 글 {len(posts) - posts_with_code}편)")
print(f"언어 표시 있음 {blocks - nolang}개 · 없음 {nolang}개")
for tag, n in langs.most_common():
    print(f"  {tag}: {n}")
print(f"인라인 코드 {inline}개")
```

## 실행 결과: 43편 기준

```
글 43편 · 코드 펜스 100개 (있는 글 34편, 없는 글 9편)
언어 표시 있음 60개 · 없음 40개
  bash: 21
  python: 18
  plaintext: 6
  json: 5
  ts: 4
  html: 1
  text: 1
  jsonc: 1
  yaml: 1
  js: 1
  javascript: 1
인라인 코드 759개
```

## 읽어 본 숫자

43편 가운데 34편(79.1%)에 코드 펜스가 있었고 9편에는 없었습니다. 펜스는 모두 100개이고, 그중 60개에 언어 이름이 붙었습니다. 없는 블록은 40개로 40%입니다.

언어 이름이 붙은 60개는 bash 21개와 python 18개가 대부분입니다. 둘을 합치면 39개로 60개의 65%입니다. 다음으로 plaintext 6개, json 5개, ts 4개 순이고 html, text, jsonc, yaml, js, javascript가 각 1개씩 있습니다. `js`와 `javascript`가 한 개씩 따로 쓰인 점이 눈에 띕니다. 둘 다 같은 언어를 가리키는 이름이라 하나로 맞출 수 있습니다.

펜스가 많은 글은 [node가 없는 환경에서 Astro 사이트에 글 5편 올리기](/blog/no-node-build-portable-node/)와 [매일 5편 발행 루틴에 넣은 사전 점검 6가지](/blog/daily-five-posts-preflight-checks/)로 둘 다 8개입니다. 그다음이 [Astro 블로그를 Cloudflare에 올리다 막힌 3곳](/blog/astro-cloudflare-deploy-3-blocks/)의 6개입니다.

## 언어 표시가 없으면 화면에서 어떻게 보이나

Astro는 Shiki로 코드 블록에 색을 입히고, 빌드 HTML의 `<pre>` 태그에 `data-language` 값을 붙입니다. 언어 표시 없이 쓴 블록은 `data-language="plaintext"`로 나오고, 코드 안에 색을 입히는 `<span style=…>`이 하나도 없었습니다.

- `no-node-build-portable-node` 글의 첫 번째 블록(언어 표시 없음, 74자): `<span style=…>` 0개
- 같은 글의 두 번째 블록(`bash`, 77자): 3개
- 같은 글의 다섯 번째 블록(`python`, 83자): 4개

언어 표시가 있는 블록은 색으로 키워드와 문자열이 구분되고, 없는 블록은 한 가지 색 글자로만 보입니다. [새 글 파일 만들기: 제목 한 줄로 슬러그·설명·order를 채우는 파이썬](/blog/new-post-frontmatter-generator/)의 템플릿에도 코드 펜스 안내는 없습니다. 그래서 새 글을 쓸 때도 언어 이름을 빠뜨리기 쉽습니다.

한편 12월 24일에 더해진 실습 예시 상자의 코드는 마크다운 펜스가 아니라 HTML `<pre>` 태그로 넣었습니다. 이런 `<pre>`는 43편에 5개가 있고 위 100개에는 들어가지 않았습니다.

## 이 숫자로 말할 수 없는 것

- 펜스의 개수만 셉니다. `bash` 블록 안에 실제로는 파이썬 코드가 들어 있는지처럼 언어 이름과 내용이 맞는지는 확인하지 않았습니다.
- `plaintext`와 `text`는 색을 일부러 뺄 때 쓰는 이름일 수도 있습니다. 이 7개를 모두 "빠뜨린 것"으로 보지는 않았습니다.
- 화면에서 독자가 코드를 이해하는 데 색이 얼마나 도움이 되는지는 측정하지 않았습니다.
- 오늘 5편은 빠진 43편 기준입니다. 오늘 쓴 글에도 코드 블록이 들어가니 다음에 다시 세면 100개보다 늘어납니다.

## 다음에 할 것

1. `js`와 `javascript`처럼 같은 언어를 가리키는 이름은 다음에 손볼 때 하나로 맞춥니다.
2. 새 글을 쓸 때 펜스 여는 줄에 언어 이름을 적는 규칙을 메모에 넣어 둡니다.
3. 일주일 뒤 다시 세어 언어 표시가 없는 블록의 비율이 40%보다 줄었는지 봅니다.

**이어서 해보기**  
[발행 전 마크다운 점검 스크립트: 끊긴 내부 링크·태그·금지 표현을 파이썬 한 번에](/blog/python-publish-checklist-script/)
