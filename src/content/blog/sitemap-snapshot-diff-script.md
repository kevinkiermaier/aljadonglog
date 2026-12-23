---
title: "사이트맵 스냅샷 비교 스크립트: 어제와 달라진 주소만 골라 보여 주기"
description: "배포 확인 스크립트에 없던 어제와의 비교를 붙였습니다. 사이트맵에서 URL을 뽑아 상태 코드·제목과 함께 JSON 스냅샷으로 저장하고, 다음 실행에서 추가·삭제·변경된 주소만 보여 주는 파이썬 스크립트와 27개에서 32개로 늘어난 실행 출력을 담았습니다."
pubDate: 2026-12-19
category: "자동화 스크립트"
tags: ["파이썬", "사이트맵", "배포 확인", "스냅샷", "자동화 스크립트"]
draft: false
order: 23
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>삭제 탐지를 시험할 세 주소</strong><p>어제 목록을 A, B로 두고 오늘 목록을 B, C로 만들어 비교합니다.</p><p class="check">추가 C와 누락 A가 각각 한 건씩 나와야 합니다. 두 목록의 길이는 모두 2라서 개수만으로는 찾을 수 없습니다.</p></aside>

**2026년 12월 24일 비교 자료**  
[자동로그 43편 측정표 내려받기(CSV)](/audit-20261224.csv)에서 글 주소별 제목 길이, 설명 길이, 태그 수와 본문 링크 수를 비교할 수 있습니다. 글자 수는 공백을 포함하며 링크 수는 코드 예시를 제외한 본문 마크다운에서 다른 글로 가는 주소를 중복 없이 센 값입니다. 아래 원래 기록은 발행 당시의 표본입니다.

12월 18일 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)는 사이트맵에서 URL을 전부 뽑아 HTTP 200과 페이지 제목을 확인하는 데는 충분했습니다. 다만 그 글의 "손으로 확인하던 방식의 구멍" 표에 "기록 없음 — 어제와 무엇이 달라졌는지 비교할 수 없다"를 적어 두었습니다. 실행할 때마다 30줄 가까이 되는 목록을 처음부터 다 보여 주니, 오늘 늘어난 5줄이 어디인지 사람이 찾아야 했습니다.

그래서 확인 결과를 JSON 스냅샷으로 남기고, 다음 실행에서 달라진 주소만 보여 주는 쪽으로 바꿨습니다. 어제 기준(27개 URL)과 오늘 배포 뒤(32개 URL)를 이 스크립트로 비교한 실제 출력도 함께 담았습니다.

## 이전 스크립트와 달라진 것

| 항목 | 12월 18일 스크립트 | 오늘 스크립트 |
| --- | --- | --- |
| 출력 | 실행할 때마다 전체 목록 | 첫 실행만 전체, 다음부터는 추가·삭제·변경만 |
| 기록 | 없음 | JSON 파일에 확인 시각과 URL별 상태 코드·제목 |
| 성공 판정 | 200이고 제목이 있음 | 같음 |
| 종료 코드 | 실패가 있으면 1 | 같음 |

바뀐 것은 출력과 기록뿐입니다. 사이트맵에서 URL을 뽑는 부분과 200·제목 판정은 이전 스크립트와 같은 기준을 씁니다.

## 코드

표준 라이브러리만 씁니다. 상태 파일 경로를 두 번째 인자로 받고, 그 파일이 있으면 이전 스냅샷과 비교한 뒤 새 스냅샷으로 덮어씁니다.

```python
#!/usr/bin/env python3
"""사이트맵에서 URL을 뽑아 스냅샷과 비교한다. 달라진 주소만 보여 준다.
python3 sitemap_diff.py https://jadonglog.com sitemap-state.json
"""
import json
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

TIMEOUT = 15
KST = timezone(timedelta(hours=9))


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "jadonglog-check/1.0"})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as res:
        return res.getcode(), res.read().decode("utf-8", "replace")


def sitemap_urls(base):
    _, body = fetch(base.rstrip("/") + "/sitemap-index.xml")
    urls = []
    for loc in re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", body):
        if loc.endswith(".xml"):
            _, child = fetch(loc)
            urls.extend(re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", child))
        else:
            urls.append(loc)
    return urls


def collect(base):
    rows = {}
    for url in sitemap_urls(base):
        path = url.replace(base.rstrip("/"), "") or "/"
        try:
            code, html = fetch(url)
        except urllib.error.HTTPError as e:
            code, html = e.code, ""
        except Exception:
            code, html = 0, ""
        title = re.search(r"<title>(.*?)</title>", html, re.S)
        title = re.sub(r"\s+", " ", title.group(1)).strip() if title else ""
        title = title.removesuffix(" | AI 자동로그")
        rows[path] = {"code": code, "title": title}
    return rows


def main():
    base = sys.argv[1] if len(sys.argv) > 1 else "https://jadonglog.com"
    state_path = Path(sys.argv[2] if len(sys.argv) > 2 else "sitemap-state.json")
    current = collect(base)
    now = datetime.now(KST).strftime("%Y-%m-%d %H:%M KST")

    if state_path.exists():
        prev = json.loads(state_path.read_text(encoding="utf-8"))
        old = prev.get("urls", {})
        added = [p for p in current if p not in old]
        removed = [p for p in old if p not in current]
        changed = [p for p in current if p in old and current[p] != old[p]]

        print(f"기준 스냅샷 {prev.get('checked_at', '?')}")
        print(f"추가 {len(added)}개")
        for p in added:
            r = current[p]
            print(f"  + {p}  {r['code']}  {r['title'][:40]}")
        print(f"삭제 {len(removed)}개")
        for p in removed:
            print(f"  - {p}  {old[p]['code']}  {old[p]['title'][:40]}")
        print(f"변경 {len(changed)}개")
        for p in changed:
            print(f"  ~ {p}  {old[p]['code']}→{current[p]['code']}  {old[p]['title'][:30]} → {current[p]['title'][:30]}")
    else:
        print(f"[첫 실행] 기준 스냅샷이 없어 {len(current)}개 URL을 기준으로 저장한다.")
        for p, r in current.items():
            print(f"  {r['code']}  {p}  {r['title'][:40]}")

    failed = [p for p, r in current.items() if r["code"] != 200 or not r["title"]]
    print(f"\n전체 {len(current)}개 URL · 실패 {len(failed)}개")

    state_path.write_text(
        json.dumps({"checked_at": now, "urls": current}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
```

제목에서 ` | AI 자동로그` 꼬리를 떼는 한 줄을 넣은 이유는, 짧은 제목은 40자로 자를 때 사이트 이름이 섞여 들어오기 때문입니다. 주소는 사이트 주소를 뺀 경로(`/blog/.../`)로 저장해서, 나중에 도메인이 바뀌어도 스냅샷을 그대로 비교할 수 있게 했습니다.

## 첫 실행: 27개 URL로 기준 만들기

12월 19일 오전 9시 7분, 오늘 글 5편을 올리기 전(글 18편) 사이트에 돌린 출력입니다. 중간 줄은 생략했습니다.

```
$ python3 sitemap_diff.py https://jadonglog.com sitemap-state.json
[첫 실행] 기준 스냅샷이 없어 27개 URL을 기준으로 저장한다.
  200  /  AI 자동로그
  200  /blog/  전체 글
  200  /blog/adsense-before-ad-code/  애드센스 코드를 넣기 전에 사이트에서 먼저 고칠 것: ads.txt·개인
  … (중간 23줄 생략) …
  200  /privacy/  개인정보처리방침

전체 27개 URL · 실패 0개
```

27개는 홈 1, 글 목록 1, 글 18, 카테고리 목록 1, 카테고리 4, 문의 1, 개인정보처리방침 1을 더한 수입니다. 이때 내용이 `sitemap-state.json`에 저장됩니다.

## 배포 뒤 두 번째 실행: 추가 5개

오늘 5편을 배포한 직후에 같은 명령을 다시 돌렸습니다.

```
$ python3 sitemap_diff.py https://jadonglog.com sitemap-state.json
기준 스냅샷 2026-12-19 09:07 KST
추가 5개
  + /blog/ai-draft-18-posts-structure-stats/  200  AI 초안 18편을 숫자로 세어 봤다: 글자 수·소제목·표가 지시와 달랐
  + /blog/ai-review-pass-second-call/  200  AI 초안 검수를 따로 맡긴 두 번째 호출: 검수 프롬프트가 오늘 5편에
  + /blog/daily-five-posts-day4-review/  200  매일 5편 발행 4일째 중간 점검: 글 23편과 카테고리 6·6·5·6
  + /blog/preflight-script-not-in-repo/  200  발행 전 점검 스크립트가 저장소에 없는 상태: 글에만 적어 둔 코드를 다
  + /blog/sitemap-snapshot-diff-script/  200  사이트맵 스냅샷 비교 스크립트: 어제와 달라진 주소만 골라 보여 주기
삭제 0개
변경 0개

전체 32개 URL · 실패 0개
```

출력에서 확인되는 것은 세 가지입니다. 새 글 5편의 주소가 사이트맵에 들어가 200으로 응답했습니다. 삭제 0개·변경 0개라서 기존 27개 주소는 제목까지 그대로입니다. 전체 32개는 홈·글 목록·카테고리 페이지까지 포함한 수로, 글 수 23편과 맞습니다.

스냅샷 파일에는 이렇게 남습니다.

```json
{
  "checked_at": "2026-12-19 09:07 KST",
  "urls": {
    "/": {"code": 200, "title": "AI 자동로그"},
    "/blog/daily-five-posts-day4-review/": {"code": 200, "title": "매일 5편 발행 4일째 중간 점검: 글 23편과 카테고리 6·6·5·6"}
  }
}
```

## 이 스크립트가 못 잡는 것

- **사이트맵에 처음부터 빠진 주소.** 사이트맵을 검사 대상의 출처로 쓰는 한, 사이트맵에 없는 주소는 검사할 수 없습니다. 12월 18일 글에서 적은 그 구멍은 그대로입니다.
- **본문 안의 404 링크.** 발행 전 [마크다운 점검 스크립트](/blog/python-publish-checklist-script/)가 슬러그 목록과 대조하는 몫입니다.
- **내용만 바뀌고 제목이 같은 페이지.** 스냅샷은 상태 코드와 제목만 비교하므로 본문이 바뀐 것은 잡지 못합니다.
- **스냅샷 파일을 잃으면 비교 기준도 사라진다.** 오늘 스냅샷은 임시 폴더에만 있어서, 같은 폴더를 지우면 다음 실행은 다시 "첫 실행"이 됩니다. 날짜별 파일로 남기거나 저장소에 커밋하는 쪽이 안전한데, 아직 정하지 않았습니다.

## 다음에 할 것

배포 확인 뒤 매번 이 명령을 돌려 스냅샷을 갱신하면, 다음 발행에서는 "추가 5개"가 "어제 이후 달라진 것"이 됩니다. 종료 코드는 이전 스크립트처럼 실패가 있으면 1이라서 [배포 전 점검](/blog/python-publish-checklist-script/)과 함께 발행 스크립트에 연결할 수 있지만, 연결은 아직 하지 않았습니다. 스냅샷 파일을 어디에 둘지와 [보류 중인 자동 배포](/blog/github-actions-workflow-not-committed/)를 붙일 때 이 확인 단계를 어디에 넣을지가 남은 일입니다.

**이어서 해보기**  
[비교기가 제대로 작동하는지 시험하기](/blog/dist-live-diff-script/)
