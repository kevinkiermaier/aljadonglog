---
title: "발행 전 마크다운 점검 스크립트: 끊긴 링크·슬러그·이미지·고아 글을 파이썬 한 번에"
description: "정적 블로그의 마크다운 글을 발행하기 전에 프론트매터, 슬러그 규칙, 끊긴 내부 링크, 대체 텍스트, 언어 표시 없는 코드 블록, 들어오는 링크가 없는 글, 한 번만 쓴 태그를 한 번에 검사하는 파이썬 스크립트입니다. 가상 글 3편으로 고치기 전후 결과를 보여 줍니다."
pubDate: 2026-12-17
updated: 2027-01-01
category: "자동화 스크립트"
tags: ["파이썬", "마크다운", "발행 전 점검", "내부 링크", "Astro"]
draft: false
order: 12
---

마크다운으로 블로그를 운영하면 글이 열 편을 넘어가는 시점부터 눈으로 하는 점검이 버거워집니다. 새 글의 링크가 맞는지, 예전 글 주소를 한 글자 틀리게 적지 않았는지, 이미지에 대체 텍스트를 넣었는지, 코드 블록에 언어를 적었는지를 매번 열어 보게 됩니다.

이 글은 그 점검 가운데 **기계가 판정할 수 있는 것만** 모은 파이썬 스크립트 하나와, 가상 글 3편에 돌린 결과입니다. 예전에는 슬러그 점검, 읽기 시간 대조, 코드 블록 언어 표시, 인라인 코드·표 세기, 이미지 0장 점검, 들어오는 링크 세기, 태그 겹침, 새 글 파일 만들기를 각각 다른 글로 썼습니다. 독자 입장에서는 한 번에 돌릴 수 있는 도구가 더 쓸모 있어서 이 글로 합쳤습니다.

스크립트는 표준 라이브러리만 씁니다. 출력은 2027년 1월 1일 macOS의 Python 3.15.3에서 실행한 결과 그대로입니다.

## 무엇을 검사하나

| 검사 | 경고 기준 | 왜 필요한가 |
| --- | --- | --- |
| 필수 프론트매터 | title·description·pubDate·category 없음 | 빌드는 되지만 목록에 빈칸이 생긴다 |
| draft 값 | false가 아님 | 초안을 공개했다고 착각하면 링크가 404가 된다 |
| 카테고리 | 정해 둔 목록 밖 | 한 글자 오타는 조용히 새 카테고리가 된다 |
| 슬러그 | 소문자·숫자·하이픈 60자 이내가 아님 | 파일 이름이 곧 주소다. 대문자는 서버에 따라 404가 난다 |
| 설명 길이 | 80자 미만 또는 160자 초과 | 검색 결과 요약이 비거나 잘린다 |
| 끊긴 내부 링크 | /blog/슬러그/가 없는 글을 가리킴 | 가장 흔한 사고다 |
| 이미지 | 0장이거나 대체 텍스트가 빔 | 결과를 보여 줄 그림이 없거나 화면 낭독기에서 읽히지 않는다 |
| 코드 블록 | 여는 줄에 언어 표시 없음 | 구문 강조가 빠지고 복사할 때 헷갈린다 |
| 금지 표현 | 정해 둔 목록 | AI 초안의 습관이 남는다 |
| 분량·소제목 | 본문 2,000자 미만, 소제목 2개 미만 | 독자 문제를 풀기에는 짧은 글일 가능성이 크다 |
| 들어오는 링크 | 다른 글에서 0개 | 목록에서 밀리면 찾아갈 길이 없는 고아 글이 된다 |
| 태그 | 한 번만 쓰인 태그 | 묶는 역할을 못 하는 태그다 |

기준 숫자는 정답이 아니라 **판단을 매번 반복하지 않으려고 고정한 값**입니다. 본인 블로그에 맞게 바꿔 쓰면 됩니다. 분량 기준 2,000자는 코드 블록과 링크 주소를 뺀 글자 수입니다.

## 스크립트

프론트매터는 `title: "…"`, `tags: ["…"]`처럼 한 줄짜리 단순한 형식이라고 가정하고, YAML 라이브러리 없이 `json.loads`로 읽습니다. 여러 줄 YAML을 쓰는 블로그라면 이 부분만 바꿔야 합니다.

```python
#!/usr/bin/env python3
"""발행 전 마크다운 점검. 사용법: python3 preflight.py src/content/blog"""
import collections
import json
import re
import sys
from pathlib import Path

CATEGORIES = {"블로그 자동화", "AI 도구 실험", "실패·보류 기록", "자동화 스크립트"}
BANNED = ["결론적으로", "이를 통해", "뿐만 아니라", "다시 말해"]
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def parse(text):
    end = text.find("\n---", 3)
    data = {}
    for line in text[3:end].strip("\n").splitlines():
        key, _, value = line.partition(":")
        value = value.strip()
        if value.startswith(("[", '"')):
            data[key.strip()] = json.loads(value)
        elif value in {"true", "false"}:
            data[key.strip()] = value == "true"
        elif value:
            data[key.strip()] = value
    return data, text[end + 4:]


def plain_len(md):
    t = re.sub(r"```[\s\S]*?```", " ", md)
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t)
    return len(re.sub(r"[\s#>*_`|\-]", "", t))


def main(folder):
    paths = sorted(Path(folder).glob("*.md"))
    if not paths:
        raise SystemExit(f"중단: {folder}에 .md 파일이 없습니다")
    slugs = {p.stem for p in paths}
    inbound, tags, report = collections.Counter(), collections.Counter(), {}
    for p in paths:
        fm, body = parse(p.read_text(encoding="utf-8"))
        issues = report.setdefault(p.stem, [])
        for field in ("title", "description", "pubDate", "category"):
            if not fm.get(field):
                issues.append(f"{field} 없음")
        if fm.get("draft") is not False:
            issues.append("draft가 false가 아님")
        if fm.get("category") not in CATEGORIES:
            issues.append(f"카테고리 불일치: {fm.get('category')}")
        if not SLUG.fullmatch(p.stem) or len(p.stem) > 60:
            issues.append("슬러그는 소문자·숫자·하이픈 60자 이내")
        if not 80 <= len(fm.get("description", "")) <= 160:
            issues.append(f"설명 {len(fm.get('description', ''))}자 (권장 80~160자)")
        tags.update(fm.get("tags", []))
        code_free = re.sub(r"```[\s\S]*?```", " ", body)
        for target in re.findall(r"\]\(/blog/([^/)]+)/?\)", code_free):
            if target in slugs:
                inbound[target] += 1
            else:
                issues.append(f"끊긴 내부 링크: /blog/{target}/")
        images = re.findall(r"!\[([^\]]*)\]\(", code_free)
        if not images:
            issues.append("본문 이미지 0장")
        if any(not alt.strip() for alt in images):
            issues.append("대체 텍스트 빈 이미지")
        fences = re.findall(r"^```(\S*)", body, re.M)[0::2]  # 여는 줄만
        if "" in fences:
            issues.append(f"언어 표시 없는 코드 블록 {fences.count('')}개")
        hits = [w for w in BANNED if w in code_free]
        if hits:
            issues.append("금지 표현: " + ", ".join(hits))
        chars = plain_len(body)
        if chars < 2000:
            issues.append(f"본문 {chars}자 (2,000자 미만)")
        if body.count("\n## ") < 2:
            issues.append("소제목 2개 미만")
    for slug in slugs:
        if not inbound[slug]:
            report[slug].append("다른 글에서 들어오는 링크 0개")
    total = 0
    for slug, issues in sorted(report.items()):
        print(f"{slug}: {'OK' if not issues else str(len(issues)) + '건'}")
        for item in issues:
            print(f"  - {item}")
        total += len(issues)
    once = sorted(t for t, n in tags.items() if n == 1)
    print(f"한 번만 쓴 태그 {len(once)}개: {', '.join(once)}")
    print(f"글 {len(paths)}편 · 지적 {total}건")
    return 1 if total else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog"))
```

몇 가지 설계 이유를 적어 둡니다.

- **코드 블록 안은 검사하지 않습니다.** 코드 예시 속의 `[링크](/blog/예시/)`나 금지 표현까지 세면 가짜 경고가 쌓입니다. 코드 블록을 먼저 걷어 낸 `code_free`로 링크·이미지·금지 표현을 봅니다.
- **코드 블록 언어는 여는 줄만 봅니다.** 펜스는 여는 줄과 닫는 줄이 짝을 이루므로 `findall` 결과의 짝수 번째만 고릅니다.
- **들어오는 링크는 모든 글을 다 읽은 뒤에 셉니다.** 한 글의 링크가 다른 글의 고아 여부를 바꾸기 때문입니다.
- **문제가 하나라도 있으면 종료 코드 1**을 돌려줍니다. 배포 스크립트 앞에 `python3 preflight.py src/content/blog && npm run build`처럼 붙이면 문제가 있을 때 빌드로 넘어가지 않습니다.

정규식 문법은 [Python 공식 re 문서](https://docs.python.org/3/library/re.html), 개수 세기는 [collections.Counter 문서](https://docs.python.org/3/library/collections.html#collections.Counter)를 기준으로 했습니다(2027년 1월 1일 확인).

## 가상 글 3편에 돌린 결과

일부러 문제를 심은 가상 글 3편을 `blog/` 폴더에 두고 실행했습니다. `file-rename-by-date.md`에는 다른 글 주소를 한 글자 틀리게 적었고, `Inquiry_Tags.md`는 대문자와 밑줄이 든 파일 이름에 목록에 없는 카테고리를 넣었습니다.

```text
$ python3 preflight.py blog
Inquiry_Tags: 5건
  - 카테고리 불일치: 업무 실습
  - 슬러그는 소문자·숫자·하이픈 60자 이내
  - 본문 이미지 0장
  - 본문 763자 (2,000자 미만)
  - 다른 글에서 들어오는 링크 0개
file-rename-by-date: 7건
  - 설명 18자 (권장 80~160자)
  - 끊긴 내부 링크: /blog/order-csv-duplicate/
  - 대체 텍스트 빈 이미지
  - 언어 표시 없는 코드 블록 1개
  - 금지 표현: 이를 통해
  - 본문 771자 (2,000자 미만)
  - 소제목 2개 미만
order-csv-duplicates: 2건
  - 본문 1733자 (2,000자 미만)
  - 다른 글에서 들어오는 링크 0개
한 번만 쓴 태그 5개: CSV, 문의, 분류, 주문, 파일명
글 3편 · 지적 14건
```

가장 먼저 볼 줄은 `끊긴 내부 링크: /blog/order-csv-duplicate/`입니다. 실제 주소는 `order-csv-duplicates`인데 끝의 s가 빠졌습니다. 빌드는 아무 경고 없이 성공하고, 독자가 누르는 순간 404가 됩니다.

같은 오타 때문에 `order-csv-duplicates`에 `다른 글에서 들어오는 링크 0개`가 붙었습니다. 링크를 걸었다고 생각했던 글이 실제로는 고아 글이었던 셈입니다. 두 경고가 한 원인에서 나왔다는 것은 결과를 나란히 놓아야 보입니다.

`Inquiry_Tags`의 `카테고리 불일치: 업무 실습`은 빌드에서 걸리지 않는 종류의 실수입니다. 카테고리 목록 페이지는 정해 둔 이름만 보여 주므로, 이 글은 어느 카테고리 목록에도 나오지 않게 됩니다.

## 고친 뒤 다시 돌리기

`file-rename-by-date.md`만 고쳤습니다. 링크 오타를 바로잡고, 금지 표현이 든 문장을 바꾸고, 빈 대체 텍스트에 "바꾸기 전 파일 목록"을 넣고, 코드 블록 여는 줄에 `bash`를 붙였습니다.

```text
$ python3 preflight.py blog
…
file-rename-by-date: 3건
  - 설명 18자 (권장 80~160자)
  - 본문 784자 (2,000자 미만)
  - 소제목 2개 미만
order-csv-duplicates: 1건
  - 본문 1733자 (2,000자 미만)
한 번만 쓴 태그 5개: CSV, 문의, 분류, 주문, 파일명
글 3편 · 지적 9건
```

![가상 글 3편 점검 결과: 고치기 전 지적 14건, 슬러그 오타 하나를 고치자 끊긴 링크와 고아 글 경고가 함께 사라지고 9건이 남음](/examples/guides/preflight.svg)

링크 오타 하나를 고치자 `order-csv-duplicates`의 고아 경고도 함께 사라졌습니다. 남은 9건은 분량·설명·소제목처럼 사람이 글을 더 써야 풀리는 문제입니다. 스크립트가 할 수 있는 일은 여기까지입니다.

## 새 글 파일을 만들 때 덮어쓰기 막기

점검보다 먼저 막을 수 있는 사고도 있습니다. 파일 이름이 곧 주소인 정적 블로그에서 같은 슬러그로 새 파일을 만들면, 오류 없이 **예전 글을 덮어씁니다**. 새 글 파일을 만드는 스크립트라면 파일을 `open(path, "x")`로 여는 것만으로 막을 수 있습니다. `"x"` 모드는 파일이 이미 있으면 `FileExistsError`를 내고 멈춥니다([open() 공식 문서](https://docs.python.org/3/library/functions.html#open)).

같은 날 여러 편을 올리는 블로그라면 목록 순서를 정하는 값(`order` 같은 프론트매터)을 기존 최댓값보다 1 크게 자동으로 매기는 것도 좋습니다. 손으로 적으면 같은 값이 두 번 나오기 쉽습니다.

## 이 스크립트가 하지 않는 것

- **사실 확인.** 요금·버전·정책 숫자가 맞는지는 원문을 열어 봐야 합니다.
- **글 사이의 중복 주제.** 제목이 달라도 같은 검색 의도를 다루는 글은 사람이 목록을 읽고 판단합니다. 비슷한 글이 쌓이면 하나로 합치고 예전 주소를 합친 글로 연결하는 편이 독자에게 낫습니다.
- **외부 링크 상태.** 다른 사이트의 주소가 살아 있는지는 배포 후 점검에서 봅니다. 방법은 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)에 정리했습니다.
- **화면에 실제로 어떻게 보이는지.** 표가 휴대폰에서 잘리는지, 이미지가 읽히는지는 브라우저로 확인합니다.

같은 상황이라면 지금 블로그 폴더에 위 스크립트를 한 번 돌려 `끊긴 내부 링크`와 `들어오는 링크 0개` 두 줄부터 확인해 보세요. 가장 적은 수고로 독자가 겪는 404와 고아 글을 줄일 수 있는 항목입니다. 초안 문장 자체의 반복 패턴은 [AI가 쓴 블로그 초안 고치는 법](/blog/ai-draft-tells-six-patterns/)에서 따로 셉니다.

<!-- preflight: skip banned — 이 글은 금지 표현 자체를 예시로 인용한다 -->
