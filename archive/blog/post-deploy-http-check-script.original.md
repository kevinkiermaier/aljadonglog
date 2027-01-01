---
title: "배포 직후 확인 스크립트: 사이트맵에서 URL을 뽑아 전부 HTTP 200인지 검사하기"
description: "배포 후 홈과 새 글 주소를 손으로 열어 보던 확인을 파이썬 스크립트로 옮겼습니다. sitemap-index.xml에서 URL 전체를 뽑아 상태 코드·리다이렉트 최종 주소·페이지 제목까지 한 번에 검사하는 코드와 실제 실행 출력을 담았습니다."
pubDate: 2026-12-18
category: "자동화 스크립트"
tags: ["파이썬", "사이트맵", "배포 확인", "HTTP", "자동화 스크립트"]
draft: false
order: 17
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>200 응답이 진짜 글인지 확인하기</strong><p>실제 글 주소와 존재하지 않는 예시 경로를 각각 검사합니다. 응답 코드와 화면의 첫 제목을 함께 저장하세요.</p><div class="steps"><span>1. HTTP 응답</span><span>2. 페이지 제목</span><span>3. 예상 문장</span></div><p class="check">두 주소가 같은 홈페이지를 보여 준다면 상태 코드만으로 성공 처리하지 마세요.</p></aside>

배포하고 나서 하는 확인이 매번 같습니다. 홈을 열고, 오늘 쓴 글 다섯 개를 차례로 열고, 응답 코드를 봅니다. 문제는 **그 다섯 개만 본다**는 점입니다. 13편 중 나머지 8편이 오늘 배포로 깨졌는지는 확인하지 않습니다. 카테고리 페이지와 개인정보처리방침도 마찬가지입니다.

빌드가 성공했다는 것과 사이트의 모든 주소가 살아 있다는 것은 다른 이야기입니다. 그래서 확인 대상을 손으로 고르지 않고 **사이트맵에서 뽑기로** 했습니다. 사이트맵은 사이트가 스스로 "이 주소들이 내 페이지"라고 선언한 목록이라, 손으로 만든 체크리스트보다 빠뜨릴 위험이 적습니다.

## 손으로 확인하던 방식의 구멍

| 구멍 | 실제로 생기는 일 |
| --- | --- |
| 확인 대상이 오늘 쓴 5편뿐 | 지난 글이 404가 되어도 모른다 |
| 목록·카테고리 페이지 제외 | 홈은 열어 보지만 `/category/scripts/`는 안 본다 |
| 상태 코드만 확인 | 200인데 제목이 비어 있는 페이지를 통과시킨다 |
| 기록 없음 | 어제와 무엇이 달라졌는지 비교할 수 없다 |

세 번째가 은근합니다. 정적 사이트에서 200은 "파일이 있다"는 뜻이고, "페이지가 제대로 그려졌다"는 뜻이 아닙니다. 레이아웃에서 예외가 나면 빌드가 실패하지만, 데이터가 비어 목록이 텅 빈 페이지는 200으로 나옵니다. 그래서 상태 코드 옆에 `<title>`이 있는지도 같이 봅니다.

## 코드

표준 라이브러리만 씁니다. 설치할 것이 없어서 어디서든 돌아갑니다.

```python
#!/usr/bin/env python3
"""사이트맵에서 URL을 전부 뽑아 HTTP 상태 코드와 페이지 제목을 확인한다."""

import re
import sys
import urllib.error
import urllib.request

BASE = sys.argv[1] if len(sys.argv) > 1 else "https://jadonglog.com"
TIMEOUT = 15


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "jadonglog-check/1.0"})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as res:
        return res.getcode(), res.geturl(), res.read().decode("utf-8", "replace")


def sitemap_urls(base):
    status, _, body = fetch(base.rstrip("/") + "/sitemap-index.xml")
    locs = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", body)
    urls = []
    for loc in locs:
        if loc.endswith(".xml"):
            _, _, child = fetch(loc)
            urls.extend(re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", child))
        else:
            urls.append(loc)
    return urls


def main():
    urls = sitemap_urls(BASE)
    rows, failed = [], 0
    for url in urls:
        try:
            code, final, html = fetch(url)
        except urllib.error.HTTPError as e:
            code, final, html = e.code, url, ""
        except Exception as e:
            rows.append((url, "ERR", "-", str(e)[:40]))
            failed += 1
            continue
        title = re.search(r"<title>(.*?)</title>", html, re.S)
        title = re.sub(r"\s+", " ", title.group(1)).strip() if title else "(제목 없음)"
        moved = "" if final.rstrip("/") == url.rstrip("/") else "→ " + final
        rows.append((url, code, moved, title[:44]))
        if code != 200 or not title:
            failed += 1

    for url, code, moved, title in rows:
        print(f"{code}  {url.replace(BASE, '') or '/'}  {moved}  {title}")
    print(f"\n{len(rows)}개 URL, 실패 {failed}개")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
```

## 실제 실행 출력

2026년 12월 18일 오전, 13편 상태의 사이트에 돌린 결과입니다. 이날 5편을 더 올리기 전이라 글 주소는 13개입니다.

```
200  /    AI 자동로그
200  /blog/    전체 글 | AI 자동로그
200  /blog/adsense-before-ad-code/    애드센스 코드를 넣기 전에 사이트에서 먼저 고칠 것: ads.txt
200  /blog/adsense-low-value-content-checklist/    애드센스 &#39;가치 없는 콘텐츠&#39; 거절 피하기
200  /blog/adsense-revenue-reverse-calculator/    월 목표 수익 넣으면 필요한 방문자·글 수 뽑아주는
200  /blog/ai-draft-tells-six-patterns/    AI 초안이 티나는 문장 6가지: 프롬프트에 넣은 금지 규칙
200  /blog/astro-cloudflare-deploy-3-blocks/    Astro 블로그를 Cloudflare에 올리다 막힌 3곳
200  /blog/claude-vs-codex-blog-workflow/    Claude vs Codex 블로그 자동화 실전 비교
200  /blog/cloudflare-workers-github-auto-deploy/    Astro 블로그 로컬 Wrangler 배포에서
200  /blog/gsc-sitemap-first-indexing/    Search Console 사이트맵 제출부터 첫 색인 확인까지
200  /blog/make-vs-n8n-vs-python-automation/    블로그 자동화 Make vs n8n vs 파이썬
200  /blog/naver-adpost-hold-5-blogs/    네이버 블로그 애드포스트 보류 기록
200  /blog/naver-upload-kit-python/    네이버 블로그 자동 발행 대신 만든 업로드 키트
200  /blog/no-node-build-portable-node/    node가 없는 환경에서 Astro 사이트에 글 5편 올리기
200  /blog/python-publish-checklist-script/    발행 전 마크다운 점검 스크립트
200  /category/    카테고리 | AI 자동로그
200  /category/ai-tools/    AI 도구 실험 | AI 자동로그
200  /category/blog-automation/    블로그 자동화 | AI 자동로그
200  /category/failure-log/    실패·보류 기록 | AI 자동로그
200  /category/scripts/    자동화 스크립트 | AI 자동로그
200  /contact/    문의 | AI 자동로그
200  /privacy/    개인정보처리방침 | AI 자동로그

22개 URL, 실패 0개
```

22개는 우연이 아닙니다. 홈 1 + 글 목록 1 + 글 13 + 카테고리 목록 1 + 카테고리 4 + 문의 1 + 개인정보처리방침 1입니다. **글을 5편 더 올리면 27개가 되어야 합니다.** 숫자가 27이 아니면 사이트맵에 새 글이 안 들어갔거나, 반대로 지워진 페이지가 아직 남아 있다는 뜻입니다.

## 사이트맵을 목록의 출처로 쓰면 생기는 것

좋은 점은 확인 대상이 사이트가 아는 주소 전체라는 것입니다. 빠뜨린 페이지가 없습니다. 사이트맵에서 빠진 페이지는 어차피 검색엔진에도 안 갑니다.

주의할 점도 있습니다. **사이트맵에 이미 빠진 페이지는 이 검사로 찾을 수 없습니다.** 예를 들어 카테고리 페이지 경로가 바뀌어 예전 주소가 404가 되어도, 사이트맵에는 새 주소만 실리므로 스크립트는 통과라고 답합니다. 그건 다른 검사의 몫입니다. [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/)가 본문의 내부 링크를 슬러그 목록과 대조하는데, 두 검사를 합치면 그 구멍이 메워집니다.

## 리다이렉트는 실패로 세지 않는다

`urllib`은 리다이렉트를 따라가고, 마지막 응답의 코드와 주소를 돌려줍니다. 이 사이트는 Cloudflare Workers의 `html_handling: "auto-trailing-slash"` 설정을 쓰기 때문에, 슬래시 없이 들어온 요청은 슬래시가 붙은 주소로 넘어갑니다. 사이트맵에는 슬래시가 붙은 최종 주소가 실리므로 위 출력에는 `→` 표시가 하나도 없습니다.

만약 `→`가 보이면 사이트맵과 실제 주소가 어긋난 것입니다. 그 상태를 오래 두면 검색엔진이 같은 페이지를 두 주소로 볼 수 있으니, 그때는 사이트맵 쪽을 고칩니다. 확인은 이렇게 합니다.

```bash
curl -sI https://jadonglog.com/blog/gsc-sitemap-first-indexing | head -3
```

## 아직 못 잡는 것

이 스크립트는 "서버가 200을 주고 제목이 있다"까지만 봅니다. 다음은 여전히 사람이 봐야 합니다.

- 본문 안의 링크가 404인지 (사이트맵에 없는 주소라 검사 대상이 아님)
- 브라우저 자바스크립트 오류 (홈의 카테고리 필터가 대표적)
- 이미지가 실제로 뜨는지
- 색인 생성 여부 — 이건 [Search Console 쪽 절차](/blog/gsc-sitemap-first-indexing/)입니다

배포 후 30초면 끝나는 확인이라, 이제는 발행 루틴에 넣어 두고 결과만 봅니다. 실패가 하나라도 있으면 종료 코드가 1이라서 다음에 자동 배포를 붙일 때 그 단계 뒤에 그대로 이어 붙일 수 있습니다.

**이어서 해보기**  
[끝 슬래시가 다른 주소 확인하기](/blog/cloudflare-static-assets-url-rules/)
