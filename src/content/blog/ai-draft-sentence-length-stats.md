---
title: "AI 초안에서 긴 문장 찾기, 파이썬으로 1,267문장 분석하기"
description: "12월 16~22일 발행 글 38편에서 코드 블록과 목록을 빼고 문장 1,267개의 길이를 쟀습니다. 중간값 40자, 평균 43.8자, 가장 긴 문장 148자이고 100자 이상은 36개(2.8%)였습니다. 세는 기준과 코드, 긴 문장에 몰린 괄호 목록 형태를 정리했습니다."
pubDate: 2026-12-23
category: "AI 도구 실험"
tags: ["AI 글쓰기", "통계", "문장 길이", "AI 도구 실험", "프롬프트"]
draft: false
order: 40
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>긴 문장을 어디서 나눌까?</strong><p>‘빌드는 성공했지만 글이 보이지 않아 폴더를 확인하고 경로를 고쳤다’를 두 문장으로 나눕니다. ‘빌드는 성공했는데 글이 보이지 않았다. 배포 폴더를 확인하니 경로가 달랐다.’</p><details><summary>100자 초과와 100자 이상의 차이</summary><pre>lengths = [99, 100, 101]
print(sum(n &gt;= 100 for n in lengths))  # 2
print(sum(n &gt; 100 for n in lengths))   # 1</pre></details><p class="check">길이보다 관찰한 현상과 원인이 구분되는지 읽어 보세요.</p></aside>

12월 22일 [AI 초안 33편 문단 499개의 첫 두 단어](/blog/ai-draft-paragraph-openers/)에서는 문단이 어떤 말로 시작하는지 봤습니다. 이번에는 문단을 이루는 문장 하나하나의 길이를 쟀습니다. [AI 초안 18편을 숫자로 세어 봤다](/blog/ai-draft-18-posts-structure-stats/)에서 글자 수와 소제목 개수를 본 것에 이어, 이번에는 문장 단위로 잘라 봤습니다.

근거는 세 가지입니다.

- 12월 23일 오늘 5편을 쓰기 전, `src/content/blog/`의 마크다운 38편을 대상으로 했습니다.
- 코드 블록과 `<script>` 태그 안의 줄을 뺐습니다. 제목(`#`), 표(`|`), 목록(`-`, 숫자), 인용(`>`)으로 시작하는 블록도 뺐습니다. 남은 문단 516개에서 마침표·물음표·느낌표 뒤에 공백이 오는 자리로 문장을 나눴습니다.
- 링크 문법은 글자만 남기고 인라인 코드의 백틱은 지웠습니다. 아래 코드와 출력은 Python 3.12에서 직접 돌린 결과 그대로입니다.

## 문장 1,267개, 중간값 40자

| 문장 길이 | 문장 수 | 비율 |
| --- | --- | --- |
| 40자 미만 | 632개 | 49.9% |
| 40~59자 | 352개 | 27.8% |
| 60~79자 | 193개 | 15.2% |
| 80~99자 | 54개 | 4.3% |
| 100~119자 | 27개 | 2.1% |
| 120자 이상 | 9개 | 0.7% |
| 합계 | 1,267개 | 100% |

문장 길이의 중간값은 40자, 평균은 43.8자였습니다. 가장 짧은 문장은 9자, 가장 긴 문장은 148자입니다. 절반 조금 못 되는 632개(49.9%)가 40자 미만이고, 100자 이상은 36개(2.8%)입니다. 평균(43.8자)이 중간값(40자)보다 높은 것은 100자 이상 긴 문장 36개가 긴 꼬리를 만들기 때문입니다.

문단 516개에 문장 1,267개이니 문단당 평균 2.46개, 글당 문장 수는 6개에서 66개까지였습니다. 중간값은 36개입니다. 문장이 가장 적은 글은 [방문자 수를 볼 수단이 없다](/blog/no-analytics-four-days/)로 6개, 가장 많은 글은 [매일 5편 발행 루틴에 넣은 사전 점검 6가지](/blog/daily-five-posts-preflight-checks/)로 66개였습니다.

## 가장 긴 문장 5개에는 괄호 목록이 들어 있다

가장 긴 문장 다섯 개를 열어 보면 이렇습니다.

| 글자 수 | 들어 있는 글 | 문장 |
| --- | --- | --- |
| 148자 | [AI 초안 18편을 숫자로 세어 봤다](/blog/ai-draft-18-posts-structure-stats/) | 코드 블록이 없는 글은 4편(adsense-low-value-content-checklist, claude-vs-codex-blog-workflow, make-vs-n8n-vs-python-automation, naver-adpost-hold-5-blogs)입니다. |
| 146자 | [태그 66개 중 41개가 한 번만 쓰였다](/blog/tag-66-unique-41-once-unlinked/) | 한 번만 쓰인 태그 41개에는 Cloudflare, Cloudflare Web Analytics, GitHub Actions, GitHub 자동 배포, Make, n8n, RPM, ads.txt, alt 텍스트, 고아 글, 프론트매터 같은 것들이 들어 있습니다. |
| 142자 | [발행 전 점검 스크립트가 저장소에 없는 상태](/blog/preflight-script-not-in-repo/) | 설명 길이 3건(astro-cloudflare-deploy-3-blocks 75자, cloudflare-workers-github-auto-deploy 170자, naver-adpost-hold-5-blogs 67자)은 그때와 같은 글이 그대로 걸립니다. |
| 129자 | [AI 초안 23편의 '근거' 표시를 세어 봤다](/blog/ai-draft-evidence-labels-audit/) | "근거의 성격"이라는 표현은 3편(AI 초안이 티나는 문장 6가지, AI 초안 프롬프트에 넣는 4가지, AI 초안 검수를 따로 맡긴 두 번째 호출)에만 나왔고, 나머지 6편은 "근거는 …"이나 "…을 근거로 했습니다" 꼴이었습니다. |
| 126자 | [AI 초안 검수를 따로 맡긴 두 번째 호출](/blog/ai-review-pass-second-call/) | "하루에 5편씩"은 그 글의 표가 아니라 다른 글의 날짜별 표(16일 8편)와 어긋났고, "같은 4건"은 12월 17일 점검 결과(끊긴 링크 1건 포함)와 12월 19일 결과(금지 표현 1건)를 내가 섞어 기억한 것이었습니다. |

다섯 개 중 네 개는 괄호 안에 이름이나 숫자를 나열하다 길어진 문장입니다. 내용이 틀려서 긴 것이 아니라, 한 문장에 목록을 넣어서 길어진 경우입니다. 이런 문장은 목록이나 표로 떼어 내면 길이를 줄일 수 있습니다.

## 가장 짧은 문장은 결론 한 줄

가장 짧은 문장은 9자짜리 네 개와 10자짜리 하나입니다. "실행 예시입니다.", "한계도 있습니다.", "저도 그랬습니다.", "이유는 둘입니다.", "관련해서 하나 더."가 그렇습니다. 이 문장들은 앞 문단을 짧게 끊고 다음 문단에서 설명을 잇는 자리에 쓰였습니다. [AI 초안이 티나는 문장 6가지](/blog/ai-draft-tells-six-patterns/)의 금지 규칙에도 한 문장짜리 문단을 최소 하나 넣으라는 줄이 있습니다.

## 세는 코드

```python
#!/usr/bin/env python3
"""글 본문 문장 길이 통계. python3 sentence_stats.py src/content/blog"""
import pathlib, re, statistics as st, sys

root = pathlib.Path(sys.argv[1])


def body_without_code(text):
    body = text.split("\n---", 1)[1]
    out, fence, script = [], False, False
    for line in body.split("\n"):
        if re.match(r"^\s*(`{3,}|~{3,})", line):
            fence = not fence
            continue
        if fence:
            continue
        if "<script" in line:
            script = True
        if not script:
            out.append(line)
        if "</script>" in line:
            script = False
    return "\n".join(out)


def paragraphs(body):
    out = []
    for block in re.split(r"\n\s*\n", body):
        lines = [l.strip() for l in block.split("\n") if l.strip()]
        if not lines:
            continue
        first = lines[0]
        if first.startswith(("#", "|", "-", "*", ">", "<", "---")) or re.match(r"^\d+[.)]\s", first):
            continue
        text = " ".join(lines)
        text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
        text = text.replace("`", "").replace("**", "")
        if text[:1] in "\"'":
            continue
        out.append(text)
    return out


lengths, per_post, longest, n_paras = [], [], [], 0
for p in sorted(root.glob("*.md")):
    paras = paragraphs(body_without_code(p.read_text(encoding="utf-8")))
    n_paras += len(paras)
    sents = []
    for para in paras:
        sents += [s.strip() for s in re.split(r"(?<=[.!?])\s+", para) if s.strip()]
    per_post.append((len(sents), p.stem))
    for s in sents:
        lengths.append(len(s))
        longest.append((len(s), p.stem, s))

n = len(lengths)
print(f"글 {len(per_post)}편 · 문단 {n_paras}개 · 문장 {n}개(문단당 {n/n_paras:.2f}개)")
print(f"문장 길이: 중간값 {st.median(lengths)}자 · 평균 {sum(lengths)/n:.1f}자 · 최소 {min(lengths)}자 · 최대 {max(lengths)}자")
for th in (40, 60, 80, 100, 120):
    c = sum(1 for x in lengths if x >= th)
    print(f"{th}자 이상 {c}개({c/n*100:.1f}%)")
print(f"글당 문장 수 {min(x[0] for x in per_post)}~{max(x[0] for x in per_post)}개(중간값 {st.median([x[0] for x in per_post])})")
lengths.sort()
longest.sort(reverse=True)
print("긴 문장 5개:", [f"{L}자" for L, _, _ in longest[:5]])
print("짧은 문장 5개:", sorted(lengths)[:5])
```

## 출력

```
글 38편 · 문단 516개 · 문장 1267개(문단당 2.46개)
문장 길이: 중간값 40자 · 평균 43.8자 · 최소 9자 · 최대 148자
40자 이상 635개(50.1%)
60자 이상 283개(22.3%)
80자 이상 90개(7.1%)
100자 이상 36개(2.8%)
120자 이상 9개(0.7%)
글당 문장 수 6~66개(중간값 36.0)
긴 문장 5개: ['148자', '146자', '142자', '129자', '126자']
짧은 문장 5개: [9, 9, 9, 9, 10]
```

## 이 숫자로 말할 수 없는 것

- 문장을 나눈 기준은 마침표·물음표·느낌표 뒤의 공백뿐입니다. 인용문 안의 마침표나 "…" 뒤에 공백이 없는 곳은 나뉘지 않았을 수 있습니다.
- 목록·표·인용·코드 블록은 빠져 있습니다. 목록 항목도 문장이지만 이 숫자에는 들어 있지 않습니다.
- 길이가 길다고 나쁜 글, 짧다고 좋은 글은 아닙니다. 읽는 데 얼마나 걸리는지, 이해가 쉬운지는 재지 않았습니다.
- 사람이 쓴 글과 비교하지 않았습니다. 이 블로그의 AI 초안 안에서 길이 분포만 본 것입니다.

## 다음에 할 것

40자 중간값을 기준선으로 남겨 둡니다. 다음 발행 때는 100자 이상 문장 36개를 하나씩 열어 목록이나 표로 떼어 낼 수 있는지 보고, 일주일 뒤 같은 스크립트로 다시 세서 숫자가 어떻게 달라지는지 비교합니다. 문단 시작 어구를 다룬 [AI 초안 33편 문단 499개의 첫 두 단어](/blog/ai-draft-paragraph-openers/)와 함께, 발행 전 [마크다운 점검 스크립트](/blog/python-publish-checklist-script/)에 넣을 항목 후보로 남겨 둡니다.

**이어서 해보기**  
[상투적인 문장을 경험으로 바꾸기](/blog/ai-draft-tells-six-patterns/)
