---
title: "AI 초안 33편 문단 499개의 첫 두 단어: '이 글은' 15번, '근거는 세' 8번"
description: "AI 초안 33편의 문단 499개를 세어 첫 두 단어가 무엇인지 확인했습니다. '이 글은'으로 시작한 문단이 15개, '근거는 세'가 8개이고, 서로 다른 시작 어구 421가지 중 380가지는 한 번씩만 쓰였습니다. 세는 방법과 반복되는 시작 어구의 쓰임을 정리했습니다."
pubDate: 2026-12-22
category: "AI 도구 실험"
tags: ["AI 글쓰기", "AI 도구 실험", "통계", "프롬프트"]
draft: false
order: 37
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>반복되는 도입부 고치기</strong><p>‘이번에는’으로 시작하는 문단 세 개를 골라 각각 관찰값, 독자의 질문, 실패 화면 설명으로 시작해 보세요.</p><p class="check">첫 두 단어가 같아도 순서 안내처럼 반복이 이해에 도움이 되는 문장은 남겨 둡니다.</p></aside>

[AI 초안이 티나는 문장 6가지](/blog/ai-draft-tells-six-patterns/)에서 "해 보지 않은 일을 해 본 것처럼 쓰지 않는다"와 함께 경계한 것 중 하나가 매끄러운 보고서 같은 문단 시작이었습니다. 그렇다면 지금까지 쓴 33편은 실제로 문단을 어떤 말로 시작하고 있을까요. 문단 첫머리의 첫 두 단어를 전부 세어 봤습니다.

근거는 세 가지입니다.

- 12월 22일 오늘 5편을 쓰기 전, `src/content/blog/`의 마크다운 33편을 대상으로 했습니다.
- 코드 블록, 제목(`#`), 표(`|`), 목록(`-`, 숫자), 인용(`>`)으로 시작하는 줄은 빼고, 빈 줄로 나눈 문단 499개의 첫 줄에서 첫 두 단어를 셌습니다. 첫 두 단어는 한글·영문·숫자 덩어리를 공백 기준으로 잘랐습니다.
- 아래 숫자와 출력은 직접 만든 `opener_stats.py`를 Python 3.12에서 돌린 결과 그대로입니다.

## 무엇을 셌나

1. 글마다 본문을 줄 단위로 읽어 코드 블록 안의 줄을 뺍니다.
2. 빈 줄로 문단을 나누고, 제목·표·목록·인용으로 시작하는 문단은 건너뜁니다.
3. 인라인 코드(`` ` ``)와 링크 문법(`[글자](주소)`), 굵게 표시(`**`)는 걷어냅니다.
4. 남은 문단의 첫 두 단어를 세고, 같은 어구가 몇 번 나왔는지 셉니다.

## 코드

```python
#!/usr/bin/env python3
"""글 문단의 첫 두 단어를 세어 반복되는 시작 어구를 찾는다.
python3 opener_stats.py src/content/blog
"""
import collections
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")


def paragraphs(body):
    body = re.sub(r"`+[^`\n]*`+", " ", body)
    out = []
    for block in re.split(r"\n\s*\n", body):
        lines = [l.strip() for l in block.split("\n") if l.strip()]
        if not lines:
            continue
        first = lines[0]
        if first.startswith(("#", "|", "-", "*", ">", "<", "---")) or re.match(r"^\d+[.)]\s", first):
            continue
        text = " ".join(lines)
        text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text).replace("**", "").strip()
        if any(ch in text[:80] for ch in "{};=") or text[:1] in "\"'`":
            continue
        out.append(text)
    return out


def split_body(text):
    in_fence = False
    kept = []
    for line in text.split("\n"):
        if re.match(r"^\s*(`{3,}|~{3,})", line):
            in_fence = not in_fence
            continue
        if not in_fence:
            kept.append(line)
    return "\n".join(kept)


one, two, total, per_post = collections.Counter(), collections.Counter(), 0, []
files = sorted(root.glob("*.md"))
for p in files:
    body = split_body(p.read_text(encoding="utf-8").split("\n---", 1)[1])
    paras = paragraphs(body)
    per_post.append(len(paras))
    for text in paras:
        total += 1
        words = re.findall(r"[가-힣A-Za-z0-9]+", text)
        if words:
            one[words[0]] += 1
        if len(words) >= 2:
            two[" ".join(words[:2])] += 1

print(f"글 {len(files)}편 · 문단 {total}개 · 글당 {min(per_post)}~{max(per_post)}개(평균 {total/len(per_post):.1f})")
print(f"서로 다른 첫 두 단어 {len(two)}가지 · 한 번만 나온 것 {sum(1 for v in two.values() if v == 1)}가지")
print("많이 나온 첫 단어:", ", ".join(f"{w} {n}" for w, n in one.most_common(8)))
print("많이 나온 첫 두 단어:")
for phrase, n in two.most_common(15):
    print(f"  {n:2d}  {phrase}")
```

## 실행 결과: 33편

```
글 33편 · 문단 499개 · 글당 4~29개(평균 15.1)
서로 다른 첫 두 단어 421가지 · 한 번만 나온 것 380가지
많이 나온 첫 단어: 이 60, 12월 14, 그래서 12, 글 12, 근거는 11, 오늘 9, 가장 7, 배포 7
많이 나온 첫 두 단어:
  15  이 글은
   8  근거는 세
   5  이 사이트의
   4  12월 18일
   4  2026년 12월
   4  배포 확인
   3  이 사이트는
   3  한 가지
   3  먼저 이
   3  발행 전
   3  12월 19일
   3  이 사이트
   3  이 블로그는
   3  이 글을
   3  표준 라이브러리만
```

## 읽어 본 숫자

문단 499개 가운데 첫 단어가 `이`인 문단이 60개로 12.0%입니다. 그중 15개가 "이 글은"으로 시작했고, 14편에 걸쳐 나왔습니다. "이 사이트의", "이 사이트는", "이 블로그는", "이 글을"까지 합치면 "이"로 시작하는 문단 60개의 대부분이 자기 자신이나 사이트를 가리키는 말입니다.

두 번째로 눈에 띄는 것은 근거 문단입니다. "근거는"으로 시작한 문단은 11개이고, "근거는 세"가 8개, "근거는 두"가 2개, "근거는 네"가 1개입니다. 11편에 각각 하나씩 있습니다. [AI 초안 23편의 '근거' 표시를 세어 봤다](/blog/ai-draft-evidence-labels-audit/)에서 확인한 "근거의 성격을 먼저 밝히는" 형식이 그대로 굳어져 문단 시작 어구로도 반복된 것입니다.

반면 시작 어구는 생각보다 훨씬 다양합니다. 서로 다른 첫 두 단어가 421가지이고, 그중 380가지는 한 번만 나왔습니다. 날짜("12월 18일", "2026년 12월"), 도구·작업 이름("배포 확인", "발행 전", "표준 라이브러리만")처럼 그 글의 내용에 붙은 시작이 대부분입니다. 반복은 "이 글은", "근거는 세" 같은 구조 문단에 몰려 있습니다.

## 이 측정으로 말할 수 없는 것

- 첫 두 단어만 셌기 때문에 문장 구조나 말투의 반복은 보지 못합니다. 조사나 어미가 다르면 다른 토큰으로 세어지므로, "근거는 세"와 "근거는 두"처럼 숫자만 다른 경우도 따로 셉니다.
- 제목·표·목록·인용·코드 블록은 제외했습니다. 목록으로 시작하는 문단의 첫머리는 이 숫자에 들어 있지 않습니다.
- 사람이 직접 쓴 글과 비교하지 않았습니다. 이 블로그의 AI 초안 안에서 어떤 어구가 반복되는지만 본 것입니다.
- [AI 초안 18편을 숫자로 세어 봤다](/blog/ai-draft-18-posts-structure-stats/)처럼 분량·소제목·표 개수는 세지 않았습니다.

## 다음에 할 것

이 숫자를 고치기 전 기준선으로 남겨 둡니다. "이 글은" 문단은 글의 성격을 밝히는 자리라 꼭 필요하지만, 매번 같은 두 단어로 시작할 이유는 없습니다. 다음 발행에서는 "근거는 세 가지입니다" 같은 구조 문단의 시작 어구를 글마다 조금씩 바꿔 보고, 일주일 뒤 같은 스크립트로 다시 세서 숫자가 어떻게 달라지는지 비교할 수 있습니다.

**이어서 해보기**  
[긴 문장을 어디서 나눌까?](/blog/ai-draft-sentence-length-stats/)
