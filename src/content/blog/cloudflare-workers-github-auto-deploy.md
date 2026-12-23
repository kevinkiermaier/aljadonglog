---
title: "Astro 블로그 로컬 Wrangler 배포에서 GitHub 자동 배포로 갈아타는 구조와 체크포인트"
description: "npx wrangler deploy로 손수 올리던 Astro 블로그를 Cloudflare Workers의 GitHub 연동(Builds)으로 옮기는 구조를 정리했습니다. wrangler.jsonc 설정, 빌드·배포 명령, 브랜치 설정에서 자주 막히는 체크포인트 8가지와 배포 후 확인 방법까지 담았습니다."
pubDate: 2026-12-16
category: "블로그 자동화"
tags: ["Cloudflare Workers", "GitHub 자동 배포", "Astro", "Wrangler", "블로그 자동화"]
draft: false
order: 4
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>자동 배포의 경계를 정하기</strong><p>실제 서비스와 분리한 미리보기에서 제목 한 줄만 수정합니다. 커밋과 빌드 로그, 미리보기 제목을 차례로 맞춰 보세요.</p><p class="check">각 단계가 같은 변경을 가리킬 때만 운영 배포 대상으로 판단합니다.</p></aside>

이 블로그는 Astro로 만든 정적 사이트를 Cloudflare Workers의 정적 자산 기능으로 올립니다. 처음에는 제 컴퓨터에서 `npx wrangler deploy`를 직접 실행해 배포했습니다. 글이 3편일 때는 그걸로 충분했습니다. 문제는 글을 쓰는 일과 배포하는 일이 분리되어 있다는 점이었습니다.

이 글은 수동 배포에서 GitHub 연동 자동 배포로 옮길 때의 구조와, 공식 문서를 읽으면서 정리한 체크포인트입니다. 배포 자체에서 막혔던 기록은 [Astro 블로그를 Cloudflare에 올리다 막힌 3곳](/blog/astro-cloudflare-deploy-3-blocks/)에 따로 있습니다. 그 글의 마지막 상태(로컬 `wrangler deploy` 성공)에서 이어지는 내용입니다.

## 수동 배포가 불편해지는 지점

| 지점 | 실제로 생기는 일 |
| --- | --- |
| 명령 두 번 | `npm run build` 후 `npx wrangler deploy`를 따로 실행 |
| 실행 위치 의존 | AI 도구의 격리된 실행 환경에서는 `wrangler login` 승인이 전달되지 않아 터미널에서 따로 로그인 |
| 확인도 수동 | 배포 후 `curl`로 페이지별 응답 코드를 하나씩 확인 |
| 기록 없음 | 언제 무엇이 올라갔는지 Cloudflare 대시보드를 열어야 확인 |

특히 세 번째가 번거롭습니다. 배포 메시지가 "Deployed"라고 해도 실제로 올라간 파일이 0개였던 적이 있어서, 저는 배포 후 반드시 업로드된 파일 수와 응답 코드를 확인합니다. 이 확인 절차를 없애는 것이 아니라 **한 번의 푸시 안에 넣는 것**이 자동 배포의 목적입니다.

## 바뀌는 구조

```
[내 컴퓨터] 글 작성 → git commit → git push (main)
        ↓
[GitHub 저장소]
        ↓  푸시 감지
[Cloudflare Workers Builds]
   ① 빌드 명령 실행: npm run build   (Astro → dist/)
   ② 배포 명령 실행: npx wrangler deploy
        ↓
[Workers 정적 자산] 새 버전 → 활성 배포로 승격
```

사람이 하는 일은 `git push` 한 번입니다. 빌드와 배포는 Cloudflare의 CI 컨테이너에서 실행되고, 결과는 Worker의 Deployments 탭에 빌드 기록으로 남습니다.

## 연결 절차

Cloudflare 공식 문서 기준 순서입니다.

1. 대시보드에서 Workers & Pages로 이동합니다.
2. 이미 있는 Worker를 선택하고 Settings → Builds로 갑니다.
3. Connect를 눌러 GitHub 계정을 연결하고 저장소를 고릅니다.
4. 빌드 설정을 입력합니다. Build command `npm run build`, Deploy command `npx wrangler deploy`(기본값), Root directory는 저장소 최상위면 비워 둡니다.
5. 저장한 뒤 저장소에 커밋을 하나 푸시하면 빌드가 시작됩니다.

새 Worker를 만드는 경우에는 Create application에서 GitHub를 선택하고 저장소를 고르면 설정 파일이 없을 때 프레임워크를 감지해 설정 PR을 만들어 주는 기능(autoconfig)도 있습니다. 다만 이 블로그는 이미 `wrangler.jsonc`가 있으므로 기존 Worker에 연결하는 쪽을 따랐습니다.

## 설정 파일은 그대로 쓴다

중요한 점은 **Workers Builds 설정과 Worker 런타임 설정이 저장되는 곳이 다르다**는 것입니다. 공식 문서는 이렇게 구분합니다.

| 구분 | 저장 위치 |
| --- | --- |
| 저장소 연결, 브랜치, 빌드·배포 명령, 빌드 변수 | Cloudflare 대시보드(Settings → Builds) |
| Worker 이름, 진입점, 호환 날짜, 바인딩, 라우트, 정적 자산 | 저장소의 `wrangler.jsonc` |

즉 `wrangler.jsonc`에 빌드 명령을 넣는다고 CI 빌드가 바뀌지 않습니다. 이 블로그의 `wrangler.jsonc`는 배포 대상만 정의합니다.

```jsonc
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

`package.json`에는 스크립트를 이렇게 두었습니다.

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "deploy": "wrangler deploy"
  }
}
```

빌드 명령을 `npm run build`, 배포 명령을 `npx wrangler deploy`로 두면 로컬에서 하던 두 명령이 그대로 CI에서 실행됩니다. 로컬과 CI의 차이를 줄이는 것이 요령입니다.

## 자주 막히는 체크포인트 8가지

### 1. Worker 이름과 `wrangler.jsonc`의 `name` 불일치

공식 문서가 경고로 따로 적어 둔 항목입니다. 대시보드에 등록된 Worker 이름과 설정 파일의 `name`이 다르면 빌드가 실패합니다. 기존 프로젝트 이름을 바꿨다면 이 둘을 먼저 맞추십시오.

### 2. 빌드 명령이 두 번 실행됨

`wrangler.jsonc`에 `build.command`가 있고 대시보드 Build command에도 `npm run build`가 있으면 빌드가 두 번 돌 수 있습니다. 공식 문서는 Workers Builds가 `build.command`를 CI 빌드 명령으로 쓰지 않는다고 설명합니다. 다만 `wrangler deploy` 자체가 `build.command`를 실행하므로, 둘 다 설정되어 있으면 시간이 두 배로 듭니다. 정적 사이트라면 `build.command`를 두지 않는 편이 단순합니다.

### 3. 출력 디렉터리가 비어 있음

가장 조용한 실패입니다. 빌드는 성공, 배포도 성공인데 사이트가 비어 있습니다. 원인은 대부분 `assets.directory`와 실제 빌드 산출물 경로의 불일치입니다. Astro는 기본으로 `dist/`에 결과를 냅니다. 예전에 서버 어댑터(`@astrojs/cloudflare`)를 설치한 적이 있다면 산출물 경로가 달라질 수 있으니, 배포 로그에서 `Read 0 files`가 보이면 먼저 이 경로를 확인하십시오.

### 4. Node 버전

Astro 7은 Node 버전에 민감합니다. 로컬은 Node 25였고, CI 기본 이미지의 버전이 다르면 빌드 단계에서만 실패할 수 있습니다. 빌드 로그 첫 줄의 Node 버전을 확인하고, 필요하면 Build variables에 버전을 지정합니다. 메모리 부족으로 죽는 경우에는 `NODE_OPTIONS`를 `--max-old-space-size=4096`으로 두는 방법이 문서에 안내되어 있습니다.

### 5. 빌드 변수와 런타임 변수 혼동

Builds의 환경 변수는 빌드·배포 명령 안에서만 보입니다. Worker가 실행될 때 쓰는 값은 `wrangler.jsonc`의 `vars`나 Settings → Variables and Secrets에 따로 넣어야 합니다. 빌드 때 넣은 값이 사이트에 안 보인다고 헤매는 경우가 여기서 나옵니다.

### 6. 브랜치 설정

기본값은 저장소의 기본 브랜치(보통 `main`)입니다. 이 브랜치에 푸시가 들어오면 빌드 후 배포까지 실행됩니다. 다른 브랜치에 푸시하면 미리보기 빌드가 돌고, 기본 명령은 `npx wrangler preview`입니다. 미리보기를 켜면 미리보기 전용 변수·바인딩을 따로 설정해야 하고, 문서에 따르면 기존 방식을 새 미리보기 모델로 전환하는 것은 **되돌릴 수 없습니다.** 글이 목적인 블로그라면 미리보기는 꺼 두고 `main`만 쓰는 편이 관리가 쉽습니다.

### 7. 빌드 한도

| 항목 | 무료 | 유료 |
| --- | --- | --- |
| 빌드 시간 | 월 3,000분 | 월 6,000분, 이후 분당 $0.005 |
| 동시 빌드 | 1 | 6 |
| 빌드 제한 시간 | 20분 | 20분 |
| 로그 보존 | 90일 | 90일 |

Astro 빌드가 1~2분이라면 하루 몇 번 푸시해도 무료 한도 안에 넉넉히 들어갑니다. 다만 동시 빌드가 1개라서, 푸시를 연달아 하면 뒤 빌드가 대기합니다.

### 8. 배포 직후의 404 잔상

수동 배포 때 겪은 일이 그대로 재현됩니다. 배포 직후 `/blog/`만 404가 나오고 10초쯤 뒤 정상이 된 적이 있습니다. 새 버전이 활성화되는 사이에 이전 응답이 잠깐 남는 것으로 보입니다. 자동화에서 배포 직후 바로 확인하면 실패로 오판할 수 있으니, 확인은 30초 뒤에 하도록 확인 스크립트에 넣는 편이 좋습니다.

## 배포 후 확인

빌드 성공 표시만 믿지 않고, 주요 주소의 응답 코드를 확인합니다.

```bash
for p in / /blog/ /about/ /privacy/ /contact/ /robots.txt /sitemap-index.xml /ads.txt; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "https://jadonglog.com${p}")
  echo "$code $p"
done
```

정상이라면 모두 200, 없는 주소는 404가 나와야 합니다. 이 확인을 GitHub Actions에 넣으면 푸시 한 번으로 배포와 점검이 함께 끝납니다.

## 정리

| 항목 | 수동 배포 | GitHub 연동 |
| --- | --- | --- |
| 실행 | 내 컴퓨터에서 명령 2개 | `git push` 1회 |
| 로그인 | 로컬 세션에 의존 | Cloudflare가 자체 토큰 사용 |
| 기록 | 없음 | 빌드 기록 90일 보존 |
| 실패 시 | 명령이 실패하면 올릴 것이 없음 | 빌드 실패 시 새 버전은 승격되지 않고 이전 배포 유지 |
| 확인 | 직접 curl | 같은 스크립트를 CI에 넣을 수 있음 |

자동 배포로 옮기면 줄어드는 것은 배포 시간 자체보다 **배포를 미루는 습관**입니다. 명령 두 개를 기억할 필요가 없어지면 오타 하나 고치는 일도 그냥 푸시하게 됩니다. 반대로 늘어나는 것은 빌드 로그를 읽는 일입니다. 그래서 체크포인트를 표로 정리해 두고, 빌드가 실패하면 위에서부터 하나씩 확인하려고 합니다.

## 참고한 공식 문서

- Cloudflare Workers Builds: <https://developers.cloudflare.com/workers/ci-cd/builds/>
- 빌드 설정: <https://developers.cloudflare.com/workers/ci-cd/builds/configuration/>
- 브랜치·미리보기: <https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/>
- 빌드 한도: <https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/>
- 모두 2026년 12월 16일 확인.

**이어서 해보기**  
[자동 배포가 멈춘 지점 찾기](/blog/github-actions-workflow-not-committed/)
