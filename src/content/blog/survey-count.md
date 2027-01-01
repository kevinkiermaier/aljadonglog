---
title: "같은 자료, 다른 숫자: 설문 분모·평균과 중앙값·빠진 접수 번호·1원 반올림 차이를 파이썬으로 확인하기"
description: "빈칸 응답을 분모에 넣을지, 긴 처리 시간 하나가 평균을 얼마나 끌어올리는지, 접수 번호 중 빠지거나 겹친 번호가 무엇인지, 할인액을 행마다 반올림할 때와 합계에서 반올림할 때 1원이 어떻게 달라지는지를 가상 자료와 파이썬 표준 라이브러리로 비교합니다."
pubDate: 2026-12-29
updated: 2027-01-01
series: "업무 자동화 실습 4 · 집계와 숫자"
category: "자동화 스크립트"
tags: ["파이썬", "집계", "통계", "반올림", "업무 자동화 실습"]
draft: false
order: 66
---

보고서 숫자가 동료와 다르게 나올 때, 대개 계산이 틀린 것이 아니라 **기준이 다른** 것입니다. 빈칸 응답을 분모에 넣었는지, 평균을 봤는지 중앙값을 봤는지, 반올림을 언제 했는지. 파이썬으로 가상 설문 8명을 집계하니 "오전" 4명이 응답자 기준으로는 66.7%, 전체 기준으로는 50.0%였고, 가상 견적 3줄의 10% 할인액은 반올림 순서에 따라 404원과 403원으로 1원 차이가 났습니다.

'업무 자동화 실습' 시리즈의 네 번째 편입니다. 예전에 설문 빈칸, 처리 시간 중앙값, 접수표 빠진 번호, 견적 반올림을 따로 다룬 짧은 실습 네 편을 "같은 자료에서 다른 숫자가 나오는 이유"라는 한 주제로 합쳤습니다.

## 준비물

- Python 3.10 이상. 결과는 2027년 1월 1일 macOS의 Python 3.15.3에서 실행했습니다.
- 표준 라이브러리 `csv`, `statistics`, `decimal`, `collections`만 씁니다.
- 가상 자료: [survey.csv](/examples/survey-count/survey.csv)(응답 8명), [service.csv](/examples/survey-count/service.csv)(문의 처리 시간 6건), [quote.csv](/examples/survey-count/quote.csv)(견적 3줄). 사람 이름 대신 R1, C101 같은 번호만 씁니다.

세 파일과 아래 코드(`number_check.py`)를 한 폴더에 두고 `python3 number_check.py`로 실행합니다.

## 문제 1. 빈칸 응답은 분모에 넣을까

설문 8명 중 2명이 선택지를 비웠습니다. "오전을 고른 사람이 몇 %인가"를 물으면 답이 두 개입니다. 응답한 6명 중 4명이면 66.7%, 설문을 받은 8명 중 4명이면 50.0%입니다. 둘 다 맞는 계산이고, 어느 쪽을 보고할지는 질문이 정합니다. "응답자의 선호"를 묻는다면 앞쪽, "전체 참석 예상"을 묻는다면 뒤쪽이 가깝습니다.

그래서 코드는 두 비율을 모두 출력하고, 보고서에는 **분모를 함께 적도록** 했습니다. "오전 66.7%(응답 6명 기준)"처럼 쓰면 동료가 다른 숫자를 가져와도 어디서 갈렸는지 바로 보입니다. 선택지에 없는 값(예: "저녁")이 섞이면 조용히 빼지 않고 멈춥니다. 오타인지 새 선택지인지는 설문을 만든 사람이 판단해야 합니다.

## 문제 2. 평균 14.3분, 중앙값 6분

문의 처리 시간 6건 중 5건은 4~7분이고 1건이 58분입니다. 평균은 14.3분으로, 실제로 대부분의 문의가 걸린 시간과 거리가 멉니다. 중앙값은 값들을 크기순으로 놓았을 때 가운데 값이라, 긴 한 건에 덜 흔들립니다. 건수가 짝수면 가운데 두 값의 평균을 씁니다([statistics.median 공식 문서](https://docs.python.org/3/library/statistics.html#statistics.median), 2027년 1월 1일 확인). 이 자료를 크기순으로 놓으면 4, 5, 6, 6, 7, 58이므로 가운데 두 값 6과 6의 평균인 6.0분입니다.

어느 쪽이 "진짜"인지 고르는 문제가 아닙니다. 평균은 전체 업무량(인력 계획)을, 중앙값은 보통의 고객 경험을 설명합니다. 58분짜리 한 건은 따로 열어 이유를 확인할 대상입니다.

## 문제 3. 접수표가 여섯 장인데 번호가 일곱 개

C101부터 C107까지 번호 범위는 일곱 개인데 표에는 여섯 줄입니다. 한 장이 빠졌다는 것은 알 수 있지만 어느 번호인지는 눈으로 찾기 어렵습니다. 최솟값부터 최댓값까지 번호마다 몇 장인지 세면, 0장인 번호는 빠진 것이고 2장 이상인 번호는 겹친 것입니다. `Counter`는 없는 번호를 물으면 0을 돌려주므로 빠진 번호를 세기 편합니다.

범위 양 끝에서 빠진 번호(예: C100이나 C108)는 이 방법으로 찾을 수 없습니다. 그날 발급한 첫 번호와 마지막 번호를 따로 알고 있다면 `range`의 시작과 끝을 그 값으로 바꾸세요.

## 문제 4. 할인액이 1원 어긋난다

견적 3줄(1,005원, 1,005원, 2,015원)에 10% 할인을 적용합니다. 줄마다 할인액을 계산해 원 단위로 반올림하면 101 + 101 + 202 = 404원입니다. 합계 4,025원에서 한 번에 계산하면 402.5원을 반올림해 403원입니다. 어느 쪽도 계산 실수가 아니고 **반올림 시점**이 다를 뿐입니다. 회사 규칙이나 거래처와의 약속에 맞춰 한쪽을 고르고, 견적서에 어느 방식인지 적어 두는 편이 분쟁을 줄입니다.

돈 계산에는 `float` 대신 `decimal.Decimal`을 씁니다. 또 하나 주의할 점은 파이썬 내장 `round()`가 0.5를 가장 가까운 짝수로 보낸다는 것입니다. `round(100.5)`는 100, `round(201.5)`는 202가 나옵니다. 흔히 말하는 사사오입을 원하면 `Decimal.quantize(..., rounding=ROUND_HALF_UP)`를 명시해야 합니다([decimal 공식 문서](https://docs.python.org/3/library/decimal.html#rounding-modes)).

## 전체 코드

```python
"""집계 4종: 빈칸을 뺀 분모, 평균과 중앙값, 빠지거나 겹친 접수 번호, 할인 반올림 순서. Python 3.10 이상."""
import csv
import re
import sys
from collections import Counter
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from statistics import mean, median

HERE = Path(__file__).resolve().parent


def rows(name, columns):
    with (HERE / name).open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f, strict=True)
        if reader.fieldnames != columns:
            raise ValueError(f"{name} 첫 줄은 {','.join(columns)}")
        return list(reader)


def survey():
    answers = [r["slot"].strip() for r in rows("survey.csv", ["respondent", "slot"])]
    if any(a not in ("오전", "오후", "") for a in answers):
        raise ValueError("설문 선택지는 오전·오후·빈칸만")
    valid = [a for a in answers if a]
    print(f"[설문] 전체 {len(answers)}명, 응답 {len(valid)}명, 빈칸 {len(answers) - len(valid)}명")
    for choice in ("오전", "오후"):
        n = valid.count(choice)
        print(choice, f"{n}명", f"응답자 기준 {n / len(valid):.1%}", f"전체 기준 {n / len(answers):.1%}")


def service():
    data = rows("service.csv", ["ticket", "minutes"])
    minutes = [int(r["minutes"]) for r in data]
    if not minutes or min(minutes) < 0:
        raise ValueError("처리 시간은 0 이상의 정수")
    print(f"[처리 시간] {len(minutes)}건, 평균 {mean(minutes):.1f}분, 중앙값 {median(minutes)}분, 최장 {max(minutes)}분")
    nums = [int(re.fullmatch(r"C(\d+)", r["ticket"]).group(1)) for r in data]
    count = Counter(nums)
    gaps = [n for n in range(min(nums), max(nums) + 1) if count[n] != 1]
    print("[접수 번호] 빠지거나 겹친 번호:", ", ".join(f"C{n}({count[n]}장)" for n in gaps) or "없음")


def rounding(rate=Decimal("0.10")):
    amounts = [int(r["amount"]) for r in rows("quote.csv", ["item", "amount"])]
    won = lambda x: (Decimal(x) * rate).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    per_line = sum(won(a) for a in amounts)
    on_total = won(sum(amounts))
    print(f"[할인 반올림] 합계 {sum(amounts)}원, 할인율 {rate:.0%}")
    print(f"행마다 반올림 후 합산: 할인 {per_line}원, 청구 {sum(amounts) - per_line}원")
    print(f"합계에서 한 번 반올림: 할인 {on_total}원, 청구 {sum(amounts) - on_total}원")


if __name__ == "__main__":
    try:
        survey(); service(); rounding()
    except (ValueError, AttributeError, OSError, csv.Error) as err:
        sys.exit(f"중단: {err}")
```

## 실행 결과

```text
$ python3 number_check.py
[설문] 전체 8명, 응답 6명, 빈칸 2명
오전 4명 응답자 기준 66.7% 전체 기준 50.0%
오후 2명 응답자 기준 33.3% 전체 기준 25.0%
[처리 시간] 6건, 평균 14.3분, 중앙값 6.0분, 최장 58분
[접수 번호] 빠지거나 겹친 번호: C106(0장)
[할인 반올림] 합계 4025원, 할인율 10%
행마다 반올림 후 합산: 할인 404원, 청구 3621원
합계에서 한 번 반올림: 할인 403원, 청구 3622원
```

![집계 4종 결과: 설문 오전 4명은 응답자 기준 66.7퍼센트, 전체 기준 50퍼센트, 처리 시간 평균 14.3분과 중앙값 6분, 접수 번호 C106 빠짐, 할인 반올림은 행마다 404원, 합계에서 403원](/examples/survey-count/number-check.svg)

## 일부러 틀려 보기

처리 시간 표에 `C103,9`를 한 줄 더 넣고 실행하면 접수 번호 줄이 `빠지거나 겹친 번호: C103(2장), C106(0장)`으로 바뀝니다. 같은 번호가 두 번 들어간 것이 복사 실수인지 재접수인지는 원본을 봐야 합니다. 설문에 `R9,저녁`을 넣으면 `중단: 설문 선택지는 오전·오후·빈칸만`을 출력하고 종료 코드 1로 끝납니다. 숫자 열에 글자가 들어가면 `int()` 변환에서 멈춥니다.

## 한계

| 처리한다 | 처리하지 않는다 |
| --- | --- |
| 단일 선택 설문 | 복수 선택, 주관식 응답 |
| 평균·중앙값·최댓값 | 분포 전체나 이상값의 원인 |
| 한 접두어(C)의 연속 번호 | 날짜마다 다시 시작하는 번호 |
| 원 단위 반올림 두 방식 | 부가세 포함·별도 계산, 절사 규칙 |

보고서에 숫자를 옮길 때는 "무엇을 분모로 했는지, 어떤 값을 대표로 골랐는지, 언제 반올림했는지" 세 가지를 함께 적어 보세요. 같은 자료에서 다른 숫자가 나와도 금방 맞춰 볼 수 있습니다.

이전 편은 [업무 자동화 실습 3 · 일정과 배정](/blog/room-overlap/), 다음 편은 안내문 변경 비교와 인쇄 준비를 다루는 [업무 자동화 실습 5 · 문서와 인쇄](/blog/brief-changes/)입니다.
