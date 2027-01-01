---
title: "회의실 예약 충돌과 창구 배정을 파이썬으로 확인하기: 긴 회의 안에 숨은 예약, 번갈아 배정의 함정"
description: "같은 회의실 예약표에서 긴 회의 안에 숨은 짧은 예약까지 모든 충돌을 찾고, 요청을 두 창구에 번갈아 나눌 때와 맡은 시간이 적은 창구에 먼저 줄 때의 차이를 가상 자료로 비교합니다. 파이썬 표준 라이브러리 코드와 예제 CSV를 제공합니다."
pubDate: 2026-12-28
updated: 2027-01-01
series: "업무 자동화 실습 3 · 일정과 배정"
category: "자동화 스크립트"
tags: ["파이썬", "일정 관리", "예약 충돌", "업무 배정", "업무 자동화 실습"]
draft: false
order: 63
---

회의실 예약표를 시간순으로 훑으면 바로 앞뒤 예약만 비교하게 됩니다. 그런데 9시부터 11시까지 잡힌 긴 회의 안에 9시 30분 회의와 10시 15분 회의가 따로 숨어 있으면, 앞뒤만 보는 방식으로는 하나를 놓칩니다. 파이썬으로 가상 예약 5건의 모든 쌍을 비교하니 3층 회의실에서 충돌 2건이 나왔고, 정각에 끝나고 시작하는 예약과 다른 층 예약은 충돌로 잡지 않았습니다.

같은 글에서 요청을 두 창구에 나누는 문제도 다룹니다. 가상 요청 6건을 번갈아 나누면 한 창구가 90분, 다른 창구가 15분을 맡게 됐습니다. 맡은 시간이 적은 창구에 먼저 주도록 바꾸니 65분과 40분으로 차이가 줄었습니다.

'업무 자동화 실습' 시리즈의 세 번째 편입니다. 예전에 회의실 충돌과 순환 배정을 따로 다룬 짧은 실습 두 편을 합치고, 배정 방식 비교를 새로 더했습니다.

## 준비물

- Python 3.10 이상. 결과는 2027년 1월 1일 macOS의 Python 3.15.3에서 실행했습니다.
- 표준 라이브러리 `csv`, `datetime`, `itertools`만 씁니다.
- 가상 자료: [bookings.csv](/examples/room-overlap/bookings.csv)(예약 5건), [requests.csv](/examples/room-overlap/requests.csv)(요청 6건과 예상 처리 시간). 실제 회의명이나 사람 이름은 없습니다.

두 파일과 아래 코드(`schedule_check.py`)를 같은 폴더에 두고 `python3 schedule_check.py`로 실행합니다.

## 문제 1. 앞뒤만 비교하면 숨은 충돌을 놓친다

예약을 시작 시각으로 정렬하면 A(09:00~11:00), B(09:30~10:00), C(10:15~10:45), D(11:00~12:00) 순서가 됩니다. 바로 앞 예약과만 비교하면 A와 B의 충돌은 찾지만, B와 C는 겹치지 않으므로 C가 A와 겹친다는 사실은 놓칩니다.

가장 단순하고 확실한 방법은 **모든 쌍을 비교하는 것**입니다. `itertools.combinations(예약, 2)`는 순서를 따지지 않는 모든 두 개 조합을 만들어 줍니다([itertools 공식 문서](https://docs.python.org/3/library/itertools.html#itertools.combinations), 2027년 1월 1일 확인). 예약이 수십 건이면 조합도 수백 개라 금방 끝납니다. 수천 건을 다루는 시스템이라면 정렬 후 비교하는 다른 방법이 필요하지만, 팀 회의실 예약표에는 이 방법이 충분합니다.

## 두 구간이 겹치는 조건

두 예약이 겹치는지는 한 줄로 판단합니다.

- 늦게 시작한 쪽의 시작 시각 = `max(시작1, 시작2)`
- 먼저 끝난 쪽의 종료 시각 = `min(종료1, 종료2)`
- 앞의 값이 뒤의 값보다 **작으면** 겹친다. 겹치는 시간은 그 두 값 사이다.

여기서 `<`를 쓸지 `<=`를 쓸지가 업무 규칙입니다. 이 코드는 `<`를 써서, A가 11:00에 끝나고 D가 11:00에 시작하는 경우를 충돌로 보지 않습니다. 회의실 정리 시간이 필요하다면 종료 시각에 10분을 더해 비교하도록 바꾸면 됩니다. 방이 다르면 시간이 겹쳐도 충돌이 아니므로 방 이름도 함께 비교합니다.

## 문제 2. 번갈아 배정하면 공평한가

요청을 A창구, B창구에 번갈아 주는 방법은 `itertools.cycle`로 간단히 만들 수 있습니다. 건수로는 3건씩 공평합니다. 그런데 요청마다 처리 시간이 다르면 이야기가 달라집니다. 가상 자료는 30분짜리와 5분짜리가 번갈아 들어오게 만들었습니다. 번갈아 주면 30분짜리가 모두 A창구로 갑니다.

대안은 **지금까지 맡은 시간이 가장 적은 창구에 다음 요청을 주는 것**입니다. `min(DESKS, key=lambda d: load[d])`가 그 창구를 고릅니다. 두 창구의 누적 시간이 같으면 목록의 앞쪽 창구가 먼저 받습니다. 요청이 들어온 순서를 지키면서 고르기만 하므로, 나중에 온 요청이 먼저 처리되는 일은 없습니다.

## 전체 코드

```python
"""일정·배정 2종: 같은 방 예약 충돌 찾기, 요청을 창구 두 곳에 나누기. Python 3.10 이상."""
import csv
import sys
from datetime import time
from itertools import combinations, cycle
from pathlib import Path

HERE = Path(__file__).resolve().parent
DESKS = ["A창구", "B창구"]


def rows(name, columns):
    with (HERE / name).open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f, strict=True)
        if reader.fieldnames != columns:
            raise ValueError(f"{name} 첫 줄은 {','.join(columns)}")
        return list(reader)


def overlaps():
    bookings = []
    for r in rows("bookings.csv", ["booking", "room", "start", "end"]):
        start, end = time.fromisoformat(r["start"]), time.fromisoformat(r["end"])
        if start >= end:
            raise ValueError(f"{r['booking']} 시작이 종료보다 늦거나 같음")
        bookings.append((r["room"], start, end, r["booking"]))
    print("[예약 충돌] 방 예약1 예약2 겹치는 시간")
    found = 0
    for (room1, s1, e1, k1), (room2, s2, e2, k2) in combinations(bookings, 2):
        if room1 == room2 and max(s1, s2) < min(e1, e2):
            found += 1
            print(room1, k1, k2, f"{max(s1, s2):%H:%M}~{min(e1, e2):%H:%M}")
    print(f"충돌 {found}건")


def assign():
    reqs = rows("requests.csv", ["request", "minutes"])
    keys = [r["request"] for r in reqs]
    if len(keys) != len(set(keys)):
        raise ValueError("요청 번호 중복")
    turn = dict(zip(keys, cycle(DESKS)))
    load = dict.fromkeys(DESKS, 0)
    balanced = {}
    for r in reqs:
        desk = min(DESKS, key=lambda d: load[d])  # 지금까지 맡은 시간이 적은 창구
        balanced[r["request"]] = desk
        load[desk] += int(r["minutes"])
    print("[배정] 요청 예상분 번갈아 시간균형")
    for r in reqs:
        print(r["request"], r["minutes"], turn[r["request"]], balanced[r["request"]])
    for name, plan in (("번갈아", turn), ("시간균형", balanced)):
        total = {d: sum(int(r["minutes"]) for r in reqs if plan[r["request"]] == d) for d in DESKS}
        print(name, " · ".join(f"{d} {m}분" for d, m in total.items()))


if __name__ == "__main__":
    try:
        overlaps(); assign()
    except (ValueError, OSError, csv.Error) as err:
        sys.exit(f"중단: {err}")
```

`time.fromisoformat("09:30")`은 `HH:MM` 형식의 시각을 읽습니다. 예약표에 "9시 30분"처럼 적혀 있으면 먼저 형식을 맞춰야 합니다.

## 실행 결과

```text
$ python3 schedule_check.py
[예약 충돌] 방 예약1 예약2 겹치는 시간
3층 회의실 A B 09:30~10:00
3층 회의실 A C 10:15~10:45
충돌 2건
[배정] 요청 예상분 번갈아 시간균형
Q1 30 A창구 A창구
Q2 5 B창구 B창구
Q3 30 A창구 B창구
Q4 5 B창구 A창구
Q5 30 A창구 A창구
Q6 5 B창구 B창구
번갈아 A창구 90분 · B창구 15분
시간균형 A창구 65분 · B창구 40분
```

![일정·배정 결과: A 예약 안에 숨은 B와 C가 각각 충돌, 정각에 맞닿은 D와 다른 층 E는 충돌 아님, 번갈아 배정은 A 90분 B 15분, 시간균형 배정은 A 65분 B 40분](/examples/room-overlap/schedule-check.svg)

시간균형 방식에서도 65분과 40분으로 완전히 같아지지는 않았습니다. 요청이 들어오는 순서대로 한 번씩만 고르기 때문입니다. 순서를 바꿔도 된다면 긴 요청부터 먼저 나누는 방법으로 차이를 더 줄일 수 있지만, 먼저 온 요청을 먼저 처리해야 하는 창구 업무에는 맞지 않을 수 있습니다.

## 일부러 틀려 보기

예약표에 `F,5층 회의실,10:00,09:00`처럼 종료가 시작보다 빠른 줄을 넣으면 `중단: F 시작이 종료보다 늦거나 같음`에서 멈춥니다. 요청표에 이미 있는 번호 `Q1`을 한 줄 더 넣으면 `중단: 요청 번호 중복`이 나옵니다. 두 경우 모두 결과를 만들지 않고 종료 코드 1로 끝납니다. 잘못된 줄을 자동으로 고치지 않는 이유는, 시간을 잘못 적었는지 실제로 자정을 넘는 예약인지 스크립트가 알 수 없기 때문입니다. 자정을 넘는 예약이 있다면 날짜까지 함께 적어야 합니다([업무 자동화 실습 2](/blog/renewal-window/)의 근무 시간 계산 참고).

## 한계

| 처리한다 | 처리하지 않는다 |
| --- | --- |
| 같은 날 한 방 안의 시간 겹침 | 여러 날짜에 걸친 반복 예약 |
| 예상 시간 기준 배정 비교 | 실제 처리 시간이 예상과 다를 때의 재배정 |
| 창구 두 곳 | 창구별 근무 시간·휴게 시간 |

예약 시스템에서 내려받은 표라면 날짜 열이 따로 있을 가능성이 큽니다. 그때는 같은 방 비교 조건에 같은 날짜인지도 추가합니다.

이전 편은 [업무 자동화 실습 2 · 날짜와 기한](/blog/renewal-window/), 다음 편은 설문 분모와 중앙값, 빠진 번호, 반올림 차이를 다루는 [업무 자동화 실습 4 · 집계와 숫자](/blog/survey-count/)입니다.
