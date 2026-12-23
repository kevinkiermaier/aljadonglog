---
title: "발행 전 마크다운 점검 스크립트: 끊긴 내부 링크·태그·금지 표현을 파이썬 한 번에"
description: "글 13편이 되면서 손으로 하던 발행 전 점검을 파이썬 스크립트로 옮겼습니다. 프론트매터·설명 길이·내부 링크·이미지 대체텍스트·금지 표현·글자 수를 한 번에 검사하는 코드와, 12편에 돌려 나온 실제 결과를 정리했습니다."
pubDate: 2026-12-17
category: "자동화 스크립트"
tags: ["파이썬", "마크다운", "발행 점검", "내부 링크", "블로그 자동화"]
draft: false
order: 12
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>발행 체크리스트의 최소 테스트</strong><p>제목이 있는 파일과 제목만 비운 파일을 별도 폴더에 두고 검사합니다.</p><p class="check">두 번째 파일에서만 누락 경고가 나오고 파일 이름까지 표시돼야 수정할 위치를 찾을 수 있습니다.</p></aside>

글 8편까지는 발행 전 점검을 눈으로 했습니다. 13편이 되자 그게 안 됩니다. 새 글을 쓰면서 예전 글의 링크가 바뀌었는지, 설명이 너무 길어 잘리지 않는지, 카테고리 이름이 규칙과 맞는지 하나씩 열어 보는 데 시간이 더 걸립니다.

그래서 [AI 초안 편집 순서](/blog/ai-draft-tells-six-patterns/)에서 사람이 하던 5단계 중 **기계로 판정할 수 있는 것만** 파이썬 스크립트로 옮겼습니다. 이 글은 그 스크립트와, 12편에 돌려서 실제로 나온 결과입니다.

## 무엇을 검사하나

| 검사 | 경고 기준 | 왜 |
| --- | --- | --- |
| 필수 프론트매터 | `title`·`description`·`pubDate`·`category` 없음 | 빌드는 되지만 목록에서 빈칸이 나온다 |
| `draft` 값 | `false`가 아님 | 초안인 줄 모르고 배포하면 404가 된다 |
| 카테고리 이름 | 정해 둔 4개 밖 | 목록 페이지와 어긋난다 |
| 제목 길이 | 60자 초과 | 검색 결과에서 잘린다 |
| 설명 길이 | 80자 미만, 160자 초과 | 스니펫이 비거나 잘린다 |
| 제목·설명 중복 | 같은 값이 두 번 | 복사한 글을 그대로 올린 흔적 |
| 내부 링크 | `/blog/{슬러그}/`가 없는 글을 가리킴 | 404. 가장 자주 나는 사고 |
| 이미지 대체텍스트 | `![](경로)` | 접근성, 그리고 렌더링 확인 |
| 금지 표현 | 6개 목록 | AI 초안의 습관 |
| 글자 수 | 1,200자 미만 | 목록에 "1분 읽기"로 뜬다 |
| 소제목 | H2가 2개 미만 | 구조 없는 글이 된다 |

숫자는 모두 이 사이트 기준으로 제가 정한 값입니다. 정답이 아니라 **판단을 매번 반복하지 않기 위한 고정값**입니다.

## 코드

표준 라이브러리만 씁니다. `yaml`을 설치하지 않아도 되도록 프론트매터는 정규식과 `json`으로 읽습니다. 이 사이트의 프론트매터가 YAML 중에서도 단순한 형태라 가능한 방법입니다.

```python
#!/usr/bin/env python3
"""발행 전 마크다운 점검. python3 preflight.py src/content/blog"""
import json, re, sys
from pathlib import Path

CATEGORIES = {"블로그 자동화", "AI 도구 실험", "실패·보류 기록", "자동화 스크립트"}
STATIC_PATHS = {"/", "/about/", "/blog/", "/category/", "/contact/", "/privacy/"}
BANNED = ["결론적으로", "이를 통해", "뿐만 아니라",
          "다시 말해", "시사하는 바가 크다", "귀추가 주목된다"]

def parse_frontmatter(text):
    end = text.find("\n---", 3)
    raw, body = text[3:end].strip("\n"), text[end + 4:]
    data = {}
    for line in raw.splitlines():
        key, _, value = line.partition(":")
        value = value.strip()
        if not value:
            continue
        if value.startswith(("[", '"')):
            data[key.strip()] = json.loads(value)
        elif value in {"true", "false"}:
            data[key.strip()] = value == "true"
        else:
            data[key.strip()] = value
    return data, body

def plain_text(md):
    t = re.sub(r"```[\s\S]*?```", " ", md)
    t = re.sub(r"<[^>]+>", " ", t)
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t)
    t = re.sub(r"[#>*_`|\-]", " ", t)
    return re.sub(r"\s+", "", t)

def strip_code(md):
    """코드 블록과 인라인 코드를 걷어낸다."""
    without_fence = re.sub(r"```[\s\S]*?```", " ", md)
    return re.sub(r"`[^`\n]*`", " ", without_fence)

def check(paths):
    rows, errors = [], 0
    slugs = {p.stem for p in paths}
    titles, descs = {}, {}

    for path in sorted(paths):
        text = path.read_text(encoding="utf-8")
        fm, body = parse_frontmatter(text)
        issues = []

        for field in ("title", "description", "pubDate", "category"):
            if not fm.get(field):
                issues.append(f"{field} 없음")
        if fm.get("draft") is not False:
            issues.append("draft가 false가 아님")
        if fm.get("category") not in CATEGORIES:
            issues.append(f"카테고리 불일치: {fm.get('category')}")

        title, desc = str(fm.get("title", "")), str(fm.get("description", ""))
        if len(title) > 60:
            issues.append(f"제목 {len(title)}자 (60자 초과)")
        if not 80 <= len(desc) <= 160:
            issues.append(f"설명 {len(desc)}자 (권장 80~160자)")
        if title in titles:
            issues.append(f"제목 중복: {titles[title]}")
        titles[title] = path.stem
        if desc in descs:
            issues.append(f"설명 중복: {descs[desc]}")
        descs[desc] = path.stem

        for target in re.findall(r"\]\((/[^)\s]*)\)", body):
            if target.startswith("/blog/"):
                slug = target.rstrip("/").split("/")[-1]
                if slug not in slugs:
                    issues.append(f"끊긴 링크: {target}")
            elif target.startswith("/category/"):
                pass
            elif target not in STATIC_PATHS:
                issues.append(f"확인 필요 링크: {target}")

        no_code = strip_code(body)
        for alt, _ in re.findall(r"!\[([^\]]*)\]\(([^)]*)\)", no_code):
            if not alt.strip():
                issues.append("이미지 alt 비어 있음")

        if "preflight: skip banned" not in body:
            hits = [w for w in BANNED if w in no_code]
            if hits:
                issues.append("금지 표현: " + ", ".join(hits))

        chars = len(plain_text(body))
        if chars < 1200:
            issues.append(f"본문 {chars}자 (1,200자 미만)")
        if body.count("\n## ") < 2:
            issues.append("H2 소제목 2개 미만")

        rows.append({"slug": path.stem, "chars": chars,
                     "minutes": max(1, round(chars / 500)), "issues": issues})
        errors += len(issues)
    return rows, errors

def main():
    paths = sorted(Path(sys.argv[1]).glob("*.md"))
    rows, errors = check(paths)
    for r in rows:
        mark = "OK" if not r["issues"] else f"{len(r['issues'])}건"
        print(f"{r['slug']:52} {r['chars']:>6} {r['minutes']:>3}  {mark}")
        for i in r["issues"]:
            print(f"    - {i}")
    print(f"글 {len(rows)}편 · 문제 없음 {sum(1 for r in rows if not r['issues'])}편 · 지적 {errors}건")
    return 0 if errors == 0 else 1

if __name__ == "__main__":
    raise SystemExit(main())
```

읽기 시간은 이 사이트가 쓰는 기준(한국어 분당 약 500자)과 같게 맞췄습니다. 스크립트가 계산한 값과 페이지에 표시되는 값이 다르면 둘 중 하나가 틀린 것이므로, 두 곳의 기준을 일치시키는 게 먼저입니다.

## 12편에 돌린 실제 결과

글 12편 상태(이 글을 쓰기 전)로 돌린 출력입니다.

```
adsense-before-ad-code                                 3066   6  OK
adsense-low-value-content-checklist                    3135   6  OK
adsense-revenue-reverse-calculator                     4557   9  OK
ai-draft-tells-six-patterns                            2234   4  1건
    - 끊긴 링크: /blog/python-publish-checklist-script/
astro-cloudflare-deploy-3-blocks                       2125   4  1건
    - 설명 75자 (권장 80~160자)
claude-vs-codex-blog-workflow                          3991   8  OK
cloudflare-workers-github-auto-deploy                  3213   6  1건
    - 설명 170자 (권장 80~160자)
gsc-sitemap-first-indexing                             4109   8  OK
make-vs-n8n-vs-python-automation                       3055   6  OK
naver-adpost-hold-5-blogs                              1424   3  1건
    - 설명 67자 (권장 80~160자)
naver-upload-kit-python                                1554   3  OK
no-node-build-portable-node                            2380   5  OK
글 12편 · 문제 없음 8편 · 지적 4건
```

종료 코드는 지적이 있으면 1입니다. 그래서 커밋 전에 그냥 실행해 두면 실패로 표시되고, 배포 스크립트에 넣으면 점검을 건너뛴 발행이 막힙니다.

결과에서 세 가지가 나왔습니다.

### 1. 기존 글 3편의 설명 길이가 기준을 벗어났다

75자, 170자, 67자. 이 사이트의 목록 카드와 검색 스니펫은 설명을 그대로 씁니다. 67자는 짧아서 무슨 글인지 알기 어렵고, 170자는 잘릴 가능성이 있습니다.

이 3편은 이미 발행된 글입니다. 스크립트가 잡았다고 바로 고치는 게 아니라, **검색에서 어떤 문구로 보이는지 확인하고** 고칠지 정합니다. 이미 색인이 생성된 글의 설명을 바꾸면 스니펫이 달라지므로, 손볼 가치가 있을 때만 손대는 쪽이 맞습니다.

### 2. 코드 안의 예시를 진짜로 센다

12편 중 1편(이 사이트의 AI 문장 패턴 글)이 금지 표현으로 걸렸는데, 그 글은 금지 표현을 **예시로 인용**한 글입니다. 같은 이유로 이 글도 처음 돌렸을 때 "이미지 alt 비어 있음"이 떴습니다. 본문 표에 `![](경로)`를 예시로 적어 두었기 때문입니다.

두 경우 다 원인은 같습니다. **검사 대상이 마크다운 원문이라는 점**입니다. 그래서 코드 블록과 인라인 코드를 걷어낸 문자열로 검사하도록 고쳤습니다(위 코드의 `strip_code`).

그래서 두 가지를 더했습니다.

- 코드 블록과 인라인 코드를 제외하고 검사한다 (위 코드의 `strip_code`)
- 본문에 `<!-- preflight: skip banned -->`가 있으면 그 파일만 이 검사를 건너뛴다

예외를 파일 단위로 두는 방식은 위험합니다. 마커를 붙인 뒤로는 그 글에 진짜 습관이 들어와도 안 잡힙니다. 그래서 마커는 **이유를 함께 적는 주석**으로만 쓰고 있습니다.

### 3. 내부 링크 검사가 실제로 끊긴 링크를 잡았다

이 글을 가리키는 링크가 두 글에 먼저 들어가 있었습니다. 아직 쓰지 않은 글을 먼저 링크한 상태라 12편 기준으로는 404입니다. 스크립트가 없었으면 배포한 뒤에야 알았을 겁니다.

이건 순서 문제입니다. **링크를 먼저 걸고 글을 나중에 쓰면, 그 사이에 배포하면 404가 나갑니다.** 지금은 새 글 발행 전에 스크립트를 돌려 끊긴 링크 0건을 확인한 뒤 배포합니다.

## 스크립트가 하지 않는 것

기계가 판정할 수 없는 항목은 일부러 넣지 않았습니다.

- **사실 확인** — 문서에 그렇게 적혀 있는지, 숫자가 맞는지는 사람이 봐야 합니다.
- **경험 여부** — "해 보니"가 사실인지 아닌지는 문장만으로 알 수 없습니다.
- **주제 중복 판단** — 제목이 달라도 내용이 겹치는 글은 사람이 읽어야 압니다.
- **렌더링 확인** — 마크다운이 HTML로 제대로 나오는지, 링크가 실제로 200인지는 빌드·배포 뒤에 확인합니다. 이 확인은 [색인 상태를 확인하는 순서](/blog/gsc-sitemap-first-indexing/)에 정리해 두었습니다.

이 네 가지가 남아 있으므로 스크립트를 통과했다고 발행할 수 있는 건 아닙니다. **통과는 최소 조건**입니다.

## 정리

글 수가 열 편을 넘으면 발행 전 점검은 기억력으로 하기 어려워집니다. 스크립트로 옮길 만한 것은 다섯 가지입니다.

1. 프론트매터 필수 값과 카테고리 이름
2. 설명·제목 길이
3. 내부 링크가 실제 글을 가리키는지
4. 금지 표현
5. 글자 수와 소제목 개수

여기에 **종료 코드**를 붙여 두면 배포 전에 자동으로 걸립니다. 판단이 필요한 항목은 사람이 남기고, 반복되는 확인만 기계에 넘기는 것이 요점입니다.

**이어서 해보기**  
[발행 전 검사가 막아야 할 실수](/blog/daily-five-posts-preflight-checks/)
