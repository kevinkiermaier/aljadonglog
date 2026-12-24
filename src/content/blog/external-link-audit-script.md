---
title: "글에 건 외부 링크 13개를 파이썬으로 점검했다: 12개 200, Make 가격표만 403"
description: "본문 마크다운에서 외부 링크를 모아 상태 코드를 확인하는 파이썬 스크립트입니다. 12월 24일 43편에서 찾은 외부 링크 13개 가운데 12개가 200, make.com 가격표 하나만 403이었습니다. 실행 결과와 403을 끊긴 링크로 단정하지 않은 이유를 정리했습니다."
pubDate: 2026-12-24
category: "자동화 스크립트"
tags: ["파이썬", "외부 링크", "링크 점검", "배포 확인", "자동화 스크립트"]
draft: false
order: 44
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>링크 하나만 상태 코드로 확인하기</strong><p>본문에 있는 외부 주소 하나를 골라 아래 명령으로 요청하세요. 리다이렉트를 따라간 끝 주소와 상태 코드가 함께 나옵니다.</p><details><summary>curl로 상태 코드와 최종 주소 보기</summary><pre>curl -s -L -o /dev/null -m 20 -w '%{http_code} %{url_effective}\n' https://example.com</pre></details><p class="check">200이 아니어도 403·429처럼 요청을 막은 응답일 수 있으니 브라우저에서 한 번 더 열어 보세요.</p></aside>

지금까지 링크 점검은 우리 도메인 안쪽만 봤습니다. [내부 링크 역방향 세기 스크립트](/blog/inbound-internal-link-audit-script/)는 글 사이 링크를 세고, [태그 겹침으로 내부 링크 후보 찾기 스크립트](/blog/tag-overlap-link-suggest-script/)는 내부 링크 후보를 찾고, [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)는 사이트맵에 있는 `jadonglog.com` 주소의 HTTP 200을 봅니다. 글 밖으로 걸어 둔 외부 링크는 한 번도 확인하지 않았습니다. 오늘 `check_external_links.py`를 만들어 43편에 돌렸습니다.

근거는 세 가지입니다.

- 스크립트는 2026년 12월 24일 직접 작성해 실행했습니다. 표준 라이브러리와 `curl`만 쓰고 Python 3.12에서 돌렸습니다.
- 대상은 오늘 5편을 쓰기 전 `src/content/blog/`의 마크다운 43편입니다. 펜스 코드 블록과 인라인 코드를 걷어낸 뒤 `](https://…)`와 `<https://…>` 두 꼴로 적힌 주소만 셌고, `jadonglog.com` 주소는 뺐습니다.
- 아래 코드와 출력은 그대로 옮겼습니다. 출력에서는 구글 고객센터가 리다이렉트에 붙이는 추적용 쿼리(`visit_id=…`)만 잘랐습니다. 이 스크립트도 저장소의 `scripts/`에는 넣지 않았습니다.

## 무엇을 하나

1. 글마다 프론트매터를 뺀 본문에서 코드 블록과 인라인 코드를 지웁니다.
2. 마크다운 링크와 꺾쇠 링크에서 `http`·`https` 주소를 뽑고, 내 주소(`jadonglog.com`)는 뺍니다.
3. 주소마다 `curl -s -L -o /dev/null -m 20 -w '%{http_code} %{num_redirects} %{url_effective}'`를 실행합니다. 최대 20초를 기다리고, 리다이렉트를 따라간 뒤의 상태 코드와 끝 주소를 봅니다.
4. 주소, 결과, 그 주소를 쓴 글 슬러그를 출력합니다.

## 코드

```python
#!/usr/bin/env python3
"""글 본문의 외부 링크를 모아 상태 코드를 확인한다.
python3 check_external_links.py src/content/blog
"""
import pathlib
import re
import subprocess
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "src/content/blog")
posts = sorted(root.glob("*.md"))
urls = {}
for p in posts:
    body = p.read_text(encoding="utf-8").split("\n---", 1)[1]
    body = re.sub(r"```[\s\S]*?```", " ", body)
    body = re.sub(r"`[^`\n]*`", " ", body)
    found = re.findall(r"\]\((https?://[^)\s]+)\)", body)
    found += re.findall(r"<(https?://[^>\s]+)>", body)
    for u in found:
        if "jadonglog.com" in u:
            continue
        urls.setdefault(u, set()).add(p.stem)

print(f"글 {len(posts)}편 · 외부 링크 {len(urls)}개 (링크가 있는 글 {len({s for s in urls.values() for s in s})}편)")
for u in sorted(urls):
    out = subprocess.run(
        ["curl", "-s", "-L", "-o", "/dev/null", "-m", "20",
         "-w", "%{http_code} %{num_redirects} %{url_effective}", u],
        capture_output=True, text=True,
    ).stdout
    code, hops, final = out.split(" ", 2)
    if "visit_id=" in final:  # 구글 고객센터가 붙이는 추적용 쿼리는 뺀다
        final = final.split("?")[0]
    tail = "" if final == u else f" -> {final}"
    print(f"{code}  {u}{tail}  [{', '.join(sorted(urls[u]))}]")
```

## 실행 결과: 43편 기준

```
글 43편 · 외부 링크 13개 (링크가 있는 글 4편)
200  https://chatgpt.com/pricing -> https://chatgpt.com/pricing/  [claude-vs-codex-blog-workflow]
200  https://claude.com/pricing  [claude-vs-codex-blog-workflow]
200  https://developers.cloudflare.com/workers/ci-cd/builds/  [cloudflare-workers-github-auto-deploy]
200  https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/  [cloudflare-workers-github-auto-deploy]
200  https://developers.cloudflare.com/workers/ci-cd/builds/configuration/  [cloudflare-workers-github-auto-deploy]
200  https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/  [cloudflare-workers-github-auto-deploy]
200  https://developers.openai.com/api/docs/pricing  [claude-vs-codex-blog-workflow]
200  https://n8n.io/pricing/  [make-vs-n8n-vs-python-automation]
200  https://platform.claude.com/docs/en/about-claude/pricing  [claude-vs-codex-blog-workflow]
200  https://support.google.com/adsense/answer/7299563?hl=ko  [adsense-low-value-content-checklist]
200  https://support.google.com/adsense/answer/81904  [adsense-low-value-content-checklist]
200  https://support.google.com/adsense/answer/9335564 -> https://support.google.com/adsense/answer/10502938  [adsense-low-value-content-checklist]
403  https://www.make.com/en/pricing  [make-vs-n8n-vs-python-automation]
```

## 읽어 본 결과

외부 링크는 43편 가운데 4편에만 있었습니다. [Claude vs Codex 블로그 자동화 실전 비교](/blog/claude-vs-codex-blog-workflow/)에 4개, [Astro 블로그 로컬 Wrangler 배포에서 GitHub 자동 배포로 갈아타는 구조와 체크포인트](/blog/cloudflare-workers-github-auto-deploy/)에 4개, [애드센스 신청 전 AI 초안을 점검하는 네 가지 방법](/blog/adsense-low-value-content-checklist/)에 3개, [블로그 자동화 Make vs n8n vs 파이썬](/blog/make-vs-n8n-vs-python-automation/)에 2개입니다. 나머지 39편에는 외부 링크가 한 개도 없습니다.

13개 중 12개가 최종 200이었습니다. 그중 두 개는 바로 200이 아니라 리다이렉트를 한 번 거쳤습니다. `chatgpt.com/pricing`은 끝에 슬래시가 붙은 `https://chatgpt.com/pricing/`로, 구글 고객센터 `answer/9335564`는 `answer/10502938`로 옮겨졌고 옮겨진 곳에서 200이 왔습니다. `-L` 없이 요청하면 각각 302와 301이 오기 때문에, 리다이렉트를 따라가지 않는 점검은 정상 링크도 200이 아닌 것으로 셉니다.

남은 하나는 `https://www.make.com/en/pricing`의 403입니다. 403은 "페이지가 없다"가 아니라 "이 요청을 거부한다"는 응답입니다. 브라우저와 같은 User-Agent를 붙여 다시 요청해도 403이었습니다. 반면 다른 웹 페이지 읽기 도구로 같은 주소를 열었을 때는 "Pricing & Subscription Packages | Make" 제목과 요금표가 정상으로 읽혔습니다. 지금 증거만으로는 끊긴 링크라고 단정할 수 없어, 이 글에서는 **확인 필요**로 남겨 두었습니다. 실제 브라우저에서 열어 보지는 않았습니다.

## 스크립트가 보지 못하는 것

- 상태 코드만 봅니다. 페이지 내용이 그대로인지, 가격이나 정책이 바뀌었는지는 보지 않습니다.
- 403·429·999처럼 서버가 요청을 거절한 응답을 끊긴 링크와 구분하지 못합니다. 이번 Make 주소가 그런 경우입니다.
- 쿠키나 로그인을 보내지 않습니다. 로그인 뒤에만 열리는 주소나 자바스크립트로 옮겨 가는 주소는 확인하지 못합니다.
- 링크 뒤에 붙은 `#앵커`가 페이지 안에 실제로 있는지는 보지 않습니다. 리다이렉트를 따라간 끝 주소가 원래 주소와 다른지만 표시합니다.
- 오늘 5편은 빠진 43편 기준입니다. 오늘 쓴 글에는 외부 링크를 새로 걸지 않았으니, 다음에 다시 돌리면 13개가 그대로 나와야 합니다.

## 다음에 할 것

발행 전 점검 목록에 외부 링크 확인을 넣을지 검토합니다. 외부 링크가 지금은 4편에만 있지만, 공식 문서를 인용하는 글이 늘면 끊긴 링크가 생길 수 있습니다. 403 같은 응답은 스크립트 결과에 그대로 남기고, 브라우저로 한 번 더 연 뒤에 링크를 고치기로 했습니다. 스크립트 파일은 [발행 전 점검 스크립트가 저장소에 없는 상태](/blog/preflight-script-not-in-repo/)에 적은 것처럼 아직 저장소 밖에 있습니다.

**이어서 해보기**  
[배포 직후 확인 스크립트: 사이트맵에서 URL을 뽑아 전부 HTTP 200인지 검사하기](/blog/post-deploy-http-check-script/)
