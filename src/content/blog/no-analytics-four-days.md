---
title: "새 블로그 첫 달, 방문 통계 없이 확인할 것과 분석 도구 고르는 기준"
description: "새로 연 블로그에 방문 통계 도구가 없을 때 지금 확인할 수 있는 것과 없는 것, Cloudflare Web Analytics·Search Console·GA4 중 무엇을 붙일지 정하는 기준, Search Console 페이지 내보내기 CSV를 사이트맵과 비교하는 파이썬 예제를 정리했습니다."
pubDate: 2026-12-20
updated: 2027-01-01
category: "실패·보류 기록"
tags: ["방문 통계", "Search Console", "Cloudflare Web Analytics", "파이썬", "블로그 운영"]
draft: false
order: 27
---

새 블로그를 열면 글을 쓰고 배포하는 일이 먼저라서 방문 통계 도구는 "나중에"로 밀리기 쉽습니다. 이 블로그도 그랬습니다. 글을 꽤 올린 뒤에야 라이브 페이지를 열어 보니 분석 스크립트가 하나도 붙어 있지 않았습니다. 방문자가 몇 명인지 모르는 게 아니라 **알 수 있는 수단이 없는** 상태였습니다.

이 글은 그때 확인한 내용을 독자가 바로 쓸 수 있는 점검표로 바꾼 것입니다. 통계 없이도 확인할 수 있는 것, 도구를 고르는 기준, Search Console 데이터가 쌓이기 시작했을 때 사이트맵과 비교하는 방법을 순서대로 적습니다. 발행 일지 형식으로 남겼던 주간 점검 기록 여러 편을 이 글로 합쳤습니다.

## 먼저: 분석 도구가 붙어 있는지 확인하기

"붙여 놨던 것 같은데"는 확인이 아닙니다. 라이브 페이지 HTML에서 흔한 분석 스크립트 이름을 찾아봅니다.

```bash
curl -s https://내주소/ | grep -c -i "gtag\|googletagmanager\|cloudflareinsights\|beacon.min.js\|plausible\|umami\|clarity"
```

0이 나오면 페이지에 분석 스크립트가 없습니다. 저장소의 레이아웃 파일을 같은 단어로 검색해 0줄이면 코드에도 없다는 뜻입니다. 하나 더 볼 것은 개인정보처리방침입니다. 방침에는 "통계 도구를 사용할 수 있다"고 적어 두고 실제로는 붙이지 않았거나, 반대로 도구를 붙이고 방침에는 적지 않은 경우가 있습니다. 둘 다 맞춰 두는 편이 좋습니다.

## 통계 없이 알 수 있는 것과 없는 것

| 알 수 있다 | 알 수 없다 |
| --- | --- |
| 발행한 글 수와 사이트맵 주소 수 | 하루 방문자 수, 페이지뷰 |
| 각 주소의 HTTP 응답과 제목 | 유입 경로(검색·직접·외부) |
| Search Console에 사이트맵을 제출한 날과 처리 상태 | 사람이 실제로 읽은 글 |
| 빌드 결과와 페이지 크기 | 광고 코드 전의 수익 |

왼쪽 열은 [배포 직후 확인 스크립트](/blog/post-deploy-http-check-script/)와 [Search Console 사이트맵 제출과 첫 색인 확인](/blog/gsc-sitemap-first-indexing/)으로 챙길 수 있습니다. 오른쪽 열은 도구 없이는 채울 수 없습니다. 이 상태에서 글을 늘리는 것이 효과가 있는지 말할 방법이 없다는 점이 가장 큰 문제였습니다. [목표 수익 역산 계산기](/blog/adsense-revenue-reverse-calculator/)로 필요한 방문자 수를 계산해도, 비교할 현재 값이 없으면 목표에 얼마나 가까운지 알 수 없습니다.

## 붙일 수 있는 도구와 고르는 기준

| 방법 | 알 수 있는 것 | 준비 | 고려할 점 |
| --- | --- | --- | --- |
| Cloudflare Web Analytics | 페이지뷰, 유입 경로, 로딩 성능 | Cloudflare 대시보드에서 사이트 추가. 프록시된 도메인은 자동 삽입을 고를 수 있다 | 응답에 `Cache-Control: no-transform`이 있으면 자동 삽입이 안 된다고 문서에 적혀 있다 |
| Google Search Console | 검색 노출, 클릭, 검색어, 평균 순위 | 속성 등록과 사이트맵 제출 | 검색 유입만 보여 준다. 전체 방문자 수가 아니다 |
| Google Analytics 4 | 페이지뷰, 이벤트, 유입 | 페이지에 스크립트 삽입 | 쿠키를 쓰므로 개인정보처리방침에 적어야 한다 |

Cloudflare Web Analytics의 자동 삽입 조건과 요금제 범위는 [Cloudflare Web Analytics 문서](https://developers.cloudflare.com/web-analytics/)에서 2026년 12월 20일에 확인했습니다. 설정 화면은 바뀔 수 있으니 켜기 전에 다시 확인하세요.

고르는 기준은 두 가지면 충분했습니다.

1. **이미 쓰는 서비스에 붙는가.** 사이트가 Cloudflare를 거쳐 나간다면 Web Analytics는 대시보드 설정만으로 시작할 수 있습니다. 다른 도구는 레이아웃 파일에 스크립트를 넣는 코드 수정이 따로 필요합니다.
2. **검색 유입을 따로 볼 수 있는가.** 어떤 도구를 고르든 Search Console은 함께 둡니다. 어떤 검색어로 노출됐는지는 Search Console만 보여 줍니다.

## Search Console 데이터가 쌓이면: 사이트맵과 비교하기

Search Console 실적 보고서의 페이지 표는 CSV로 내보낼 수 있습니다. 이 파일을 그대로 보면 노출이 많은 순서만 보입니다. 정작 궁금한 것은 **사이트맵에 올렸는데 한 번도 노출되지 않은 글**과 **노출은 많은데 아무도 누르지 않은 글**입니다. 아래 스크립트는 그 둘을 표시합니다.

```python
#!/usr/bin/env python3
"""Search Console '페이지' 내보내기 CSV와 사이트맵 주소 목록을 비교한다.
사용법: python3 gsc_pages.py pages.csv sitemap.txt
"""
import csv
import sys

COLUMNS = {"인기 페이지": "page", "Top pages": "page", "클릭수": "clicks", "Clicks": "clicks",
           "노출": "impressions", "Impressions": "impressions", "게재순위": "position", "Position": "position"}

with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
    rows = [{COLUMNS.get(k, k): v for k, v in row.items()} for row in csv.DictReader(f)]
if not rows or "page" not in rows[0]:
    raise SystemExit("중단: 첫 줄에 '인기 페이지'(또는 Top pages) 열이 있어야 합니다")
with open(sys.argv[2], encoding="utf-8") as f:
    sitemap = [line.strip() for line in f if line.strip()]

seen = {r["page"] for r in rows}
for r in sorted(rows, key=lambda r: -int(r["impressions"])):
    clicks, imp, pos = int(r["clicks"]), int(r["impressions"]), float(r["position"])
    note = ""
    if imp >= 100 and clicks == 0:
        note = "← 노출은 많은데 클릭 0: 제목·설명이 검색 의도와 맞는지 확인"
    elif pos > 10:
        note = "← 평균 2쪽 이하: 본문이 질문에 충분히 답하는지 확인"
    print(f"{imp:>5}회 노출 {clicks:>3}클릭 {pos:>5.1f}위  {r['page']} {note}")
missing = [u for u in sitemap if u not in seen]
print(f"\n사이트맵 {len(sitemap)}개 중 이 기간 노출 0회 {len(missing)}개:")
for url in missing:
    print("  ", url)
```

내보낸 파일 첫 줄의 열 이름은 화면 언어에 따라 다를 수 있습니다. 한국어와 영어 이름을 `COLUMNS`에 넣어 두었지만, 실제 파일 이름이 다르면 그 이름을 한 줄 추가하면 됩니다. CSV 읽기는 [csv.DictReader 공식 문서](https://docs.python.org/3/library/csv.html#csv.DictReader)를 따랐고, 엑셀에서 저장한 파일 앞에 붙는 BOM을 지우려고 `utf-8-sig`로 엽니다(2027년 1월 1일 확인).

## 가상 데이터로 실행한 결과

가상 사이트의 페이지 4개 실적과 사이트맵 주소 6개로 실행했습니다. 숫자는 모두 예시입니다.

```text
$ python3 gsc_pages.py pages.csv sitemap.txt
  410회 노출   0클릭  14.6위  https://example.com/blog/file-rename-by-date/ ← 노출은 많은데 클릭 0: 제목·설명이 검색 의도와 맞는지 확인
  340회 노출  12클릭   8.2위  https://example.com/blog/order-csv-duplicates/ 
   60회 노출   1클릭   9.0위  https://example.com/ 
   25회 노출   3클릭   5.1위  https://example.com/blog/inquiry-tags/ 

사이트맵 6개 중 이 기간 노출 0회 2개:
   https://example.com/blog/receipt-folders/
   https://example.com/blog/meeting-rooms/
```

![가상 Search Console 내보내기 비교: file-rename-by-date는 노출 410회에 클릭 0, 사이트맵 주소 6개 중 2개는 기간 중 노출 0회](/examples/guides/gsc-pages.svg)

- **노출 410회, 클릭 0**인 글은 검색 결과에 제목이 보였지만 아무도 누르지 않았습니다. 제목과 설명이 검색한 사람의 질문과 맞는지부터 봅니다. 평균 14.6위라면 대부분 2쪽 이후에 노출됐다는 뜻이기도 합니다.
- **노출 0회** 2개는 색인이 안 됐거나, 색인됐어도 어떤 검색어에도 나오지 않은 글입니다. Search Console의 URL 검사로 색인 상태를 먼저 확인합니다.
- 기간이 짧으면 숫자가 흔들립니다. 새 블로그라면 최소 몇 주 단위로 같은 조건(같은 기간 길이, 같은 검색 유형)에서 비교하는 편이 낫습니다.

## 주간 점검을 기록할 때 남길 것

새 블로그를 운영하면서 매주 점검 기록을 남겨 보니, 나중에 쓸모 있었던 값은 몇 개 되지 않았습니다.

| 남길 값 | 이유 |
| --- | --- |
| 사이트맵 주소 수와 전주 대비 추가·삭제 | 주소가 사라졌는데 리디렉트가 없는지 바로 보인다 |
| Search Console 색인된 페이지 수 | 사이트맵 수와의 차이가 색인 대기 규모다 |
| 노출 0회 글 목록 | 합치거나 고칠 후보다 |
| 그 주에 바꾼 것 (제목 수정, 글 합치기, 메뉴 변경) | 다음 주 숫자가 왜 바뀌었는지 설명할 근거다 |

반대로 글 수, 카테고리별 글 균형, 작업에 걸린 시간 같은 값은 운영자에게만 의미가 있습니다. 이런 값은 비공개 운영 기록에 두고, 블로그에는 독자가 따라 할 수 있는 방법만 올리는 편이 낫다는 것도 이때 정리한 결론입니다.

## 이 글에서 확인하지 못한 것

- 실제 방문자 수는 이 글의 범위 밖입니다. 도구를 붙인 뒤의 숫자는 별도 기록으로 남깁니다.
- 분석 도구마다 페이지뷰를 세는 방식이 달라, 두 도구의 숫자가 다르게 나올 수 있습니다. 어느 쪽이 맞는지 비교하지는 않았습니다.
- Search Console 열 이름은 내보내기 화면 설정에 따라 다를 수 있어, 위 스크립트는 한국어·영어 두 가지만 가정했습니다.

같은 상황이라면 오늘 라이브 페이지에 위 `grep` 명령을 한 번 돌려 보세요. 0이 나오면 도구를 고르는 일부터 시작하면 됩니다.
