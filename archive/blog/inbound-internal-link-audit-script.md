---
title: "내부 링크 역방향 세기 스크립트: 들어오는 링크가 0개인 글 찾기"
description: "글끼리 거는 내부 링크를 반대 방향으로 세어, 어떤 글에서도 링크되지 않은 글을 찾는 파이썬 스크립트를 만들었습니다. 23편 기준 결과와 오늘 5편을 더한 28편 기준 결과, 코드 전문과 한계를 담았습니다."
pubDate: 2026-12-20
category: "자동화 스크립트"
tags: ["파이썬", "내부 링크", "발행 점검", "자동화 스크립트", "고아 글"]
draft: false
order: 28
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>고립된 글 구별하기</strong><p>메뉴와 푸터 링크를 뺀 뒤 본문 A에서 B로, B에서 C로만 연결된 세 글을 검사합니다.</p><div class="steps"><span>1. A → B → C</span><span>2. A 유입 0</span><span>3. B와 C 유입 각 1</span></div><p class="check">예상 유입 링크 수는 A가 0개, B와 C가 각 1개입니다. A로 들어오는 관련 글을 먼저 찾아보세요.</p></aside>

**2026년 12월 24일 비교 자료**  
[자동로그 43편 측정표 내려받기(CSV)](/audit-20261224.csv)에서 글 주소별 제목 길이, 설명 길이, 태그 수와 본문 링크 수를 비교할 수 있습니다. 글자 수는 공백을 포함하며 링크 수는 코드 예시를 제외한 본문 마크다운에서 다른 글로 가는 주소를 중복 없이 센 값입니다. 아래 원래 기록은 발행 당시의 표본입니다.

12월 18일 [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/)는 내부 링크가 없는 글을 가리키면 경고합니다. 링크가 깨지는 사고를 막는 검사입니다. 그런데 반대 방향은 보지 않았습니다. **어떤 글에서도 링크되지 않은 글**입니다.

오늘 그 반대 방향을 세는 스크립트를 만들었습니다. 기존 점검이 "나가는 링크의 목적지가 있나"를 본다면, 이 스크립트는 "들어오는 링크가 하나라도 있나"를 봅니다.

근거는 세 가지입니다.

- 스크립트는 오늘 직접 작성해 실행한 것입니다. 23편(오늘 5편을 쓰기 전)과 28편(오늘 5편 포함)에 두 번 돌린 실제 출력을 아래에 옮겼습니다.
- 표준 라이브러리만 쓰고, Python 3.12 환경에서 실행했습니다.
- 이 스크립트도 저장소의 `scripts/`에는 아직 넣지 않았습니다. [발행 전 점검 스크립트가 저장소에 없는 상태](/blog/preflight-script-not-in-repo/)와 같은 처지입니다.

## 왜 반대 방향이 필요한가

기존 점검 스크립트는 각 글의 링크를 읽어 `src/content/blog/`에 그 슬러그의 파일이 있는지 확인합니다. 목적지가 없으면 곧바로 "끊긴 링크"로 잡힙니다.

그런데 목적지가 있어도 그 글을 아무도 가리키지 않을 수 있습니다. 어제 발행한 5편이 전부 그랬습니다. 새 글을 쓰는 사람(혹은 그 일을 맡은 AI)은 앞선 글을 참고해 링크를 걸지만, 이미 발행한 글 본문은 나중에 고치지 않으면 링크가 늘지 않기 때문입니다.

이 글에서 말하는 "고아 글"은 다른 글 본문에서 한 번도 `/blog/슬러그/`로 링크되지 않은 글입니다. 사이트의 목록 페이지, 카테고리 페이지, 글 아래의 이전·다음 글 이동은 모든 글을 이어 주므로 방문자가 못 찾는 글은 아닙니다. 이 스크립트가 세는 것은 **글과 글 사이의 편집 링크**뿐입니다.

## 스크립트가 하는 일

1. `src/content/blog/*.md`를 모두 읽어 슬러그 목록을 만듭니다.
2. 각 글에서 프론트매터 뒤 본문만 남기고, 코드 블록과 인라인 코드를 지웁니다. 글 안에 예시로 적은 링크를 세지 않기 위해서입니다.
3. 본문에서 마크다운 링크 경로가 `/blog/슬러그/` 꼴인 것을 찾아, 실제로 있는 글이고 자기 자신이 아닌 것만 남깁니다.
4. 출발 글마다 목적지를 중복 제거해 나가는 링크를 기록하고, 목적지마다 출발 글을 모아 들어오는 링크를 셉니다.
5. 요약, 들어오는 링크 0개인 글 목록, 들어오는 링크가 많은 글 5편, 나가는 링크가 0개인 글 목록을 출력합니다.

```python
#!/usr/bin/env python3
"""글끼리 거는 내부 링크를 반대 방향으로 세어 고아 글을 찾는다.
python3 inbound_links.py src/content/blog
"""
import re
import sys
from collections import defaultdict
from pathlib import Path

LINK_RE = re.compile(r"\]\(/blog/([a-z0-9-]+)/?\)")


def strip_code(markdown):
    markdown = re.sub(r"```[\s\S]*?```", " ", markdown)
    return re.sub(r"`[^`\n]*`", " ", markdown)


def main():
    content_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
    paths = sorted(content_dir.glob("*.md"))
    slugs = {p.stem for p in paths}
    outbound = {}
    inbound = defaultdict(set)

    for path in paths:
        text = path.read_text(encoding="utf-8")
        body = strip_code(text.split("\n---", 1)[1])
        targets = sorted({s for s in LINK_RE.findall(body) if s in slugs and s != path.stem})
        outbound[path.stem] = targets
        for slug in targets:
            inbound[slug].add(path.stem)

    edges = sum(len(v) for v in outbound.values())
    orphans = sorted(s for s in slugs if not inbound.get(s))

    print(f"글 {len(paths)}편 · 글끼리 링크 {edges}개(출발 글 기준 중복 제거) · 링크받은 글 {len(inbound)}편")
    print(f"\n들어오는 링크 0개(고아) {len(orphans)}편")
    for slug in orphans:
        print(f"  - {slug}")

    print("\n들어오는 링크가 많은 글")
    for slug, sources in sorted(inbound.items(), key=lambda kv: (-len(kv[1]), kv[0]))[:5]:
        print(f"  {len(sources):>2}  {slug}")

    no_out = sorted(s for s in slugs if not outbound[s])
    print(f"\n나가는 링크 0개 {len(no_out)}편")
    for slug in no_out:
        print(f"  - {slug}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

## 실행 결과: 23편 기준

오늘 5편을 쓰기 전 23편에 돌린 출력입니다.

```
글 23편 · 글끼리 링크 50개(출발 글 기준 중복 제거) · 링크받은 글 17편

들어오는 링크 0개(고아) 6편
  - ai-draft-18-posts-structure-stats
  - ai-review-pass-second-call
  - daily-five-posts-day4-review
  - make-vs-n8n-vs-python-automation
  - preflight-script-not-in-repo
  - sitemap-snapshot-diff-script

들어오는 링크가 많은 글
  10  python-publish-checklist-script
   5  gsc-sitemap-first-indexing
   3  ai-draft-tells-six-patterns
   3  astro-cloudflare-deploy-3-blocks
   3  claude-vs-codex-blog-workflow

나가는 링크 0개 4편
  - adsense-revenue-reverse-calculator
  - astro-cloudflare-deploy-3-blocks
  - naver-adpost-hold-5-blogs
  - naver-upload-kit-python
```

고아 6편 중 5편은 12월 19일 하루에 발행한 글 전부였습니다. 하루가 지나도록 뒤에 쓴 글이 없으니 들어오는 링크가 생길 시간이 없었습니다. 남은 1편은 12월 16일 글 [블로그 자동화 Make vs n8n vs 파이썬](/blog/make-vs-n8n-vs-python-automation/)이었습니다. 첫날 글 8편 중 이 글만 링크를 받지 못했습니다.

들어오는 링크가 가장 많은 글은 [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/)로 10개였습니다. 발행 점검을 할 때마다 "이 기준은 어디에 적어 두었나"를 이 글로 걸었기 때문입니다.

나가는 링크 0개인 글 4편은 모두 12월 16일 첫날 글입니다. 지금은 새 글을 쓸 때 관련 글을 링크하는 규칙이 자리 잡았지만, 첫날은 그렇지 않았습니다.

## 실행 결과: 28편 기준

오늘 쓴 5편을 더한 28편에 다시 돌린 출력입니다. 오늘 5편이 어제까지의 고아 6편에 링크를 걸었기 때문에 목록이 달라졌습니다.

```
글 28편 · 글끼리 링크 81개(출발 글 기준 중복 제거) · 링크받은 글 24편

들어오는 링크 0개(고아) 4편
  - ai-draft-evidence-labels-audit
  - blog-posts-zero-images-audit
  - inbound-internal-link-audit-script
  - no-analytics-four-days

들어오는 링크가 많은 글
  13  python-publish-checklist-script
   7  gsc-sitemap-first-indexing
   5  adsense-before-ad-code
   5  astro-cloudflare-deploy-3-blocks
   5  cloudflare-workers-github-auto-deploy

나가는 링크 0개 4편
  - adsense-revenue-reverse-calculator
  - astro-cloudflare-deploy-3-blocks
  - naver-adpost-hold-5-blogs
  - naver-upload-kit-python
```

어제까지의 고아 6편은 모두 들어오는 링크가 생겼습니다. 대신 들어오는 링크 0개로 남은 4편은 오늘 쓴 글 중 서로 링크되지 않은 4편입니다. 하루가 지나면 다음 글이 이 글들을 링크하면서 같은 식으로 바뀔 것입니다.

## 한계

이 스크립트가 보는 것은 마크다운 본문에서 `/blog/슬러그/` 경로로 걸린 링크뿐입니다.

- 홈 화면 카드, 카테고리 페이지, 이전·다음 글 이동은 세지 않습니다. 그래서 "고아"가 검색엔진에 도달할 수 없는 글은 아닙니다.
- 본문에 직접 쓴 `<a href="/blog/...">` 형태의 링크는 잡지 않습니다. 지금 23편에는 이 형태가 0줄이지만, HTML을 쓰기 시작하면 스크립트의 정규식에 한 갈래를 더해야 합니다.
- 링크가 본문 어디에 있는지, 문맥이 맞는지는 보지 않습니다. 세는 것은 개수뿐입니다.
- 링크가 완전히 없는 글도 새 글이니 문제라고 단정하지 않습니다. 이 스크립트는 고칠 목록을 뽑아 주는 도구이고, 어떤 글에 링크를 걸지는 사람이 고릅니다.

## 다른 점검 스크립트와 겹치는 부분

| 검사 | 도구 | 잡는 것 |
| --- | --- | --- |
| 끊긴 내부 링크 | [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/) | 없는 글을 가리키는 링크 |
| 들어오는 링크 0개 | 이 글의 스크립트 | 아무 글도 가리키지 않는 글, 나가는 링크 0개인 글 |
| 배포 뒤 응답 | [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/) | 사이트맵 주소의 404와 빈 제목 |
| 어제와의 차이 | [사이트맵 스냅샷 비교 스크립트](/blog/sitemap-snapshot-diff-script/) | 새로 늘거나 사라진 주소 |

네 스크립트 모두 파일 이름과 슬러그를 기준으로 글을 셉니다. 슬러그가 곧 주소인 Astro 구조는 [새 글 파일 만들기 스크립트](/blog/new-post-frontmatter-generator/)와 [매일 5편 발행 4일째 중간 점검](/blog/daily-five-posts-day4-review/)에서 정리한 기준을 그대로 씁니다.

## 다음에 할 것

발행 전 점검 순서에 이 스크립트를 넣어, 새 글 5편을 쓰기 전에 지난 글 중 들어오는 링크가 0개인 글이 있는지 먼저 봅니다. 오늘처럼 새 글에서 자연스럽게 링크할 거리가 있으면 거는 식입니다.

스크립트 파일은 오늘도 저장소에 넣지 않았습니다. 저장소의 `scripts/`에는 `new_post.py` 하나만 있고 [점검 스크립트](/blog/preflight-script-not-in-repo/)와 이 스크립트는 글 본문에만 있습니다. 언제 저장소에 옮길지는 아직 정하지 않았습니다.

**이어서 해보기**  
[태그는 같은데 링크가 어색할 때](/blog/tag-overlap-link-suggest-script/)
