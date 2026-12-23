---
title: "Astro 새 글 파일 만들기: 제목 한 줄로 슬러그·설명·order를 채우는 파이썬"
description: "매일 5편씩 새 글을 만들면서 반복하던 프론트매터 작성을 파이썬 스크립트로 줄였습니다. 중복 슬러그를 거부하고, order를 기존 최댓값 다음으로 매기고, 날짜를 한국 시간으로 넣는 코드와 실제 실행 출력, 스크립트가 대신하지 못하는 부분을 정리했습니다."
pubDate: 2026-12-18
category: "자동화 스크립트"
tags: ["파이썬", "Astro", "프론트매터", "슬러그", "자동화 스크립트"]
draft: false
order: 18
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>글 파일을 만들 때 덮어쓰기 막기</strong><p>연습 폴더에서 같은 슬러그로 생성기를 두 번 실행합니다. 첫 번째 파일에는 테스트 문장을 넣어 두세요.</p><p class="check">두 번째 실행 후에도 그 문장이 남고 중복 안내가 나오면 기존 원고가 보호된 것입니다.</p></aside>

글 5편을 쓰는 데 걸리는 시간 중 상당 부분이 본문이 아니라 **파일 여섯 줄**에서 나갑니다. 프론트매터의 `title`, `description`, `pubDate`, `category`, `tags`, `order`를 채우고, 파일 이름을 정하고, 이전 글과 겹치지 않는지 확인하는 일입니다. 한 편에 1분이면 5편에 5분이고, 그 5분 동안 틀리는 지점이 네 군데입니다.

그래서 이 부분만 스크립트로 옮겼습니다. 본문은 여전히 사람이 씁니다. 프론트매터는 기계가 채우는 편이 낫습니다.

## 손으로 채울 때 틀리는 네 곳

| 지점 | 손으로 할 때 생기는 일 |
| --- | --- |
| 파일 이름 | 기존 슬러그와 같게 지어 기존 글을 덮어쓴다 |
| `order` | 지난번과 같은 번호를 매겨 같은 날 글 순서가 알파벳순이 된다 |
| `pubDate` | UTC로 적어 한국 시간 오전 9시 이전 작업이 전날로 기록된다 |
| `category` | 이름을 한 글자 틀리게 써서 다른 카테고리로 조용히 분류된다 |

네 번째는 [매일 5편 발행 루틴의 사전 점검](/blog/daily-five-posts-preflight-checks/)에서 확인한 것입니다. 카테고리 이름이 네 개 중 어디에도 없으면 사이트는 예외를 던지지 않고 `blog-automation`으로 처리합니다. 빌드가 성공하기 때문에 사람이 직접 보기 전에는 모릅니다.

`pubDate`는 특히 조용합니다. 날짜가 하루 어긋나도 화면에는 그냥 날짜가 하나 나옵니다. 홈의 기준일은 목록 첫 글의 날짜라서, 전날로 기록되면 사이트 전체의 기준일이 하루 밀립니다.

## 설계에서 정한 것

스크립트를 쓰면서 다섯 가지를 정했습니다. 대부분 **모르면 멈추는** 쪽입니다.

1. **슬러그는 영문 소문자·숫자·하이픈만 받는다.** 파일 이름이 곧 주소라서, 한글이 들어가면 주소가 인코딩된 형태로 나옵니다. 형식이 틀리면 파일을 만들지 않고 종료합니다.
2. **같은 슬러그가 있으면 덮어쓰지 않고 멈춘다.** 손으로 할 때 가장 위험한 실수가 덮어쓰기이고, 스크립트는 그걸 거부하는 데서 가장 값어치가 있습니다.
3. **`order`는 기존 최댓값 + 1.** 발행할 때마다 자동으로 다음 번호가 됩니다.
4. **날짜는 한국 시간 기준.** `Asia/Seoul` 오프셋을 직접 붙여 오전 작업이 전날로 밀리지 않게 합니다.
5. **설명은 자동으로 만들지 않는다.** 억지로 채우면 의미 없는 문장이 남습니다. 대신 채워야 할 자리임을 알 수 있는 짧은 자리표시자를 넣고 경고를 띄웁니다. 이 자리표시자는 80자 미만이라서 [발행 전 점검 스크립트](/blog/python-publish-checklist-script/)가 경고로 잡아 줍니다. 두 스크립트가 같은 규칙을 보는 구조입니다.

## 코드

`scripts/new_post.py`로 저장했습니다. 표준 라이브러리만 씁니다.

```python
#!/usr/bin/env python3
"""Astro 블로그 새 글 파일을 만든다. 슬러그 중복을 막고 order를 자동으로 매긴다."""

import argparse
import datetime
import pathlib
import re
import sys

CONTENT_DIR = pathlib.Path(__file__).resolve().parent.parent / "src" / "content" / "blog"
CATEGORIES = ["블로그 자동화", "AI 도구 실험", "실패·보류 기록", "자동화 스크립트"]
SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
KST = datetime.timezone(datetime.timedelta(hours=9))
TEMPLATE = """---
title: "{title}"
description: "{description}"
pubDate: {pub_date}
category: "{category}"
tags: [{tags}]
draft: false
order: {order}
---

## 무엇을 했나

## 무엇이 걸렸나

## 다음에 할 것
"""


def existing_orders():
    orders = []
    for path in CONTENT_DIR.glob("*.md"):
        m = re.search(r"^order:\s*(\d+)\s*$", path.read_text(encoding="utf-8"), re.M)
        if m:
            orders.append(int(m.group(1)))
    return orders


def main():
    p = argparse.ArgumentParser(description="새 글 마크다운 파일 생성")
    p.add_argument("--title", required=True)
    p.add_argument("--slug", required=True, help="영문 소문자·숫자·하이픈")
    p.add_argument("--category", required=True, choices=CATEGORIES)
    p.add_argument("--description", default="(설명을 채운다: 80~160자)")
    p.add_argument("--tags", default="")
    p.add_argument("--dry-run", action="store_true")
    args = p.parse_args()

    if not SLUG_RE.match(args.slug):
        sys.exit(f"슬러그 형식 오류: {args.slug} (예: my-post-title)")
    path = CONTENT_DIR / f"{args.slug}.md"
    if path.exists():
        sys.exit(f"이미 있는 슬러그: {path.name} — 덮어쓰지 않고 멈춘다")

    if len(args.title) > 60:
        print(f"경고: 제목 {len(args.title)}자 (60자 초과, 검색 결과에서 잘릴 수 있음)")
    if not 80 <= len(args.description) <= 160:
        print(f"경고: 설명 {len(args.description)}자 (80~160자 권장)")

    order = max(existing_orders() or [0]) + 1
    pub_date = datetime.datetime.now(KST).strftime("%Y-%m-%d")
    tags = ", ".join(f'"{t.strip()}"' for t in args.tags.split(",") if t.strip())
    body = TEMPLATE.format(
        title=args.title,
        description=args.description,
        pub_date=pub_date,
        category=args.category,
        tags=tags,
        order=order,
    )

    if args.dry_run:
        print(f"[dry-run] {path}")
        print(body)
        return

    path.write_text(body, encoding="utf-8")
    print(f"생성: {path.name} (order {order}, pubDate {pub_date})")


if __name__ == "__main__":
    main()
```

## 실행

먼저 `--dry-run`으로 확인합니다. 파일을 쓰지 않고 결과만 봅니다.

```bash
python3 scripts/new_post.py \
  --title "애드센스 승인 뒤 첫 달에 확인할 것" \
  --slug adsense-first-month-review \
  --category "블로그 자동화" \
  --tags "애드센스,수익,점검" \
  --dry-run
```

2026년 12월 18일, 글 17편까지 쓴 상태에서 돌린 출력입니다.

```
경고: 설명 18자 (80~160자 권장)
[dry-run] .../src/content/blog/adsense-first-month-review.md
---
title: "애드센스 승인 뒤 첫 달에 확인할 것"
description: "(설명을 채운다: 80~160자)"
pubDate: 2026-12-18
category: "블로그 자동화"
tags: ["애드센스", "수익", "점검"]
draft: false
order: 18
---
...
```

`order`가 18로 나온 것은 그때 최댓값이 17이었기 때문입니다. 같은 명령을 나중에 다시 돌리면 그때의 최댓값을 읽어 다른 번호를 냅니다. 이 예시는 `--dry-run`이라 실제 파일은 만들어지지 않았습니다.

막히는 경우도 확인했습니다.

```
$ python3 scripts/new_post.py --title "x" --slug gsc-sitemap-first-indexing --category "블로그 자동화"
이미 있는 슬러그: gsc-sitemap-first-indexing.md — 덮어쓰지 않고 멈춘다

$ python3 scripts/new_post.py --title "x" --slug 새글 --category "블로그 자동화"
슬러그 형식 오류: 새글 (예: my-post-title)
```

두 경우 모두 파일을 만들지 않고 종료 코드 1로 끝납니다. 반복 실행하는 루틴에 넣을 때 실패를 조용히 넘기지 않게 하려는 것입니다.

## 스크립트가 대신하지 못하는 것

- **본문.** 지금도 사람이 씁니다. 소제목 세 개만 만들어 두고 내용은 쓰지 않습니다.
- **설명 문장.** 자리표시자만 넣습니다. 검색 결과에 나갈 문장을 기계가 요약해서 만들면 본문에 없는 말을 하게 됩니다.
- **주제 중복 판단.** 슬러그가 달라도 같은 주제인 글은 못 걸러 냅니다. 이건 [기존 글 주제표](/blog/daily-five-posts-preflight-checks/)를 보고 사람이 정합니다.
- **카테고리 배분.** 네 카테고리의 편차를 스크립트가 계산하지 않습니다. 지금은 사람이 고릅니다. 다음에 손볼 곳이 여기입니다.

아직 이 스크립트를 git에 커밋하지 않았습니다. 오늘 발행은 손으로 쓴 5편의 프론트매터를 그대로 쓰고, 스크립트는 다음 발행부터 쓸 예정입니다. 한 번 더 손으로 발행해 보고 나서 넣는 편이, 루틴 중간에 검증되지 않은 도구를 끼우는 것보다 낫다고 판단했습니다.

**이어서 해보기**  
[내 컴퓨터에만 있는 도구 찾기](/blog/preflight-script-not-in-repo/)
