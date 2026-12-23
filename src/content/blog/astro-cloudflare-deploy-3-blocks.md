---
title: "Astro 블로그를 Cloudflare에 올리다 막힌 3곳: 로그인 시간 초과, Pages 명령, 빈 배포"
description: "AI 코딩 도구로 만든 Astro 블로그를 Cloudflare에 배포하면서 실제로 막혔던 세 군데와 해결 방법을 순서대로 기록했습니다."
pubDate: 2026-12-16
category: "블로그 자동화"
tags: ["Astro", "Cloudflare", "배포", "Wrangler"]
draft: false
order: 6
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>배포 오류를 좁히는 순서</strong><p>빌드 결과 폴더에 첫 화면 파일이 있는지, 배포 대상 폴더가 그 위치와 같은지, 공개 주소가 같은 문장을 보여 주는지 차례로 확인합니다.</p><p class="check">처음 달라진 지점의 설정만 바꿔야 원인을 구별할 수 있습니다.</p></aside>

이 블로그는 Astro로 만든 정적 사이트이고, Cloudflare에서 돌아갑니다. 사이트 틀을 만드는 데는 몇십 분이면 충분했는데, **인터넷에 올리는 데서 세 번 막혔습니다.** 같은 조합(Astro + Cloudflare + AI 코딩 도구)을 쓰는 분이라면 같은 곳에서 막힐 가능성이 높아서 순서대로 남깁니다.

작업 환경은 2026년 12월 기준 macOS, Node 25, Astro 7, Wrangler 4.173입니다. 버전이 다르면 메시지가 조금 다를 수 있습니다.

## 막힌 곳 1. `wrangler login`이 계속 시간 초과

Cloudflare에 명령줄로 배포하려면 먼저 `npx wrangler login`으로 계정을 연결해야 합니다. 명령을 실행하면 브라우저에 권한 요청 화면이 열리고, 거기서 **Allow**를 누르면 끝나는 구조입니다.

그런데 이 단계에서만 다섯 번을 실패했습니다. 매번 같은 메시지였습니다.

```plaintext
✘ [ERROR] Timed out waiting for authorization code, please try again.
```

원인은 두 가지가 겹쳐 있었습니다.

- **승인 대기 시간이 2분뿐입니다.** 브라우저가 열린 뒤 Cloudflare에 로그인부터 하다 보면 2분이 금방 지나갑니다. 시간이 지난 뒤 Allow를 누르면 “연결이 거부되었습니다”라는 화면이 뜨는데, 이미 기다리던 프로그램이 종료됐기 때문입니다.
- **AI 코딩 도구가 실행한 명령은 승인 결과를 받지 못했습니다.** 저는 Claude Code에 명령 실행을 맡겼는데, 이 도구는 보안을 위해 격리된 환경에서 명령을 돌립니다. 브라우저에서 승인해도 그 결과(로컬 주소로 돌아오는 신호)가 격리된 프로그램까지 전달되지 않았습니다.

해결은 이렇게 했습니다.

1. 브라우저에서 **dash.cloudflare.com에 먼저 로그인**해 둡니다.
2. 명령은 AI 도구 안이 아니라 **맥의 터미널 앱**에서 직접 실행합니다.
3. 열린 탭에서 바로 Allow를 누릅니다.

이렇게 하자 한 번에 `Successfully logged in.`이 떴습니다. 로그인 정보는 컴퓨터에 저장되기 때문에, 그다음부터는 AI 도구 안에서 배포 명령을 실행해도 문제가 없었습니다.

## 막힌 곳 2. `wrangler pages` 명령이 프로젝트를 바꿔 버림

Cloudflare의 정적 사이트 서비스라고 하면 보통 Pages를 떠올립니다. 그래서 다음 명령으로 프로젝트를 만들려고 했습니다.

```plaintext
npx wrangler pages project create aijadonglog --production-branch main
```

결과는 실패였는데, 더 큰 문제는 실패하면서 **프로젝트 파일이 바뀌어 있었다**는 점입니다. 확인해 보니 이런 변화가 생겨 있었습니다.

- `package.json`에 `@astrojs/cloudflare`, `cf` 패키지가 새로 추가됨
- `astro.config.mjs`에 `adapter: cloudflare()`가 추가됨
- `cloudflare.config.ts` 파일이 새로 생김

경고 메시지를 읽어 보니, 2026년 12월 기준 Pages는 Workers로 통합되는 중이라 `wrangler pages` 명령이 새 CLI(`cf`)로 작업을 넘기려다 실패한 것이었습니다. 문제는 그 과정에서 서버 렌더링용 설정을 프로젝트에 넣어 버린 것입니다. 이 블로그는 서버가 필요 없는 정적 사이트라서, 이 설정이 들어가자 빌드 결과물이 엉뚱한 폴더로 나가기 시작했습니다.

되돌린 방법은 단순했습니다.

```plaintext
npm uninstall @astrojs/cloudflare cf
rm cloudflare.config.ts
rm -rf .cloudflare
```

그리고 `astro.config.mjs`에서 `adapter` 줄을 지웠습니다.

교훈은 **실패한 명령도 파일을 바꿀 수 있다**는 것입니다. 배포 명령이 실패하면 다시 실행하기 전에 `package.json`과 설정 파일이 그대로인지 먼저 확인하는 습관을 들였습니다.

## 막힌 곳 3. 배포는 성공했는데 사이트가 비어 있음

Pages 대신 Workers의 정적 자산 기능으로 올리기로 했습니다. 프로젝트 맨 위에 `wrangler.jsonc` 파일을 하나 만들면 됩니다.

```json
{
	"name": "aijadonglog",
	"compatibility_date": "2026-12-01",
	"assets": {
		"directory": "./dist",
		"html_handling": "auto-trailing-slash",
		"not_found_handling": "404-page"
	}
}
```

`npx wrangler deploy`를 실행하자 “Deployed”가 뜨고 주소도 나왔습니다. 그런데 출력을 자세히 보니 이런 줄이 있었습니다.

```plaintext
✨ Read 0 files from the assets directory
```

**올린 파일이 0개**였습니다. 막힌 곳 2에서 들어온 어댑터 때문에 빌드 결과가 `dist`가 아니라 다른 폴더로 나가고 있었고, `dist`는 비어 있었던 것입니다. 어댑터를 지우고 다시 빌드하자 `dist`에 페이지가 생겼고, 다시 배포하니 `Uploaded 19 files`로 바뀌었습니다.

하나 더 있었습니다. 다시 배포한 직후 `/blog/` 주소만 404가 나왔습니다. 파일은 분명히 올라가 있었는데, 처음 빈 배포 때의 404 응답이 잠깐 남아 있었던 것으로 보입니다. 10초쯤 뒤 다시 열자 정상으로 나왔습니다.

## 배포 후 확인한 목록

배포 메시지만 믿지 않고, 공개 주소에서 페이지마다 응답 코드를 확인했습니다.

| 주소 | 결과 |
| --- | --- |
| `/` | 200 |
| `/blog/` | 200 (처음엔 404, 잠시 뒤 정상) |
| `/about/`, `/privacy/`, `/contact/` | 200 |
| `/robots.txt`, `/sitemap-index.xml`, `/ads.txt` | 200 |
| 없는 주소 | 404, 직접 만든 안내 페이지 표시 |

명령 한 줄로 확인할 수 있습니다.

```plaintext
curl -s -o /dev/null -w "%{http_code}\n" https://내주소/blog/
```

## 정리

| 막힌 곳 | 원인 | 해결 |
| --- | --- | --- |
| 로그인 시간 초과 | 승인 대기 2분, AI 도구의 격리 환경 | 먼저 로그인 후 터미널 앱에서 실행 |
| Pages 명령 | 새 CLI로 넘기면서 어댑터 자동 설치 | 패키지·설정 되돌리고 Workers 정적 자산 사용 |
| 빈 배포 | 어댑터 때문에 `dist`가 비어 있음 | 어댑터 제거 후 다시 빌드, 업로드 파일 수 확인 |

AI 코딩 도구 덕분에 사이트를 만드는 시간은 크게 줄었지만, 배포처럼 외부 서비스와 맞물리는 단계에서는 여전히 사람이 출력 메시지를 한 줄씩 읽어야 했습니다. 특히 “성공”이라는 말보다 **업로드된 파일 수**처럼 숫자로 나오는 줄을 확인하는 것이 가장 도움이 됐습니다.

**이어서 해보기**  
[실행 환경이 바뀌었는지 확인하기](/blog/no-node-build-portable-node/)
