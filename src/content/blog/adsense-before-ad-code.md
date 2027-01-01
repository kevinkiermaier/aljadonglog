---
title: "애드센스 신청 전 점검 가이드: ads.txt·소유권 태그·개인정보처리방침·광고 자리와 '가치 없는 콘텐츠' 기준"
description: "애드센스 신청 전에 사이트에서 확인할 ads.txt 형식, 소유권 확인 meta 태그와의 차이, 개인정보처리방침 필수 고지, robots.txt, 광고를 넣지 말아야 할 화면, 그리고 '가치가 별로 없는 콘텐츠' 판정을 피하는 글 구조를 공식 문서 기준으로 정리했습니다. 기본 항목을 확인하는 파이썬 예제도 싣습니다."
pubDate: 2026-12-17
updated: 2027-01-01
category: "블로그 자동화"
tags: ["애드센스", "ads.txt", "개인정보처리방침", "콘텐츠 품질", "파이썬"]
draft: false
order: 9
---

애드센스 신청 방법을 검색하면 대개 "코드를 붙이고 검토 요청을 누른다"로 끝납니다. 그런데 신청 전에 사이트에서 챙길 것이 따로 있고, 심사에서 가장 많이 보는 것은 결국 글입니다. 이 글은 **광고 코드를 넣기 전에** 확인할 기술 항목과 콘텐츠 기준을 한곳에 모은 안내서입니다.

근거는 2027년 1월 1일에 다시 연 애드센스 고객센터와 Google 게시자 정책 문서입니다. 예전에 따로 썼던 "빈 ads.txt와 소유권 확인 구분"과 "AI가 쓴 초안 점검 방법" 글을 이 글로 합쳤습니다. 먼저 분명히 해 둘 것은, 아래 항목을 모두 갖춰도 **승인을 보장하지 않는다**는 점입니다. 승인 여부는 Google이 사이트 전체를 보고 판단합니다.

## 1. 자격 요건에 없는 것부터 알아 두기

[애드센스 자격 요건 문서](https://support.google.com/adsense/answer/9724)에는 정책을 지키는 자체 콘텐츠, 만 19세 이상, 사이트 HTML에 접근할 수 있을 것 등이 적혀 있습니다. **최소 도메인 나이나 최소 글 수는 적혀 있지 않습니다.** "30편 이상", "3개월 이상" 같은 기준은 경험담이지 공식 조건이 아닙니다. 글 수를 채우려고 비슷한 글을 늘리는 것은 오히려 아래 5번의 기준에 걸릴 위험이 있습니다.

## 2. ads.txt: 있어도 비어 있으면 없는 것과 같다

ads.txt는 "이 사이트의 광고 인벤토리를 누가 판매할 수 있는지" 밝히는 파일입니다. 형식은 한 줄입니다.

```text
google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0
```

`pub-` 뒤의 16자리가 내 게시자 ID입니다. 계정 화면의 ads.txt 스니펫에서 복사하는 것이 가장 정확합니다. 파일은 사이트 루트(`https://내주소/ads.txt`)에서 열려야 합니다. [애드센스 ads.txt 안내](https://support.google.com/adsense/answer/7532444)는 변경이 반영되기까지 며칠, 광고 요청이 적은 사이트는 최대 한 달이 걸릴 수 있다고 적고 있습니다.

자주 생기는 실수는 **빈 파일**입니다. 사이트를 만들 때 자리만 만들어 둔 0바이트 ads.txt는 주소를 열면 200으로 열리지만 내용이 없습니다. 파일 목록만 보면 "있다"고 넘기기 쉽습니다. 게시자 ID를 모르는 상태에서 아무 번호나 넣으면 검증에 실패하므로, ID를 확인한 뒤 한 줄을 채웁니다.

## 3. 소유권 확인 meta 태그와 ads.txt는 다른 일을 한다

사이트를 애드센스에 추가할 때 소유권 확인 방법으로 `<head>`에 넣는 meta 태그를 고를 수 있습니다([사이트 추가 안내](https://support.google.com/adsense/answer/12169212)).

```html
<meta name="google-adsense-account" content="ca-pub-0000000000000000">
```

이 태그는 "이 사이트가 내 것"이라는 확인이고, 광고를 표시하는 코드가 아닙니다. ads.txt는 판매 권한 선언입니다. 둘은 역할이 다르지만 **같은 게시자 ID**를 써야 합니다. 한쪽만 바꾸고 다른 쪽을 그대로 두는 실수를 막으려면 두 값을 나란히 비교해 보는 편이 좋습니다.

## 4. 개인정보처리방침에 들어가야 할 세 가지

[애드센스 필수 콘텐츠 문서](https://support.google.com/adsense/answer/1348695)가 요구하는 내용을 요약하면 세 가지입니다.

1. Google을 포함한 제3자 공급업체가 쿠키를 사용해 사용자의 이전 방문 기록을 바탕으로 광고를 게재한다는 사실
2. Google의 광고 쿠키 사용으로 Google과 파트너가 이 사이트나 다른 사이트 방문 기록을 바탕으로 광고를 게재할 수 있다는 사실
3. 사용자가 Google 광고 설정에서 맞춤 광고를 끌 수 있고, aboutads.info에서 제3자 공급업체의 맞춤 광고 쿠키를 거부할 수 있다는 안내

문서는 법이 나라마다 달라 구체적인 문구를 제공할 수 없다고 밝히고, 광고를 게재하면 적어 둔 방침을 지켜야 한다고 적습니다. 문의 메일을 받는다면 그때 받는 이메일 주소를 어떻게 쓰는지도 함께 적어 두는 것이 좋습니다. EU 지역 사용자에게 광고를 게재하려면 Google 인증 동의 관리 플랫폼(CMP)이 필요하다는 점도 광고 코드를 넣는 시점에 확인해야 합니다.

## 5. '가치가 별로 없는 콘텐츠'는 분량이 아니라 대체 가능성의 문제다

[Google 게시자 정책](https://support.google.com/publisherpolicies/answer/10502938)은 게시자 콘텐츠가 없거나 가치가 별로 없는 화면, 미완성 화면, 탐색 목적의 화면, 부가 가치 없이 다른 콘텐츠를 복사한 화면에 광고를 금지합니다. [검색 스팸 정책](https://developers.google.com/search/docs/essentials/spam-policies)의 대규모 콘텐츠 악용(scaled content abuse)은 **만드는 방법과 관계없이** 사용자에게 도움이 되지 않는 페이지를 대량으로 만드는 것을 문제로 봅니다.

AI로 원고를 만들면 아래 세 가지가 따라오기 쉽습니다.

| 패턴 | 어떻게 보이나 | 고치는 방향 |
| --- | --- | --- |
| 검색 결과를 다시 정리한 글 | 원문에 없는 정보가 하나도 없다 | 직접 실행한 결과, 실패 원인, 환경 정보를 넣는다 |
| 숫자도 환경도 없는 일반론 | 어디서나 볼 수 있는 문장 | 버전, 날짜, 입력과 출력처럼 확인할 수 있는 값을 쓴다 |
| 같은 틀로 찍어 낸 짧은 글 | 제목 문형·소제목·길이가 거의 같다 | 비슷한 글은 하나로 합치고 예전 주소는 새 글로 연결한다 |
| 운영 일지·자기 사이트 통계 | 글 수, 발행 시각, 내부 점검 결과 | 비공개 기록으로 돌리고 독자가 따라 할 방법만 남긴다 |

마지막 줄은 이 블로그가 직접 고친 부분입니다. 운영하면서 자기 사이트의 글 수, 소제목 수, 발행 시각을 세어 올린 글이 많았는데, 독자가 가져갈 것이 적었습니다. 그래서 그런 글들을 주제별 안내서로 합치고 예전 주소는 합친 글로 연결했습니다.

## 6. 광고를 넣지 말아야 할 화면

| 페이지 | 광고 | 이유 |
| --- | --- | --- |
| 본문이 있는 글 | 넣을 수 있다 | 게시자 콘텐츠가 있는 화면 |
| 홈·목록·카테고리 | 조건부 | 목록만 있으면 가치가 낮게 보일 수 있다 |
| 소개·문의·개인정보처리방침 | 넣지 않는다 | 안내·탐색 목적 화면 |
| 404 페이지 | 넣지 않는다 | 게시자 콘텐츠가 없는 화면 |

콘텐츠를 가리거나 밀어내는 배치, 실수로 누르게 만드는 배치도 금지됩니다. 휴대폰에서 본문을 덮는 광고는 특히 조심해야 합니다.

## 7. 기본 항목을 한 번에 확인하는 스크립트

ads.txt 형식, meta 태그와 ID 일치, robots.txt 전체 차단, 개인정보처리방침 고지, 소개·문의 페이지를 확인합니다. 광고 코드나 계정 설정은 건드리지 않습니다.

```python
#!/usr/bin/env python3
"""애드센스 신청 전 사이트 기본 항목 점검 (광고 코드·계정 설정은 건드리지 않는다).
사용법: python3 adsense_ready.py https://내주소
"""
import re
import sys
import urllib.error
import urllib.request

BASE = sys.argv[1].rstrip("/")


def get(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "adsense-ready-check/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            return res.status, res.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as err:
        return err.code, ""


results = []
status, ads = get("/ads.txt")
line = re.search(r"^google\.com, (pub-\d{16}), DIRECT, f08c47fec0942fa0\s*$", ads, re.M)
results.append(("ads.txt 게시자 줄", status == 200 and bool(line),
                f"{status}, {len(ads.encode())}바이트" + ("" if line else ", 형식에 맞는 줄 없음")))

_, home = get("/")
meta = re.search(r'name="google-adsense-account" content="ca-(pub-\d{16})"', home)
same = bool(meta and line and meta.group(1) == line.group(1))
results.append(("소유권 meta 태그", bool(meta), meta.group(1) if meta else "없음"))
results.append(("meta와 ads.txt ID 일치", same, "일치" if same else "불일치 또는 한쪽 없음"))

_, robots = get("/robots.txt")
blocked = re.search(r"^Disallow:\s*/\s*$", robots, re.M)
results.append(("robots.txt 전체 차단 없음", not blocked, "Disallow: / 발견" if blocked else "허용"))

_, privacy = get("/privacy/")
need = {"쿠키": "쿠키", "adssettings.google.com": "광고 설정 링크", "aboutads.info": "aboutads.info"}
lack = [label for word, label in need.items() if word not in privacy]
results.append(("개인정보처리방침 광고 고지", not lack, "빠짐: " + ", ".join(lack) if lack else "세 항목 있음"))

for path in ("/about/", "/contact/"):
    code, _ = get(path)
    results.append((f"{path} 페이지", code == 200, str(code)))

for name, ok, detail in results:
    print(f"[{'통과' if ok else '확인'}] {name}: {detail}")
sys.exit(0 if all(ok for _, ok, _ in results) else 1)
```

로컬에 가상 사이트를 띄우고 흔한 실수 세 가지를 심었습니다. ads.txt는 0바이트, robots.txt는 제작 중에 넣은 `Disallow: /`, 개인정보처리방침에는 aboutads.info 안내가 빠졌습니다.

```text
$ python3 adsense_ready.py http://127.0.0.1:8766
[확인] ads.txt 게시자 줄: 200, 0바이트, 형식에 맞는 줄 없음
[통과] 소유권 meta 태그: pub-1234567890123456
[확인] meta와 ads.txt ID 일치: 불일치 또는 한쪽 없음
[확인] robots.txt 전체 차단 없음: Disallow: / 발견
[확인] 개인정보처리방침 광고 고지: 빠짐: aboutads.info
[통과] /about/ 페이지: 200
[통과] /contact/ 페이지: 200
```

ads.txt에 meta 태그와 같은 ID로 한 줄을 넣고, robots.txt를 `Allow: /`로 바꾸고, 방침에 aboutads.info 링크를 추가한 뒤 다시 실행했습니다. 종료 코드는 0이었습니다.

```text
[통과] ads.txt 게시자 줄: 200, 59바이트
[통과] 소유권 meta 태그: pub-1234567890123456
[통과] meta와 ads.txt ID 일치: 일치
[통과] robots.txt 전체 차단 없음: 허용
[통과] 개인정보처리방침 광고 고지: 세 항목 있음
[통과] /about/ 페이지: 200
[통과] /contact/ 페이지: 200
```

![가상 사이트 점검 결과: 0바이트 ads.txt, ID 불일치, robots.txt 전체 차단, aboutads.info 누락을 고친 뒤 모든 항목 통과](/examples/guides/adsense-ready.svg)

`Disallow: /`는 사이트를 만드는 동안 검색 노출을 막으려고 넣었다가 그대로 남는 경우가 많습니다. 이 한 줄이 남아 있으면 크롤러가 본문을 읽지 못합니다.

## 8. 신청 전 마지막으로 볼 글 점검표

스크립트가 볼 수 없는 부분입니다. 글 목록을 날짜순으로 펼쳐 놓고 봅니다.

- 첫 문단에 이 글만의 결과나 숫자, 환경 정보가 있는가
- 직접 실행하거나 확인한 과정과, 예시·가정이 구분되어 있는가
- 출처 링크와 확인 날짜가 있는가
- 사이트 주제에서 벗어난 글이 섞여 있지 않은가
- 같은 주제를 다룬 얇은 글이 여러 편 있지 않은가. 있다면 한 편으로 합칠 수 있는가
- 제목·소제목·분량이 모든 글에서 같은 틀이지 않은가
- 빈 카테고리, "준비 중" 페이지, 목록만 있는 페이지가 없는가
- 휴대폰 폭(360~390px)에서 메뉴와 표가 잘리지 않는가

## 정리

| 확인할 것 | 어디서 |
| --- | --- |
| ads.txt에 내 게시자 ID 한 줄 | `/ads.txt`를 직접 열어 본다 |
| 소유권 meta 태그와 ID 일치 | 홈 `<head>` |
| 개인정보처리방침 광고 고지 세 가지 | `/privacy/` |
| robots.txt 전체 차단 없음 | `/robots.txt` |
| 광고를 넣지 않을 화면 | 소개·문의·방침·404 |
| 글의 고유한 가치 | 사람이 목록을 펼쳐 본다 |

승인 뒤 월 목표 수익에서 필요한 방문자를 역산하는 방법은 [애드센스 역산 계산기](/blog/adsense-revenue-reverse-calculator/)에 있습니다. 다만 그 계산은 승인 뒤의 이야기이고, 승인 전에는 글의 가치를 높이는 편이 먼저입니다. 다른 플랫폼에서 보류를 겪고 점검한 기록은 [네이버 애드포스트 보류 후 점검한 항목](/blog/naver-adpost-hold-5-blogs/)에 있습니다.
