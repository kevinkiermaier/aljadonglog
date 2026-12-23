---
title: "RSS 피드 검증 스크립트: rss.xml 항목을 사이트맵·글 파일과 대조하기"
description: "라이브 rss.xml과 sitemap-0.xml을 받아 항목 수, 필드 누락, guid와 링크 일치, 최신순 정렬, 사이트맵과의 차이를 한 번에 검사하는 파이썬 스크립트입니다. 28편과 오늘 5편을 더한 33편에서 실행한 실제 출력을 담았습니다."
pubDate: 2026-12-21
category: "자동화 스크립트"
tags: ["파이썬", "RSS", "사이트맵", "배포 확인", "자동화 스크립트"]
draft: false
order: 33
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>RSS에 빠진 글 찾기</strong><p>가장 최근에 공개한 글 한 편의 주소를 복사합니다. RSS의 항목 링크와 사이트맵의 loc에서 같은 주소를 찾아보세요.</p><div class="steps"><span>1. 최근 글 주소</span><span>2. RSS 항목</span><span>3. 사이트맵 loc</span></div><p class="check">RSS가 최근 글만 담는다면 전체 개수 차이보다 최신 글의 누락을 먼저 조사하세요.</p></aside>

**2026년 12월 24일 비교 자료**  
[자동로그 43편 측정표 내려받기(CSV)](/audit-20261224.csv)에서 글 주소별 제목 길이, 설명 길이, 태그 수와 본문 링크 수를 비교할 수 있습니다. 글자 수는 공백을 포함하며 링크 수는 코드 예시를 제외한 본문 마크다운에서 다른 글로 가는 주소를 중복 없이 센 값입니다. 아래 원래 기록은 발행 당시의 표본입니다.

배포 확인 스크립트는 계속 늘었는데 `/rss.xml`을 확인하는 스크립트만 없었습니다. [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)는 사이트맵 주소의 HTTP 200을 보고, [사이트맵 스냅샷 비교 스크립트](/blog/sitemap-snapshot-diff-script/)는 어제와 달라진 주소를 보고, [내부 링크 역방향 세기 스크립트](/blog/inbound-internal-link-audit-script/)는 글 사이 링크를 셉니다. RSS는 피드 리더와 외부 서비스가 이 블로그를 읽는 통로라, 글이 늘고 피드에서 빠져도 지금까지는 알 방법이 없었습니다.

오늘 `rss_check.py`를 만들어 라이브 피드와 빌드 결과물에 각각 돌렸습니다.

근거는 세 가지입니다.

- 스크립트는 2026년 12월 21일 직접 작성해 실행했습니다. 표준 라이브러리만 쓰고 Python 3.12에서 돌렸습니다.
- 라이브 실행은 오늘 5편을 배포하기 전 28편 기준(`https://jadonglog.com/rss.xml`, `https://jadonglog.com/sitemap-0.xml`)입니다.
- 33편 실행은 빌드 결과물 `dist/rss.xml`, `dist/sitemap-0.xml`에 같은 스크립트를 돌린 출력입니다. 이 스크립트도 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 검사하나

1. `rss.xml`을 XML로 읽어 채널 이름·언어와 item 개수를 셉니다.
2. item마다 `title`·`link`·`description`·`pubDate` 중 빠진 항목이 있는지 봅니다.
3. `guid`가 `link`와 같은지 봅니다.
4. `pubDate`가 파싱되는지, 최신순인지, UTC 00:00:00인 항목이 몇 개인지 셉니다.
5. `sitemap-0.xml`에서 `/blog/<슬러그>/` 주소만 골라 RSS 링크와 양방향으로 대조합니다.

## 코드

```python
#!/usr/bin/env python3
"""RSS 피드와 사이트맵에 실린 블로그 글 주소를 대조한다.
python3 rss_check.py https://jadonglog.com/rss.xml https://jadonglog.com/sitemap-0.xml
"""
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

UA = {"User-Agent": "Mozilla/5.0 (rss-check)"}
BLOG_POST_RE = re.compile(r"^https://[^/]+/blog/[a-z0-9-]+/$")


def fetch(src):
    if src.startswith(("http://", "https://")):
        req = urllib.request.Request(src, headers=UA)
        with urllib.request.urlopen(req, timeout=20) as res:
            return res.read()
    with open(src, "rb") as f:
        return f.read()


def main():
    rss_src = sys.argv[1] if len(sys.argv) > 1 else "https://jadonglog.com/rss.xml"
    sm_src = sys.argv[2] if len(sys.argv) > 2 else "https://jadonglog.com/sitemap-0.xml"

    channel = ET.fromstring(fetch(rss_src)).find("channel")
    items = channel.findall("item")
    sitemap = ET.fromstring(fetch(sm_src))
    urls = [el.text for el in sitemap.iter() if el.tag.endswith("loc")]
    blog_urls = sorted(u for u in urls if BLOG_POST_RE.match(u))

    rss_links = [it.findtext("link") for it in items]
    missing_fields = 0
    guid_mismatch = 0
    bad_dates = 0
    dates = []
    for it in items:
        if not all(it.findtext(k) for k in ("title", "link", "description", "pubDate")):
            missing_fields += 1
        if it.findtext("guid") != it.findtext("link"):
            guid_mismatch += 1
        try:
            dates.append(parsedate_to_datetime(it.findtext("pubDate")))
        except Exception:
            bad_dates += 1
    ordered = all(dates[i] >= dates[i + 1] for i in range(len(dates) - 1))
    midnight = sum(1 for d in dates if d.hour == 0 and d.minute == 0 and d.second == 0)

    print(f"채널: {channel.findtext('title')} · language={channel.findtext('language')}")
    print(f"RSS 항목 {len(items)}개 · 사이트맵 URL {len(urls)}개(블로그 글 {len(blog_urls)}개)")
    print(f"필드 빠진 항목 {missing_fields}개 · guid≠link {guid_mismatch}개 · 날짜 파싱 실패 {bad_dates}개")
    print(f"최신순 정렬: {'예' if ordered else '아니오'} · UTC 00:00:00 항목 {midnight}/{len(dates)}")
    print(f"RSS에만 있는 주소 {len(set(rss_links) - set(blog_urls))}개: {sorted(set(rss_links) - set(blog_urls))}")
    print(f"사이트맵에만 있는 글 {len(set(blog_urls) - set(rss_links))}개: {sorted(set(blog_urls) - set(rss_links))}")
    print(f"첫 항목: {items[0].findtext('pubDate')} · {items[0].findtext('title')}")
    print(f"끝 항목: {items[-1].findtext('pubDate')} · {items[-1].findtext('title')}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

## 실행 결과: 라이브 28편

```
채널: AI 자동로그 · language=ko
RSS 항목 28개 · 사이트맵 URL 37개(블로그 글 28개)
필드 빠진 항목 0개 · guid≠link 0개 · 날짜 파싱 실패 0개
최신순 정렬: 예 · UTC 00:00:00 항목 28/28
RSS에만 있는 주소 0개: []
사이트맵에만 있는 글 0개: []
첫 항목: Sun, 20 Dec 2026 00:00:00 GMT · Cloudflare Workers 정적 자산 URL 규칙: 슬래시 307·대문자 404를 직접 요청해 봤다
끝 항목: Wed, 16 Dec 2026 00:00:00 GMT · 네이버 블로그 자동 발행 대신 만든 업로드 키트: 원고 파일을 붙여넣기 페이지로 바꾸는 파이썬 스크립트
```

28편 모두 RSS에 있고, 사이트맵의 글 주소 28개와 정확히 같습니다. 사이트맵 URL 37개 중 나머지 9개는 홈, 글 목록, 카테고리 5개, 연락처, 개인정보입니다. 항목이 전부 UTC 00:00:00인 이유는 [pubDate를 날짜만 적으면 UTC 자정이 된다](/blog/pubdate-date-only-utc-midnight/)에 적었습니다.

## 실행 결과: 오늘 5편을 더한 33편

```
채널: AI 자동로그 · language=ko
RSS 항목 33개 · 사이트맵 URL 42개(블로그 글 33개)
필드 빠진 항목 0개 · guid≠link 0개 · 날짜 파싱 실패 0개
최신순 정렬: 예 · UTC 00:00:00 항목 33/33
RSS에만 있는 주소 0개: []
사이트맵에만 있는 글 0개: []
첫 항목: Mon, 21 Dec 2026 00:00:00 GMT · 공유 미리보기 태그 점검: 사이트맵 37개 주소가 모두 같은 og.png 한 장을 쓴다
끝 항목: Wed, 16 Dec 2026 00:00:00 GMT · 네이버 블로그 자동 발행 대신 만든 업로드 키트: 원고 파일을 붙여넣기 페이지로 바꾸는 파이썬 스크립트
```

오늘 5편이 피드 맨 앞에 order 순서대로 (29→33) 들어갔고, 사이트맵 주소도 37개에서 42개로 늘었습니다. 빠진 글은 여전히 0편입니다.

## 스크립트가 보지 못하는 것

- RSS item에 실제로 들어가는 필드는 `title`, `link`, `guid`, `description`, `pubDate` 5개뿐입니다. 카테고리, 태그, 본문, 이미지는 피드에 없습니다. 피드 리더에는 설명 한 줄만 보입니다. 태그가 사이트 안에서 하는 일은 [태그 66개 중 41개가 한 번만 쓰였다](/blog/tag-66-unique-41-once-unlinked/)에 따로 적었습니다.
- RSS `description`이 프론트매터의 description과 같은지는 비교하지 않습니다. 같은 빌드에서 나오니 어긋날 일이 드물지만 확인 항목에 넣지는 않았습니다.
- HTTP 상태와 Content-Type, 응답 시간은 이 스크립트가 보지 않습니다. 그건 배포 확인 스크립트 몫입니다. 직접 요청했을 때 `/rss.xml`은 200, `application/xml`이었습니다.
- 피드 리더가 실제로 이 피드를 읽는지는 알 수 없습니다. 구독자를 볼 도구도 없습니다.

## 다음에 할 것

배포 확인 다음 순서로 이 스크립트를 넣습니다. 오늘 28편과 33편 모두 차이가 0이라 지금은 빠진 글이 없습니다. 스크립트 파일을 `scripts/`로 옮기는 일은 [발행 전 점검 스크립트가 저장소에 없는 상태](/blog/preflight-script-not-in-repo/)와 함께 미뤄 두었습니다.

**이어서 해보기**  
[삭제 탐지를 시험할 세 주소](/blog/sitemap-snapshot-diff-script/)
