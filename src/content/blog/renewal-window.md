---
title: "달력 때문에 틀리는 업무 날짜 4가지를 파이썬으로: 갱신 기한, 짧은 달 청구일, 자정 넘긴 근무, 없는 날짜 영수증"
description: "계약 만료 7일 전 목록, 매월 31일 청구의 2월 처리, 자정을 넘긴 근무 시간, 11월 31일처럼 존재하지 않는 날짜가 든 영수증 파일명을 파이썬 datetime과 calendar로 처리합니다. 기준일을 고정해 결과를 재현하는 방법과 가상 자료, 전체 코드를 제공합니다."
pubDate: 2026-12-28
updated: 2027-01-01
series: "업무 자동화 실습 2 · 날짜와 기한"
category: "자동화 스크립트"
tags: ["파이썬", "날짜 계산", "datetime", "calendar", "업무 자동화 실습"]
draft: false
order: 62
---

날짜 계산은 쉬워 보여서 손으로 하다가 틀리기 쉽습니다. "만료 7일 전"이 오늘을 포함하는지, 31일에 청구하는 거래처의 2월 청구일은 언제인지, 밤 11시 40분에 시작해 다음 날 0시 25분에 끝난 작업이 몇 분인지. 파이썬으로 기준일 2026년 12월 28일의 가상 계약 4건을 나누니 기한이 지난 1건, 오늘 마감 1건, 7일 안에 검토할 1건이 나왔고, 31일 약정의 2027년 2월 청구일은 2027-02-28로 당겨졌습니다.

'업무 자동화 실습' 시리즈의 두 번째 편입니다. 예전에 갱신 기한, 월말 청구일, 자정 경과 시간, 영수증 월별 분류를 따로 다룬 짧은 실습 네 편을 "달력 때문에 틀리는 계산"이라는 한 주제로 합쳤습니다.

## 준비물

- Python 3.10 이상. 아래 결과는 2027년 1월 1일 macOS의 Python 3.15.3에서 실행했습니다.
- 표준 라이브러리 `datetime`, `calendar`, `csv`, `re`만 씁니다.
- 가상 자료 네 개: [contracts.csv](/examples/renewal-window/contracts.csv), [billing.csv](/examples/renewal-window/billing.csv), [shifts.csv](/examples/renewal-window/shifts.csv), [receipts.txt](/examples/renewal-window/receipts.txt). 계약·거래처·작업자 이름은 모두 지어낸 값입니다.

파일을 한 폴더에 받고 아래 코드를 `date_check.py`로 저장한 뒤 `python3 date_check.py 2026-12-28 2027-02`로 실행합니다. 첫 인수는 기준일, 둘째 인수는 청구일을 계산할 연월입니다.

## 왜 기준일을 인수로 받나

`date.today()`를 코드 안에서 바로 쓰면 어제 실행한 결과와 오늘 실행한 결과가 달라집니다. 동료에게 "이 목록이 왜 나왔는지" 설명하거나, 지난주 결과를 다시 만들어 볼 수가 없습니다. 기준일을 인수로 받으면 같은 입력에 같은 결과가 나옵니다. 인수를 주지 않으면 오늘 날짜를 씁니다.

## 문제 1. 만료 7일 전, 오늘은 포함인가

`(마감일 − 기준일).days`는 두 날짜 사이의 일수를 정수로 줍니다([datetime 공식 문서의 date 연산](https://docs.python.org/3/library/datetime.html#date-objects), 2027년 1월 1일 확인). 이 값이 0이면 오늘 마감, 음수면 이미 지난 것입니다. "7일 이내"를 `<= 7`로 쓰면 정확히 7일 남은 계약도 목록에 들어옵니다. 팀마다 "7일 전"의 뜻이 다를 수 있으니, 경계값을 코드 맨 위 `window`로 빼 두고 합의한 값으로 바꿉니다.

기한이 지난 계약도 목록에서 빼지 않습니다. 갱신을 놓친 계약이 가장 급하기 때문입니다. 남은 일수 순으로 정렬해 음수가 맨 위에 오게 했습니다.

## 문제 2. 31일에 청구하는 거래처의 2월

2월에는 31일이 없습니다. `date(2027, 2, 31)`은 오류를 냅니다. 그렇다고 손으로 "2월이면 28일"이라고 적으면 윤년(2028년 2월은 29일)을 놓칩니다.

`calendar.monthrange(연, 월)`은 그 달 1일의 요일과 **그 달의 일수**를 돌려줍니다([calendar 공식 문서](https://docs.python.org/3/library/calendar.html#calendar.monthrange)). 약정일과 그 달 일수 중 작은 값을 쓰면 짧은 달에서는 말일로 당겨집니다. 같은 스크립트를 `2028-02`로 실행하면 가나상회와 다라상사의 청구일이 2028-02-29로 나왔습니다. 약정일이 1~31 밖이면 멈춥니다.

말일로 당길지, 다음 달 1일로 넘길지는 계약서가 정합니다. 이 코드는 당기는 쪽을 가정했습니다.

## 문제 3. 자정을 넘긴 작업 시간

시작 23:40, 종료 00:25를 시각만으로 빼면 음수가 나옵니다. 날짜와 시각을 함께 기록해 `datetime`끼리 빼면 45분이 정확히 나옵니다. 그래서 근무표에는 반드시 날짜를 같이 적게 합니다.

종료가 시작보다 빠른 줄(W3)은 계산하지 않고 "원본 확인"으로 따로 표시합니다. 날짜를 잘못 적었는지, 실제로 이틀에 걸친 근무를 하루로 적었는지는 기록한 사람만 압니다. 이 예제는 서머타임이 없는 한국 시간만 가정합니다.

## 문제 4. 11월 31일 영수증

스캔한 영수증 파일명을 `2026-11-03_taxi.txt`처럼 날짜로 시작하게 정해 두면 월별로 나누기 쉽습니다. 그런데 사람이 적은 날짜에는 `2026-11-31`처럼 존재하지 않는 날짜가 섞입니다. 정규식 `\d{4}-\d{2}-\d{2}`는 모양만 보므로 이 파일을 통과시킵니다. `date.fromisoformat()`으로 실제 날짜로 바꿔 보면 오류가 나서 걸러집니다.

예전 실습에서는 파일을 월별 폴더로 복사했지만, 이 글의 코드는 **결과만 보여 주고 복사하지 않습니다.** 분류가 맞는지 먼저 보고, 복사나 이동은 결과를 확인한 뒤 따로 하는 편이 안전합니다.

## 전체 코드

```python
"""날짜 계산 4종: 갱신 기한, 짧은 달 청구일, 자정 넘긴 근무 시간, 영수증 월 분류(미리 보기).
사용법: python3 date_check.py 2026-12-28 2027-02   (기준일, 청구 연월)"""
import calendar
import csv
import re
import sys
from datetime import date, datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent


def rows(name):
    with (HERE / name).open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f, strict=True))


def renewals(today, window=7):
    print(f"[갱신 기한] 기준일 {today}, {window}일 이내")
    found = []
    for r in rows("contracts.csv"):
        left = (date.fromisoformat(r["deadline"]) - today).days
        if left <= window:
            found.append((left, r["contract"]))
    for left, key in sorted(found):
        print(key, f"{left}일", "기한 지남" if left < 0 else "오늘 마감" if left == 0 else "검토")


def billing(year, month):
    last = calendar.monthrange(year, month)[1]
    print(f"[청구일] {year}년 {month}월은 {last}일까지")
    for r in rows("billing.csv"):
        day = int(r["bill_day"])
        if not 1 <= day <= 31:
            raise ValueError(f"{r['client']} 청구일 {day}")
        note = ["(말일로 당김)"] if day > last else []
        print(r["client"], date(year, month, min(day, last)).isoformat(), *note)


def shifts():
    print("[근무 시간]")
    fmt = "%Y-%m-%d %H:%M"
    for r in rows("shifts.csv"):
        start, end = datetime.strptime(r["start"], fmt), datetime.strptime(r["end"], fmt)
        if end <= start:
            print(r["worker"], "종료가 시작보다 빠름 → 원본 확인")
            continue
        print(r["worker"], f"{int((end - start).total_seconds() // 60)}분")


def receipts():
    print("[영수증 월 분류] 복사하지 않고 결과만 보여 줍니다")
    for name in (HERE / "receipts.txt").read_text(encoding="utf-8-sig").split():
        m = re.fullmatch(r"(\d{4}-\d{2}-\d{2})_[\w-]+\.txt", name)
        try:
            month = date.fromisoformat(m.group(1)).isoformat()[:7] if m else None
        except ValueError:
            month = None
        print(name, "→", month or "보류 (날짜 확인)")


if __name__ == "__main__":
    try:
        today = date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else date.today()
        year, month = map(int, (sys.argv[2] if len(sys.argv) > 2 else "2027-02").split("-"))
        renewals(today); billing(year, month); shifts(); receipts()
    except (ValueError, KeyError, OSError, csv.Error) as err:
        sys.exit(f"중단: {err}")
```

## 실행 결과

```text
$ python3 date_check.py 2026-12-28 2027-02
[갱신 기한] 기준일 2026-12-28, 7일 이내
P -1일 기한 지남
Q 0일 오늘 마감
R 7일 검토
[청구일] 2027년 2월은 28일까지
가나상회 2027-02-28 (말일로 당김)
다라상사 2027-02-28 (말일로 당김)
마바유통 2027-02-15
[근무 시간]
W1 45분
W2 570분
W3 종료가 시작보다 빠름 → 원본 확인
[영수증 월 분류] 복사하지 않고 결과만 보여 줍니다
2026-11-03_taxi.txt → 2026-11
2026-11-31_cafe.txt → 보류 (날짜 확인)
2026-12-15_print.txt → 2026-12
scan_0012.txt → 보류 (날짜 확인)
```

![날짜 계산 4종 결과: 갱신 P는 1일 지남, Q는 오늘 마감, R은 7일 남아 검토, 31일 약정의 2027년 2월 청구일은 2월 28일, 자정을 넘긴 근무는 45분, 11월 31일 영수증은 보류](/examples/renewal-window/date-check.svg)

S 계약은 8일 남아 목록에 나오지 않았습니다. 기준일을 하루 뒤로 옮겨 `2026-12-29`로 실행하면 S가 7일로 목록에 들어옵니다.

## 일부러 틀려 보기

연월을 `2027-13`으로 주면 갱신 기한까지 출력한 뒤 `중단: bad month number 13; must be 1-12`를 출력하고 종료 코드 1로 끝납니다. 이 메시지는 `calendar` 모듈이 낸 것입니다. 업무용으로 쓸 때는 메시지를 한국어로 바꾸거나, 인수를 읽는 단계에서 1~12를 먼저 검사하게 고칠 수 있습니다. `billing.csv`의 청구일을 32로 바꾸면 `중단: 가나상회 청구일 32`에서 멈춥니다.

## 한계

| 처리한다 | 처리하지 않는다 |
| --- | --- |
| 한국 시간 기준 날짜·시각 | 시간대가 다른 해외 근무, 서머타임 |
| 말일로 당기는 청구 규칙 | 공휴일·주말이면 다음 영업일로 미루는 규칙 |
| 파일명 날짜 검사 | 영수증 안에 적힌 실제 거래일 읽기 |

영업일 규칙이 필요하면 회사 휴일 목록을 파일로 두고, 계산된 날짜가 그 목록이나 주말에 걸리면 하루씩 옮기는 단계를 더하면 됩니다. 휴일 목록은 해마다 직접 확인해 넣어야 합니다.

이전 편 [업무 자동화 실습 1 · 주문과 재고](/blog/reconcile-split-payments/)에서는 입금과 재고를 대조했습니다. 다음 편 [업무 자동화 실습 3 · 일정과 배정](/blog/room-overlap/)에서는 회의실 예약 충돌과 순환 배정을 다룹니다.
