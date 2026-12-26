---
title: "글 주소 슬러그 58개 점검 스크립트: 길이·하이픈·중복을 파이썬으로 한 번에"
description: "글 슬러그 58개가 영문 소문자·숫자·하이픈 규칙에 맞는지, 길이가 얼마인지 한 번에 세는 파이썬 스크립트입니다. 12월 26일 돌려 위반 0개·중복 0개를 확인했고 길이는 17~37자(중간값 29자)였습니다. 슬러그 규칙과 결과, 이 검사로 잡지 못하는 것을 정리했습니다."
pubDate: 2026-12-26
category: "자동화 스크립트"
tags: ["파이썬", "슬러그", "발행 점검", "자동화 스크립트", "블로그 자동화"]
draft: false
order: 57
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>규칙을 벗어난 슬러그만 골라내기</strong><p>글 폴더에서 아래 명령을 실행하면 영문 소문자·숫자·하이픈 규칙을 벗어난 슬러그 수를 셉니다.</p><pre>ls src/content/blog/*.md | xargs -n1 basename | sed 's/\.md$//' | grep -vc '^[a-z0-9]\+\(-[a-z0-9]\+\)*$'</pre><p class="check">0이 나오면 위반이 없다는 뜻이고, 1 이상이면 위반이 있다는 뜻입니다. 위반이 있을 때는 grep -v만 빼고 실행해 파일 이름을 봅니다.</p></aside>

이 블로그의 글 주소는 파일 이름에서 나옵니다. `src/content/blog/gsc-sitemap-first-indexing.md`는 `/blog/gsc-sitemap-first-indexing/`이 됩니다. [매일 5편 발행 루틴에 넣은 사전 점검 6가지](/blog/daily-five-posts-preflight-checks/)에서 적었듯 파일 이름이 곧 주소이고, 발행한 뒤에는 손대지 않는 값으로 취급합니다. 그런데 새 글 파일을 만드는 `scripts/new_post.py`는 새로 만드는 슬러그 한 개의 형식과 중복만 검사합니다. [사전 점검 6가지](/blog/daily-five-posts-preflight-checks/)에서 적었듯 슬러그 중복은 눈으로 대조하고 있고, 이미 있는 슬러그 전체를 규칙과 길이 기준으로 한 번에 세어 본 적은 없었습니다.

오늘 `slug_audit.py`를 만들어 오늘 5편까지 더한 슬러그 58개를 돌렸습니다. 위반 0개, 중복 0개였습니다.

근거는 세 가지입니다.

- 대상은 2026년 12월 26일 오늘 5편을 더한 `src/content/blog/`의 마크다운 58편입니다. 파일 이름에서 `.md`를 뗀 값을 슬러그로 봤습니다.
- 규칙은 `scripts/new_post.py`의 `SLUG_RE`(`^[a-z0-9]+(-[a-z0-9]+)*$`)와 같습니다. 영문 소문자와 숫자만 쓰고, 단어 사이는 하이픈 하나로 잇고, 하이픈으로 시작하거나 끝나지 않습니다.
- 아래 코드와 출력은 Python 3.12에서 직접 돌린 결과 그대로입니다. 이 스크립트는 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 확인하나

1. 슬러그가 정한 규칙에 맞는지, 규칙을 벗어난 슬러그와 중복된 슬러그가 있는지 셉니다.
2. 길이를 글자 수로 재 최소·중간값·최대·평균과 가장 짧은 것·가장 긴 것을 냅니다.
3. 하이픈으로 나눈 단어 수의 분포를 냅니다.
4. 숫자가 든 슬러그와 같은 단어를 두 번 쓴 슬러그, 첫 단어가 많이 겹치는 것을 냅니다.
5. 글 주소(`https://jadonglog.com/blog/{슬러그}/`)의 전체 길이도 함께 잽니다.

## 코드

```python
#!/usr/bin/env python3
"""글 슬러그(파일 이름)가 정한 규칙에 맞는지 검사한다.
python3 slug_audit.py src/content/blog
"""
import collections
import pathlib
import re
import statistics
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
slugs = sorted(p.stem for p in root.glob("*.md"))
rule = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")

bad = [s for s in slugs if not rule.match(s)]
dup = sorted(s for s, n in collections.Counter(slugs).items() if n > 1)
lengths = [len(s) for s in slugs]
words = [s.count("-") + 1 for s in slugs]
prefix = collections.Counter(s.split("-")[0] for s in slugs)
urls = [f"https://jadonglog.com/blog/{s}/" for s in slugs]
print(f"슬러그 {len(slugs)}개 · 규칙(영문 소문자·숫자·하이픈) 위반 {len(bad)}개 · 중복 {len(dup)}개")
print(f"길이: 최소 {min(lengths)}자 · 중간값 {statistics.median(lengths):.1f}자 · 최대 {max(lengths)}자 · 평균 {statistics.mean(lengths):.1f}자")
print("가장 짧은 3개:", ", ".join(sorted(slugs, key=len)[:3]))
print("가장 긴 3개:", ", ".join(sorted(slugs, key=len, reverse=True)[:3]))
print("단어 수 분포:", " / ".join(f"{k}개 {v}편" for k, v in sorted(collections.Counter(words).items())))
print(f"숫자가 든 슬러그 {sum(1 for s in slugs if re.search(r'[0-9]', s))}개 · 같은 단어를 두 번 쓴 슬러그:",
      ", ".join(s for s in slugs if len(set(s.split("-"))) != len(s.split("-"))))
print("첫 단어 상위 5개:", ", ".join(f"{w} {n}" for w, n in prefix.most_common(5)))
print(f"전체 주소 길이: 최소 {min(map(len, urls))}자 · 최대 {max(map(len, urls))}자 · 평균 {statistics.mean(map(len, urls)):.1f}자")
```

## 실행 결과: 58개 기준

```
슬러그 58개 · 규칙(영문 소문자·숫자·하이픈) 위반 0개 · 중복 0개
길이: 최소 17자 · 중간값 29.0자 · 최대 37자 · 평균 28.6자
가장 짧은 3개: slug-audit-script, ai-draft-table-stats, dist-live-diff-script
가장 긴 3개: ai-draft-28-title-description-lengths, cloudflare-workers-github-auto-deploy, github-actions-workflow-not-committed
단어 수 분포: 3개 1편 / 4개 17편 / 5개 34편 / 6개 6편
숫자가 든 슬러그 13개 · 같은 단어를 두 번 쓴 슬러그: make-vs-n8n-vs-python-automation, no-node-build-portable-node
첫 단어 상위 5개: ai 13, daily 7, adsense 4, no 3, cloudflare 2
전체 주소 길이: 최소 45자 · 최대 65자 · 평균 56.6자
```

## 읽어 본 결과

58개 모두 영문 소문자·숫자·하이픈 규칙을 지키고 있었고, 겹치는 슬러그는 없었습니다. 슬러그 길이는 17자에서 37자 사이이고 중간값이 29자, 평균이 28.6자입니다.

가장 짧은 슬러그는 오늘 새로 쓴 `slug-audit-script` 17자입니다. 다음이 `ai-draft-table-stats` 20자, `dist-live-diff-script` 21자입니다. 가장 긴 슬러그는 37자짜리 네 개로, `ai-draft-28-title-description-lengths`, `cloudflare-workers-github-auto-deploy`, `github-actions-workflow-not-committed`, `og-twitter-preview-single-image-audit`입니다. 가장 긴 슬러그의 전체 주소는 `https://jadonglog.com/blog/` 27자와 끝 슬래시를 더해 65자입니다.

하이픈으로 나눈 단어 수는 5개가 34편으로 가장 많고, 4개 17편, 6개 6편, 3개 1편입니다. 하이픈이 두 개인 3단어 슬러그는 `slug-audit-script` 하나입니다.

숫자가 든 슬러그는 13개입니다. `daily-five-posts-day10-review`, `ai-draft-28-title-description-lengths`, `favicon-ico-apple-touch-404`처럼 순서나 숫자를 제목에 넣은 것입니다. 같은 단어를 두 번 쓴 슬러그는 두 개입니다. `make-vs-n8n-vs-python-automation`은 `vs`가, `no-node-build-portable-node`는 `node`가 두 번 들어갑니다. 규칙 위반은 아니지만 슬러그를 길게 만드는 자리입니다.

첫 단어는 카테고리와 엮여 있습니다.

| 카테고리 | 글 | 첫 단어가 겹치는 슬러그 |
| --- | --- | --- |
| AI 도구 실험 | 15편 | `ai`로 시작 13편 (그중 `ai-draft-` 11편) |
| 블로그 자동화 | 15편 | `daily`로 시작 7편 (모두 `daily-five-posts-`로 시작) |
| 실패·보류 기록 | 14편 | `no`로 시작 3편, `adsense`로 시작 2편 |
| 자동화 스크립트 | 14편 | 겹치는 첫 단어 없음 (14편 모두 다름) |

첫 단어 상위 다섯은 `ai` 13편, `daily` 7편, `adsense` 4편, `no` 3편, `cloudflare` 2편입니다. 한편 자동화 스크립트 14편은 첫 단어가 모두 달라서, 이 카테고리만 슬러그로 묶어 찾기는 어렵습니다.

## 이 검사가 잡지 못하는 것

- 슬러그가 제목이나 글 내용과 맞는지는 보지 않습니다. 규칙에 맞는 슬러그여도 뜻이 어긋날 수 있습니다.
- 라이브 주소가 HTTP 200을 돌려주는지는 확인하지 않습니다. 파일만 보고 파일 이름을 세는 검사입니다. 배포 뒤 주소 확인은 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)가 따로 합니다.
- 이미 발행한 슬러그를 바꾸면 생기는 일은 잡지 않습니다. 이 사이트에는 옛 주소를 새 주소로 넘기는 규칙이 없어서, 파일 이름을 바꾸면 이전 주소는 404가 됩니다.
- 프론트매터에 다른 이름의 `slug` 값을 넣어도 이 검사는 보지 않습니다. 지금 이 사이트는 파일 이름만 주소로 씁니다.
- 중복은 파일 이름이 같은지만 봅니다. 대소문자나 하이픈을 바꾼 비슷한 슬러그는 다른 이름으로 셉니다.

## 다음에 할 것

1. 오늘 5편을 배포한 뒤 새 슬러그 다섯 개의 라이브 주소가 모두 200인지 확인합니다.
2. [발행 전 점검 스크립트](/blog/python-publish-checklist-script/)에 슬러그 규칙 검사는 없습니다. 새 글을 만들 때만 `new_post.py`가 막고 있으니, 점검 스크립트에도 같은 규칙을 넣을지 정합니다.
3. 남은 규칙 위반이 없으므로 기존 슬러그는 바꾸지 않습니다. 바꾸면 이전 주소가 404가 되기 때문입니다.

**이어서 해보기**  
[매일 5편 발행 루틴에 넣은 사전 점검 6가지: 주제·슬러그 중복을 먼저 막는다](/blog/daily-five-posts-preflight-checks/)
