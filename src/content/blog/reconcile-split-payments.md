---
title: "주문 마감 전 파이썬 대조 3종: 분할 입금 합치기, 부족 재고 묶음 발주, 키트 구성품 검수"
description: "작은 온라인 판매처가 주문 마감 전에 반복하는 세 가지 대조를 파이썬 표준 라이브러리로 처리합니다. 분할 입금을 주문별로 합쳐 부족·초과·미입금을 나누고, 포장 단위에 맞춰 발주 수량을 올림 계산하고, 개수가 맞아도 빠진 구성품을 찾습니다. 가상 CSV와 전체 코드를 제공합니다."
pubDate: 2026-12-27
updated: 2027-01-01
series: "업무 자동화 실습 1 · 주문과 재고"
category: "자동화 스크립트"
tags: ["파이썬", "CSV", "입금 대조", "재고", "업무 자동화 실습"]
draft: false
order: 59
---

주문을 마감하기 전에 확인할 것은 대개 세 가지입니다. 돈이 제대로 들어왔는지, 보낼 물건이 충분한지, 상자에 넣은 구성품이 맞는지. 셋 다 표 두 개를 나란히 놓고 비교하는 일이라 손으로 하면 금방 헷갈립니다. 파이썬으로 가상 주문 4건과 입금 5건을 대조하니 일치 1건과 확인할 항목 4건이 나왔고, 같은 스크립트가 부족 재고 2품목의 발주 묶음과 구성품이 어긋난 상자 2개를 함께 찾았습니다.

이 글은 '업무 자동화 실습' 시리즈의 첫 편입니다. 예전에 분할 입금, 묶음 발주, 키트 검수를 따로 다룬 짧은 실습 세 편을, 실제 업무 순서대로 한 스크립트에 합쳤습니다.

## 준비물

- Python 3.10 이상. 아래 출력은 2027년 1월 1일 macOS의 Python 3.15.3에서 실행한 결과입니다.
- 표준 라이브러리만 씁니다. 패키지 설치나 유료 API는 필요 없습니다.
- 가상 자료 CSV 다섯 개: [orders.csv](/examples/reconcile-split-payments/orders.csv), [payments.csv](/examples/reconcile-split-payments/payments.csv), [stock.csv](/examples/reconcile-split-payments/stock.csv), [kit.csv](/examples/reconcile-split-payments/kit.csv), [packed.csv](/examples/reconcile-split-payments/packed.csv). 실제 주문번호나 고객 정보는 들어 있지 않습니다.

다섯 파일을 한 폴더에 내려받고, 아래 코드를 같은 폴더에 `order_check.py`로 저장한 뒤 `python3 order_check.py`로 실행합니다. 윈도우에서 Python 실행 관리자를 쓴다면 `py order_check.py`입니다.

## 문제 1. 주문 한 건에 입금이 두 번 들어왔다

주문 A01의 결제 금액은 3만 원인데 입금표에는 1만 원과 2만 원 두 줄이 있습니다. 첫 줄만 보고 "2만 원 부족"이라고 연락하면 실수입니다. 반대로 주문번호가 같다는 이유로 중복 행을 지우면 정상적인 분할 입금이 사라집니다.

해결 순서는 두 단계입니다. 먼저 **입금번호가 고유한지** 확인합니다. 입금번호가 같은 줄이 두 번 있으면 복사 실수일 가능성이 크므로 멈춥니다. 그다음 **주문번호별로 금액을 더해** 주문액과 비교합니다. 주문표와 입금표의 주문번호를 모두 모아야 "입금이 아예 없는 주문"과 "주문표에 없는 입금"이 함께 보입니다.

## 문제 2. 13개가 부족한데 6개 묶음으로만 판다

재고표에는 현재 수량, 이미 예약된 수량, 들어올 예정 수량, 목표 수량, 포장 단위가 있습니다. 실제로 쓸 수 있는 수량은 `현재 − 예약 + 입고 예정`이고, 목표보다 모자란 만큼 발주합니다. 그런데 거래처가 6개 묶음으로만 판다면 13개가 필요할 때 2묶음(12개)으로는 모자라고 3묶음(18개)을 사야 합니다.

이 계산은 **올림 나눗셈**입니다. 파이썬에서는 `-(-부족 // 묶음)`으로 쓸 수 있습니다. 나누어떨어지면 그대로, 남으면 한 묶음을 더합니다. 소수 계산(`math.ceil(13 / 6)`)도 같은 답을 주지만, 정수끼리 계산하면 부동소수 오차를 걱정할 필요가 없습니다. 포장 단위가 0이면 나눗셈 자체가 안 되므로 먼저 막습니다.

## 문제 3. 개수는 4개로 맞는데 구성품이 틀렸다

키트 하나에 A 2개, B 1개, C 1개가 들어가야 합니다. 상자 BX3에는 A 3개와 C 1개가 들어 있습니다. 개수만 세면 4개로 같아서 통과합니다. 하지만 B가 빠지고 A가 하나 더 들어갔습니다.

부품별 개수를 비교해야 잡히는 실수입니다. `collections.Counter`는 뺄셈을 하면 0 이하인 항목을 버리므로, `필요 − 실제`는 부족분만, `실제 − 필요`는 초과분만 남깁니다([Counter 공식 문서](https://docs.python.org/3/library/collections.html#collections.Counter), 2027년 1월 1일 확인). 키트 목록에 없는 부품 코드가 들어오면 뺄셈 결과가 의미가 없어지므로 먼저 "미등록 부품"으로 따로 표시합니다.

## 전체 코드

```python
"""주문 마감 전 대조 3종: 입금, 재고 발주, 키트 구성품. Python 3.10 이상, 표준 라이브러리만 사용."""
import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(name, columns):
    with (HERE / name).open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f, strict=True)
        if reader.fieldnames != columns:
            raise ValueError(f"{name} 첫 줄은 {','.join(columns)} 이어야 합니다")
        for row in reader:
            if None in row or any(not (row[c] or "").strip() for c in columns):
                raise ValueError(f"{name} {reader.line_num}행: 빈 칸 또는 열 개수")
            yield row


def payments():
    due = {r["order_id"]: int(r["amount"]) for r in read("orders.csv", ["order_id", "amount"])}
    paid, seen = Counter(), set()
    for r in read("payments.csv", ["payment_id", "order_id", "amount"]):
        if r["payment_id"] in seen:
            raise ValueError(f"입금번호 중복 {r['payment_id']}")
        seen.add(r["payment_id"])
        paid[r["order_id"]] += int(r["amount"])
    print("[입금 대조] 주문 주문액 입금합계 차액 상태")
    for key in sorted(set(due) | set(paid)):
        gap = paid[key] - due.get(key, 0)
        state = ("주문없음" if key not in due else "미입금" if not paid[key]
                 else "부족" if gap < 0 else "초과" if gap > 0 else "일치")
        print(key, due.get(key, 0), paid[key], gap, state)


def stock():
    cols = ["sku", "on_hand", "reserved", "inbound", "target", "pack"]
    print("[발주 계산] 품목 예상가용 부족 묶음 발주수량")
    for r in read("stock.csv", cols):
        on, res, inc, target, pack = (int(r[c]) for c in cols[1:])
        if pack < 1:
            raise ValueError(f"{r['sku']} 포장 단위는 1 이상")
        available = on - res + inc
        short = max(0, target - available)
        packs = -(-short // pack)  # 올림 나눗셈
        print(r["sku"], available, short, packs, packs * pack)


def kits():
    need = Counter()
    for r in read("kit.csv", ["kit", "part", "qty"]):
        need[r["part"]] += int(r["qty"])
    boxes = defaultdict(Counter)
    for r in read("packed.csv", ["box", "part"]):
        boxes[r["box"]][r["part"]] += 1
    print("[키트 검수] 상자 결과")
    for box, got in sorted(boxes.items()):
        unknown = sorted(set(got) - set(need))
        if unknown:
            print(box, "미등록 부품", *unknown)
            continue
        lack, extra = need - got, got - need
        if not lack and not extra:
            print(box, "정상")
        else:
            print(box, "부족", *sorted(lack.elements()) or "-", "/ 초과", *sorted(extra.elements()) or "-")


if __name__ == "__main__":
    try:
        payments(); stock(); kits()
    except (ValueError, OSError, csv.Error) as err:
        sys.exit(f"중단: {err}")
```

CSV를 읽는 부분은 [Python 공식 csv 문서의 DictReader](https://docs.python.org/3/library/csv.html#csv.DictReader)를 따랐습니다. `utf-8-sig`로 여는 이유는 엑셀에서 저장한 CSV 맨 앞에 붙는 BOM 때문에 첫 열 이름이 달라지는 것을 막기 위해서입니다. `strict=True`는 따옴표가 잘못 닫힌 줄을 만나면 조용히 넘어가지 않고 오류를 냅니다.

## 실행 결과

```text
$ python3 order_check.py
[입금 대조] 주문 주문액 입금합계 차액 상태
A01 30000 30000 0 일치
A02 24000 20000 -4000 부족
A03 18000 0 -18000 미입금
A04 10000 12000 2000 초과
A99 0 5000 5000 주문없음
[발주 계산] 품목 예상가용 부족 묶음 발주수량
BOX 7 13 3 18
BAG 20 0 0 0
TAG 2 10 2 10
CUP 30 0 0 0
[키트 검수] 상자 결과
BX1 부족 B / 초과 -
BX2 정상
BX3 부족 B / 초과 A
```

![주문 마감 전 대조 결과: A01 분할 입금 3만 원 일치, A02 4천 원 부족, A03 미입금, A04 2천 원 초과, A99 주문 없음, BOX 3묶음 18개 발주, TAG 2묶음, BX1은 B 부족, BX3은 B 부족과 A 초과](/examples/reconcile-split-payments/order-check.svg)

결과를 읽는 방법입니다.

- **입금 대조의 차액**은 `입금합계 − 주문액`입니다. 음수는 덜 들어온 금액, 양수는 더 들어온 금액입니다. A99의 5천 원은 어느 주문에 속하는지 확인하기 전까지 다른 주문의 부족분에 보태지 않습니다.
- **발주 계산**에서 BOX는 예상 가용 7개, 목표 20개라 13개가 부족하고 6개 묶음 3개(18개)를 주문합니다. BAG는 입고 예정 15개 덕분에 발주가 필요 없습니다.
- **키트 검수**에서 BX2만 정상입니다. BX3은 개수로는 통과했을 상자입니다.

## 일부러 틀려 보기

같은 입금번호 `T02,A01,20000`을 입금표 맨 아래에 한 줄 더 붙여 실행했습니다. 터미널에 `중단: 입금번호 중복 T02`가 나오고 종료 코드 1로 끝났습니다. 추가한 줄을 지우고 다시 실행하니 위와 같은 결과로 돌아왔습니다.

`packed.csv`에 `BX4,X`를 넣으면 `BX4 미등록 부품 X`가 나옵니다. 재고표의 포장 단위를 0으로 바꾸면 `중단: BOX 포장 단위는 1 이상`에서 멈춥니다. 어떤 경우든 잘못된 입력을 고쳐 쓰지 않고 멈추게 한 것은, 업무 파일에서는 "왜 틀렸는지"를 사람이 확인해야 하기 때문입니다. 같은 입금번호가 두 번 있다면 원본 거래 내역과 먼저 대조하세요.

## 어디까지 맡길 수 있나

| 맡길 수 있다 | 사람이 해야 한다 |
| --- | --- |
| 주문별 입금 합계와 차액 계산 | 부족·초과 금액을 고객에게 안내 |
| 포장 단위에 맞춘 발주 수량 | 거래처 최소 주문량, 단가 협상 |
| 상자별 부족·초과 부품 표시 | 실제 상자를 열어 다시 확인 |

이 예제는 한 통화의 양의 정수 금액, 고유한 입금번호, 주문당 한 줄인 주문표만 처리합니다. 환불, 결제 수수료 차감, 한 번에 여러 주문을 결제한 경우는 별도 정산이 필요합니다. 스크립트는 결과를 화면에 보여 줄 뿐 환불·발주·배송을 실행하지 않습니다.

다음 편에서는 날짜 계산을 다룹니다. 계약 만료 7일 전 목록, 31일 청구의 짧은 달 처리, 자정을 넘긴 작업 시간처럼 달력 때문에 틀리기 쉬운 계산입니다. [업무 자동화 실습 2 · 날짜와 기한](/blog/renewal-window/)에서 이어집니다.
