---
title: "GitHub Actions 배포 워크플로를 만들고도 커밋하지 않은 이유: 시크릿 없이 푸시하면 생기는 일"
description: "자동 배포용 deploy.yml을 작성해 두고 저장소에 올리지 않은 채 로컬 wrangler 배포를 계속 쓰고 있습니다. 시크릿이 없을 때 워크플로가 어디서 실패하는지, 실패 기록이 쌓이면 무엇이 불편해지는지, 나중에 붙이는 순서를 정리했습니다."
pubDate: 2026-12-18
category: "실패·보류 기록"
tags: ["GitHub Actions", "Cloudflare Workers", "배포", "시크릿", "보류"]
draft: false
order: 16
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>자동 배포가 멈춘 지점 찾기</strong><p>원격 저장소의 기본 브랜치에서 워크플로 파일과 마지막 커밋을 확인한 다음 실행 목록에서 같은 커밋을 찾습니다.</p><p class="check">실행 기록 자체가 없으면 트리거를, 실행 후 실패했다면 실패한 단계의 로그를 먼저 봅니다.</p></aside>

자동 배포를 붙이는 일은 [GitHub 자동 배포 구조](/blog/cloudflare-workers-github-auto-deploy/)에서 정리했습니다. 구조는 이해했고 워크플로 파일도 만들었습니다. 그런데 **그 파일을 저장소에 올리지 않았습니다.** 12월 17일과 18일 발행도 여전히 제 환경에서 빌드하고 `npx wrangler deploy`로 올렸습니다.

이 글은 그 결정의 기록입니다. 실패한 이야기가 아니라, 실패할 것이 뻔한 상태에서 붙이지 않기로 한 이야기라서 제목에 "보류"를 붙였습니다.

## 만든 파일

저장소 최상위 `.github/workflows/deploy.yml`에 이 내용을 만들어 두었습니다. 아직 git이 추적하지 않는 파일입니다.

```yaml
name: Deploy to Cloudflare Workers

on:
  push:
    branches: [main]
  workflow_dispatch:

concurrency:
  group: deploy-production
  cancel-in-progress: false

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .node-version
          cache: npm
      - run: npm ci
      - run: npm run build
      - run: npx wrangler deploy
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```

빌드 명령과 배포 명령은 지금 손으로 실행하는 것과 같습니다. `node-version-file`이 가리키는 `.node-version`에는 `24.22.1`이 들어 있고, `package.json`의 `engines`는 `>=22.23.4`입니다. 워크플로 자체는 특별한 것이 없습니다. 문제는 그 아래 세 줄입니다.

## 이 워크플로는 시크릿 두 개가 없으면 반드시 실패한다

`secrets.CLOUDFLARE_API_TOKEN`과 `secrets.CLOUDFLARE_ACCOUNT_ID`는 저장소에 등록해야 값이 들어갑니다. 등록하지 않으면 빈 문자열이 되고, `wrangler deploy`는 인증 단계에서 멈춥니다. 빌드까지는 성공하고 **마지막 단계만 실패**하는 형태라서, 로그를 열어 보기 전에는 빌드가 깨진 것처럼 보입니다.

그리고 `on: push: branches: [main]`이라서 이 워크플로는 **글을 발행할 때마다 실행됩니다.** 매일 5편을 올리는 루틴이면 매일 한 번씩 실패 기록이 쌓입니다. 실패한 실행은 저장소 첫 화면의 상태 표시에 남고, 나중에 진짜 실패가 생겼을 때 그것과 구분이 안 됩니다. 경고가 반복되면 사람은 경고를 안 읽게 됩니다.

## 시크릿을 등록하지 못한 이유

저장소 시크릿은 GitHub 웹에서 Settings → Secrets and variables → Actions에서 등록합니다. 저장소 관리 권한이 필요한 작업입니다. 이 작업 환경에서 저장소 시크릿 목록을 읽으려고 하자 권한이 없다는 응답이 돌아왔습니다.

```
failed to get secrets: HTTP 403: Resource not accessible by integration
```

목록을 못 읽는다는 것이 곧 등록도 못 한다는 뜻은 아니지만, **등록됐는지 확인할 수 없다**는 것은 확실합니다. 확인할 수 없는 값을 전제로 워크플로를 켜 두는 것은, 다음 발행이 실패하면 원인을 찾는 데 시간을 쓰겠다는 뜻입니다. 그 시간에 글을 쓰는 편이 낫다고 판단했습니다.

여기에 이름 문제가 하나 더 있습니다. 배포에 실제로 쓰는 토큰은 볼트에 `CLOUDFLARE_CI_TOKEN`이라는 이름으로 들어 있습니다. 워크플로는 저장소 시크릿 이름을 `CLOUDFLARE_API_TOKEN`으로 잡아 두었습니다. 같은 값이지만 이름이 다릅니다. 시크릿을 등록할 때 이 이름을 맞추거나 워크플로 쪽을 고쳐야 합니다.

## 대신 하고 있는 일

지금 발행 한 번은 이 순서로 끝납니다.

```bash
export PATH="/workspace/.cache/node-v24.22.1-linux-x64/bin:$PATH"
cd sites/aijadonglog
npx astro build
git add src/content/blog/*.md && git commit -m "..." && git push origin main
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_CI_TOKEN" npx wrangler deploy
```

대가는 세 가지입니다.

| 대가 | 실제로 생기는 일 |
| --- | --- |
| 환경 의존 | 실행 환경에 node가 없으면 빌드부터 막힌다 |
| 확인이 수동 | 배포 후 홈과 새 글 주소를 curl로 직접 확인한다 |
| 기록 없음 | Cloudflare 대시보드의 배포 이력을 열어야 언제 올라갔는지 안다 |

첫 번째는 실제로 한 번 발행을 멈춰 세웠습니다. 실행 환경에 node가 없어서 글 5편을 올리지 못할 뻔했고, 휴대용 node를 받아 해결했습니다. 그 과정은 [node가 없는 환경에서 글 5편 올리기](/blog/no-node-build-portable-node/)에 남겼습니다. 자동 배포를 붙이면 이 문제가 CI 컨테이너 안으로 넘어갑니다.

## 붙이는 순서

나중에 붙일 때는 이 순서로 하려고 합니다. 순서를 바꾸면 중간에 실패 기록만 남습니다.

1. Cloudflare에서 Workers 편집 권한만 가진 API 토큰을 만든다. 계정 전체 권한은 쓰지 않는다.
2. 계정 ID를 확인한다. 대시보드 주소나 Workers 화면에 나온다.
3. GitHub 저장소 Settings → Secrets and variables → Actions에 `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`를 등록한다.
4. 워크플로 파일을 커밋한다. 이때 `workflow_dispatch`가 있으므로 **푸시 말고 수동 실행으로 한 번 돌려 본다.**
5. 성공을 확인한 뒤 다음 발행부터 맡긴다.
6. 로컬 `wrangler deploy`는 비상용으로 남긴다. 자동 배포가 실패했을 때 그것만으로 사이트를 올릴 수 있어야 한다.

4번이 핵심입니다. `workflow_dispatch`를 넣어 둔 이유가 이것입니다. 푸시로 먼저 돌리면 실패했을 때 이미 배포는 됐는지 안 됐는지 애매한 상태가 됩니다. 수동 실행으로 먼저 성공을 보고 나서 자동 경로를 여는 편이 안전합니다.

## 지금 상태

- 워크플로 파일: 로컬에만 있음. 커밋하지 않음.
- 저장소 시크릿: 등록 여부를 확인할 수 없음.
- 발행 경로: 로컬 빌드 → git push → `wrangler deploy`.
- 남은 일: 시크릿 두 개를 등록하고, 수동 실행으로 한 번 성공시킨 뒤 워크플로를 커밋하는 것.

이 글을 쓴 시점에 오늘 5편은 로컬 배포로 이미 올라가 있습니다. 자동 배포가 없어도 발행은 됩니다. 다만 발행 한 번마다 제 환경이 살아 있어야 한다는 조건이 붙어 있고, 그 조건이 언제 깨질지 모르는 상태로 매일 5편을 올리고 있습니다. 다음에 시간이 날 때 3번부터 하려고 합니다.

**이어서 해보기**  
[자동 배포의 경계를 정하기](/blog/cloudflare-workers-github-auto-deploy/)
