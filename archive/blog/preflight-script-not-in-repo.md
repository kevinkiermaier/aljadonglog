---
title: "발행 전 점검 스크립트가 저장소에 없는 상태: 글에만 적어 둔 코드를 다시 꺼내며"
description: "발행 전 점검 코드는 12월 17일 글 본문에만 있고 저장소에는 preflight.py 파일이 없습니다. 12월 19일 발행 때 그 코드를 다시 꺼내 글 18편에 돌려 나온 지적 4건과, 새 글 생성 스크립트 new_post.py도 아직 커밋하지 않은 상태를 정리했습니다."
pubDate: 2026-12-19
category: "실패·보류 기록"
tags: ["파이썬", "발행 점검", "미커밋", "보류", "실패 기록"]
draft: false
order: 22
---

<aside class="reader-note"><small>직접 해보기 · 연습 예시</small><strong>내 컴퓨터에만 있는 도구 찾기</strong><p>빈 작업 폴더에 프로젝트 사본을 준비하고 문서에 적힌 검사 명령만 실행합니다.</p><p class="check">기존 경로에서만 동작한다면 누락된 파일명과 필요한 실행 환경부터 사용 설명에 적습니다.</p></aside>

오늘 발행 전 점검을 돌리려고 `scripts/` 폴더를 열었는데 `preflight.py`가 없었습니다. 12월 17일 [발행 전 마크다운 점검 스크립트](/blog/python-publish-checklist-script/)에 코드를 적어 두기는 했습니다. 그런데 그 코드는 블로그 글 본문 안에만 있고, 저장소의 파일로는 만들어 두지 않았습니다.

이 글은 그 상태를 12월 19일 오전에 다시 확인한 기록입니다. 실패했다기보다, 도구를 글에만 남겨 두고 저장소에 넣지 않은 채 나흘을 보낸 이야기라서 "보류 기록"으로 분류했습니다.

## 저장소에 없는 도구: 오늘 확인한 상태

```bash
$ ls scripts/
new_post.py

$ git ls-files scripts .github
(아무것도 출력되지 않음)

$ git status --short
?? .github/
?? scripts/
```

`src/content/blog/`의 글 파일은 git이 추적하지만, `scripts/`와 `.github/`는 통째로 추적 대상 밖입니다. 추적 중인 파일 47개 안에 두 폴더는 하나도 없습니다. `new_post.py`는 12월 18일에 만든 [새 글 생성 스크립트](/blog/new-post-frontmatter-generator/)이고, `.github/`에는 [커밋을 보류한](/blog/github-actions-workflow-not-committed/) 배포 워크플로 파일이 들어 있습니다.

## 그래서 오늘 한 일: 글에서 코드를 다시 꺼내 임시 파일로

점검 코드를 [점검 스크립트 글](/blog/python-publish-checklist-script/)의 코드 블록에서 그대로 복사해 임시 파일로 저장하고 돌렸습니다. 결과는 이렇게 나왔습니다.

```
adsense-before-ad-code                                 3066   6  OK
adsense-low-value-content-checklist                    3135   6  OK
adsense-revenue-reverse-calculator                     4557   9  OK
ai-draft-tells-six-patterns                            2234   4  OK
ai-prompt-context-four-inputs                          1905   4  1건
    - 금지 표현: 뿐만 아니라
astro-cloudflare-deploy-3-blocks                       2125   4  1건
    - 설명 75자 (권장 80~160자)
claude-vs-codex-blog-workflow                          3991   8  OK
cloudflare-workers-github-auto-deploy                  3213   6  1건
    - 설명 170자 (권장 80~160자)
daily-five-posts-preflight-checks                      2983   6  OK
github-actions-workflow-not-committed                  2024   4  OK
gsc-sitemap-first-indexing                             4109   8  OK
make-vs-n8n-vs-python-automation                       3055   6  OK
naver-adpost-hold-5-blogs                              1424   3  1건
    - 설명 67자 (권장 80~160자)
naver-upload-kit-python                                1554   3  OK
new-post-frontmatter-generator                         1478   3  OK
no-node-build-portable-node                            2380   5  OK
post-deploy-http-check-script                          1425   3  OK
python-publish-checklist-script                        1938   4  OK
글 18편 · 문제 없음 14편 · 지적 4건
```

12월 17일에 12편으로 돌렸을 때와 건수는 4건으로 같지만 내용은 조금 다릅니다. 설명 길이 3건(astro-cloudflare-deploy-3-blocks 75자, cloudflare-workers-github-auto-deploy 170자, naver-adpost-hold-5-blogs 67자)은 그때와 같은 글이 그대로 걸립니다. 네 번째는 달라졌습니다. 12월 17일에는 아직 쓰지 않은 글을 가리키는 끊긴 링크 1건이었는데, 그 글이 발행되면서 사라졌고, 대신 12월 18일 글 ai-prompt-context-four-inputs에서 금지 표현 1건이 새로 걸렸습니다.

설명 3건은 이미 발행된 글이라 [점검 스크립트 글](/blog/python-publish-checklist-script/)에서 "색인에서 어떤 문구로 보이는지 확인하고 고칠지 정한다"고 적어 둔 그대로 보류 중입니다. `뿐만 아니라` 1건은 문장이 그 단어 자체를 인용한 자리라("5편 중 한두 편에는 여전히 ...가 남아 있습니다") 지우면 뜻이 어색해집니다. 다만 검사기는 인용인지 사용인지 구분하지 못하므로, 이런 문장은 `<!-- preflight: skip banned -->` 주석처럼 파일에 예외를 남기거나 문장을 바꾸는 쪽으로 정리해야 합니다. 아직 정하지 않았습니다.

## 코드가 글에만 있으면 생기는 일

| 문제 | 오늘 실제로 생긴 일 |
| --- | --- |
| 실행할 파일이 없다 | 글의 코드 블록을 복사해 임시 파일로 만들어야 했다 |
| 복사본이 원본과 달라질 수 있다 | 줄바꿈·들여쓰기가 깨지면 다른 검사를 돌려 놓고 통과라고 믿게 된다 |
| 버전이 하나가 아니다 | 글의 코드와 다음에 고칠 코드가 따로 돈다 |
| 자동 실행에 못 붙인다 | 종료 코드 1로 배포를 멈추게 하려면 실행할 파일이 저장소에 있어야 한다 |
| 새 글 생성 스크립트도 같은 상태 | `new_post.py`는 오늘 5편의 뼈대를 만드는 데 처음 썼지만 아직 untracked |

네 번째가 가장 아깝습니다. 점검 스크립트는 지적이 있으면 종료 코드 1로 끝나도록 만들어 두었는데, 파일이 없으니 배포 전 명령에 연결할 수 없습니다. 그래서 오늘도 사람이 출력을 눈으로 읽고 "4건은 알고 있던 것"이라고 판단한 뒤 배포했습니다.

## 왜 커밋하지 않았나

새 글 생성 스크립트는 12월 18일 글 끝에 "한 번 더 손으로 발행해 보고 나서 넣는 편이 낫다"고 적어 두었습니다. 오늘 `new_post.py`로 5편을 만들었으니 그 조건은 채웠습니다. 그런데도 오늘 발행 커밋에는 새 글 5편만 넣고 `scripts/`와 `.github/`는 손대지 않았습니다.

이유는 둘입니다. 첫째, `.github/workflows/deploy.yml`이 아직 추적되지 않은 상태라 `scripts/`만 따로 커밋할지, 두 폴더를 한 번에 올릴지 정하지 않았습니다. 둘째, 지적 4건을 고칠지 정하지 않은 채 도구만 저장소에 올리면, 다음 발행부터는 "지적 4건이 있는 상태"가 공식 기록처럼 남습니다. 그 결정을 먼저 하는 편이 낫다고 봤습니다.

## 지금 상태와 다음 조건

- `scripts/preflight.py`: 저장소에 없음. 점검 코드는 블로그 글 본문에만 있고, 오늘은 임시 파일로 실행했습니다.
- `scripts/new_post.py`: 파일은 있지만 untracked. 오늘 처음 실제 발행에 썼습니다.
- `.github/workflows/deploy.yml`: untracked 보류. 저장소 시크릿을 확인할 수 없어 커밋하지 않았습니다.
- 지적 4건: 12월 17일과 같은 상태로 남아 있습니다.

다음 발행 전에 할 일은 세 가지입니다. 점검 스크립트를 `scripts/preflight.py` 파일로 만들어 `new_post.py`와 함께 커밋하고, 배포 전에 돌려 종료 코드가 1이면 멈추게 하고, 지적 4건을 고칠지 예외로 남길지 정하는 것입니다. 이 세 가지가 끝나면 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)와 이어서 "발행 전 점검 → 빌드 → 배포 → 배포 후 확인"이 저장소 안의 파일만으로 돌아갑니다.

**이어서 해보기**  
[발행 체크리스트의 최소 테스트](/blog/python-publish-checklist-script/)
