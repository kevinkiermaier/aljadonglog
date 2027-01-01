---
title: "태그 겹침으로 내부 링크 후보 찾기 스크립트: 링크 없는 쌍 34개"
description: "태그가 2개 이상 겹치는데 서로 내부 링크가 없는 글 쌍을 찾아 주는 파이썬 스크립트입니다. 12월 22일 33편에 돌려 후보 34개와 공통 태그 3개짜리 3쌍, 나가는 내부 링크가 없는 글 4편을 찾은 실제 출력과 한계를 정리했습니다."
pubDate: 2026-12-22
category: "자동화 스크립트"
tags: ["파이썬", "태그", "내부 링크", "고아 글", "자동화 스크립트"]
draft: false
order: 38
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>태그는 같은데 링크가 어색할 때</strong><p>두 글의 공통 태그를 가린 채 ‘이 글 다음에 필요한 작업은 무엇인가’를 적어 보세요. 예를 들어 빌드 확인 다음에는 공개 주소 검사가 자연스럽습니다.</p><p class="check">추천 이유를 문장으로 쓰지 못한 후보는 자동으로 연결하지 마세요.</p></aside>

**2026년 12월 24일 비교 자료**  
[자동로그 43편 측정표 내려받기(CSV)](/audit-20261224.csv)에서 글 주소별 제목 길이, 설명 길이, 태그 수와 본문 링크 수를 비교할 수 있습니다. 글자 수는 공백을 포함하며 링크 수는 코드 예시를 제외한 본문 마크다운에서 다른 글로 가는 주소를 중복 없이 센 값입니다. 아래 원래 기록은 발행 당시의 표본입니다.

[내부 링크 역방향 세기 스크립트](/blog/inbound-internal-link-audit-script/)로 들어오는 링크가 0개인 글을 찾았고, [태그 66개 중 41개가 한 번만 쓰였다](/blog/tag-66-unique-41-once-unlinked/)에서는 태그가 글 끝에 링크 없이 글자로만 붙어 있다는 것을 확인했습니다. 태그가 같은 주제를 가리키는 표시라면, 태그가 2개 이상 겹치는데 서로 링크를 걸지 않은 글 쌍은 내부 링크 후보가 됩니다. 그 후보를 뽑아 주는 `link_suggest.py`를 만들어 33편에 돌렸습니다.

근거는 세 가지입니다.

- 스크립트는 2026년 12월 22일 직접 작성해 실행했습니다. 표준 라이브러리만 쓰고 Python 3.12에서 돌렸습니다.
- 대상은 오늘 5편을 쓰기 전 `src/content/blog/`의 마크다운 33편입니다. 글 33편이면 서로 다른 쌍은 528쌍입니다.
- 아래 실행 결과는 그대로 옮겼습니다. 이 스크립트도 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 하나

1. 글마다 프론트매터의 `tags` 목록과 본문의 내부 링크(`/blog/<슬러그>/`)를 읽습니다. 링크는 코드 블록과 인라인 코드를 걷어낸 뒤 셉니다.
2. 33편에서 만들 수 있는 528쌍을 모두 돌며, 공통 태그가 2개 이상이고 어느 방향으로도 링크가 없는 쌍을 고릅니다.
3. 공통 태그 수가 많은 순서로 상위 15쌍을 보여 줍니다.
4. 나가는 내부 링크가 하나도 없는 글도 따로 보여 줍니다.

## 코드

```python
#!/usr/bin/env python3
"""태그가 2개 이상 겹치는데 서로 링크가 없는 글 쌍을 찾는다.
python3 link_suggest.py src/content/blog
"""
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
posts = sorted(root.glob("*.md"))
meta, links = {}, {}
for p in posts:
    text = p.read_text(encoding="utf-8")
    fm, body = text.split("\n---", 1)

    def field(key):
        m = re.search(rf"^{key}:\s*\"?(.*?)\"?\s*$", fm, re.M)
        return m.group(1) if m else ""

    tags = [t.strip().strip('"') for t in field("tags").strip("[]").split(",") if t.strip()]
    body = re.sub(r"```[\s\S]*?```", " ", body)
    body = re.sub(r"`[^`\n]*`", " ", body)
    meta[p.stem] = {"title": field("title"), "tags": set(tags)}
    links[p.stem] = {s for s in re.findall(r"\]\(/blog/([a-z0-9-]+)/\)", body) if s != p.stem}

slugs = sorted(meta)
pairs = []
for i, a in enumerate(slugs):
    for b in slugs[i + 1 :]:
        common = meta[a]["tags"] & meta[b]["tags"]
        if len(common) >= 2 and b not in links[a] and a not in links[b]:
            pairs.append((len(common), a, b, sorted(common)))
pairs.sort(key=lambda x: (-x[0], x[1], x[2]))

print(f"글 {len(posts)}편 · 링크 없는 태그 겹침 쌍 {len(pairs)}개 (공통 태그 2개 이상)")
for n, a, b, common in pairs[:15]:
    print(f"  {n}  {a}  <->  {b}  [{', '.join(common)}]")
no_out = [s for s in slugs if not links[s]]
print(f"\n나가는 내부 링크가 0개인 글 {len(no_out)}편: {', '.join(no_out)}")
```

## 실행 결과: 33편 기준

```
글 33편 · 링크 없는 태그 겹침 쌍 34개 (공통 태그 2개 이상)
  3  ai-draft-18-posts-structure-stats  <->  ai-review-pass-second-call  [AI 글쓰기, AI 도구 실험, 프롬프트]
  3  blog-posts-zero-images-audit  <->  preflight-script-not-in-repo  [발행 점검, 보류, 실패 기록]
  3  blog-posts-zero-images-audit  <->  tag-66-unique-41-once-unlinked  [발행 점검, 보류, 실패 기록]
  2  adsense-low-value-content-checklist  <->  ai-draft-tells-six-patterns  [AI 블로그, 블로그 자동화]
  2  adsense-low-value-content-checklist  <->  claude-vs-codex-blog-workflow  [AI 블로그, 블로그 자동화]
  2  adsense-revenue-reverse-calculator  <->  make-vs-n8n-vs-python-automation  [블로그 자동화, 파이썬]
  2  adsense-revenue-reverse-calculator  <->  naver-upload-kit-python  [블로그 자동화, 파이썬]
  2  adsense-revenue-reverse-calculator  <->  python-publish-checklist-script  [블로그 자동화, 파이썬]
  2  ai-draft-18-posts-structure-stats  <->  ai-draft-tells-six-patterns  [AI 글쓰기, 프롬프트]
  2  ai-draft-28-title-description-lengths  <->  ai-review-pass-second-call  [AI 글쓰기, AI 도구 실험]
  2  ai-draft-tells-six-patterns  <->  daily-five-posts-day4-review  [AI 블로그, 블로그 자동화]
  2  astro-cloudflare-deploy-3-blocks  <->  no-node-build-portable-node  [Astro, 배포]
  2  blog-posts-zero-images-audit  <->  no-analytics-four-days  [보류, 실패 기록]
  2  claude-vs-codex-blog-workflow  <->  daily-five-posts-day4-review  [AI 블로그, 블로그 자동화]
  2  cloudflare-static-assets-url-rules  <->  daily-five-posts-preflight-checks  [Astro, 블로그 자동화]

나가는 내부 링크가 0개인 글 4편: adsense-revenue-reverse-calculator, astro-cloudflare-deploy-3-blocks, naver-adpost-hold-5-blogs, naver-upload-kit-python
```

## 읽어 본 결과

후보는 34쌍이었습니다. 공통 태그가 3개인 쌍이 3개, 2개인 쌍이 31개입니다.

공통 태그 3개짜리 세 쌍은 가장 먼저 볼 후보입니다. 구조 통계 글과 검수 두 번째 호출 글은 "AI 글쓰기·AI 도구 실험·프롬프트"가 겹치고, 본문 이미지 0장 기록은 발행 점검 스크립트 보류 기록, 태그 통계 글과 "발행 점검·보류·실패 기록"이 겹칩니다. 셋 다 같은 시기의 작업을 다룬 글입니다.

다만 34쌍 중 28쌍은 공통 태그에 카테고리 이름("블로그 자동화", "AI 도구 실험" 등)이 끼어 있습니다. 카테고리 태그는 모든 글에 비슷하게 붙기 때문에, 이 28쌍은 실제로 다루는 내용이 얼마나 가까운지 코드가 판단하지 못합니다. 공통 태그 수만 보고 기계적으로 링크를 걸면 관련 없는 글이 이어질 수 있습니다.

나가는 내부 링크가 0개인 글은 4편입니다. 모두 12월 16일에 쓴 첫날 글입니다. 이 글들에는 다른 글로 가는 링크가 한 줄도 없습니다. [내부 링크 역방향 세기 스크립트](/blog/inbound-internal-link-audit-script/)가 찾던 "들어오는 링크 0개"와는 반대 방향의 목록입니다.

## 스크립트가 보지 못하는 것

- 태그가 겹쳐도 내용이 관련 있는지는 판단하지 못합니다. 후보는 "읽어 볼 순서"일 뿐입니다.
- 이미 한쪽 방향으로만 링크된 쌍은 후보에서 빠집니다. 양쪽 다 링크가 없는 쌍만 셉니다. 한쪽만 링크된 쌍은 별도로 세지 않았습니다.
- 링크 개수는 세지 않고 링크가 있는지 없는지만 봅니다. 같은 글에 링크를 두 번 걸어도 한 번으로 칩니다.
- 오늘 5편은 세지 않은 33편 기준입니다. 오늘 쓴 글에는 앞선 글을 향한 링크를 넣었으니, 다음에 다시 돌리면 후보 수가 달라집니다.

## 다음에 할 것

다음 발행 때 새 글이 기존 글에 거는 링크를 고를 때 이 후보 목록을 참고합니다. 공통 태그 3개짜리 쌍부터 글을 읽어 보고, 실제로 이어 줄 만한 곳에만 링크를 겁니다. 나가는 링크가 0개인 4편도 다음 글에서 먼저 이어 줄 곳을 찾습니다. 태그를 아예 정리할지, 태그 페이지를 만들지는 [태그 66개 중 41개가 한 번만 쓰였다](/blog/tag-66-unique-41-once-unlinked/)에 적은 것처럼 아직 정하지 않았습니다.

**이어서 해보기**  
[한 번만 쓴 태그 정리하기](/blog/tag-66-unique-41-once-unlinked/)
