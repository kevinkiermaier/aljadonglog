---
title: "행사 안내문 발송·인쇄 전 파이썬 점검 5가지: 바뀐 줄, 라벨 줄바꿈, 명찰 배치, 확대 비율, 첨부 용량"
description: "행사 안내문을 다시 보내거나 인쇄물을 맡기기 전에 반복하는 확인을 파이썬 표준 라이브러리로 처리합니다. difflib로 바뀐 줄만 뽑고, textwrap으로 라벨 칸 넘침을 찾고, 명찰을 3칸씩 배치하고, Fraction으로 확대 비율을 비교하고, 첨부 파일 합계를 제한과 비교합니다."
pubDate: 2026-12-30
updated: 2027-01-01
series: "업무 자동화 실습 5 · 문서와 인쇄"
category: "자동화 스크립트"
tags: ["파이썬", "문서 비교", "인쇄", "difflib", "업무 자동화 실습"]
draft: false
order: 69
---

행사 안내문을 고쳐 다시 보낼 때 가장 많이 받는 질문은 "뭐가 바뀌었어요?"입니다. 인쇄소에 파일을 넘길 때는 라벨 글자가 칸을 넘지 않는지, 확대한 시안이 찌그러지지 않는지, 첨부 파일이 메일 제한을 넘지 않는지가 걸립니다. 파이썬으로 가상 안내문 두 판을 비교하니 바뀐 줄은 "시작 10시 → 11시"와 새로 생긴 "준비물 필기구" 두 가지였고, 120×80 시안을 180×124로 늘린 배너는 가로 3/2배, 세로 31/20배로 비율이 달랐습니다.

'업무 자동화 실습' 시리즈의 마지막 다섯 번째 편입니다. 예전에 안내문 변경, 진열대 라벨 줄바꿈, 명찰 인쇄 배치, 인쇄 배율, 첨부 용량을 따로 다룬 짧은 실습 다섯 편을 "발송·인쇄 전 점검"이라는 한 흐름으로 합쳤습니다.

## 준비물

- **Python 3.12 이상.** 명찰 배치에 쓰는 `itertools.batched`가 3.12에서 추가됐습니다. 결과는 2027년 1월 1일 macOS의 Python 3.15.3에서 실행했습니다.
- 표준 라이브러리 `difflib`, `textwrap`, `itertools`, `fractions`, `csv`만 씁니다.
- 가상 자료: [old.txt](/examples/brief-changes/old.txt), [new.txt](/examples/brief-changes/new.txt)(안내문 두 판), [labels.txt](/examples/brief-changes/labels.txt)(라벨 3개), [cards.txt](/examples/brief-changes/cards.txt)(명찰 번호 7개), [resize.csv](/examples/brief-changes/resize.csv)(시안 크기 2개).
- 같은 폴더에 `attach`라는 폴더를 만들고 메일에 붙일 파일을 넣습니다. 아래 결과는 크기가 620,000바이트와 430,000바이트인 가상 파일 두 개로 실행했습니다.

파일과 아래 코드(`doc_check.py`)를 한 폴더에 두고 `python3 doc_check.py`로 실행합니다.

## 문제 1. 안내문에서 바뀐 줄만 보내고 싶다

두 판을 나란히 놓고 눈으로 비교하면 한 글자 바뀐 줄을 놓치기 쉽습니다. `difflib.unified_diff`는 두 줄 목록을 비교해 지워진 줄은 `-`, 추가된 줄은 `+`로 표시합니다([difflib 공식 문서](https://docs.python.org/3/library/difflib.html#difflib.unified_diff), 2027년 1월 1일 확인). 앞뒤 문맥 줄 수를 정하는 `n=0`을 주면 바뀐 줄만 남습니다. 파일 이름 머리줄(`---`, `+++`)과 위치 정보 줄(`@@`)은 받는 사람에게 필요 없으니 걸러 냅니다.

결과를 그대로 메일에 붙이기보다는 "시작 시간이 10시에서 11시로 바뀌었고, 준비물에 필기구가 추가됐습니다"처럼 문장으로 옮기는 편이 읽는 사람에게 친절합니다. 스크립트는 빠뜨리지 않게 도와주는 역할입니다.

## 문제 2. 라벨 한 칸에 글자가 넘친다

진열대 라벨이 한 줄 12자, 두 줄까지 들어간다고 정했습니다. `textwrap.wrap`은 단어 단위로 줄을 나눠 줍니다. 여기서 두 옵션이 중요합니다. `break_long_words=False`는 칸보다 긴 단어를 억지로 자르지 않고, `break_on_hyphens=False`는 상품 코드의 하이픈에서 줄을 나누지 않습니다. 코드가 중간에 잘리면 다른 상품으로 읽힐 수 있기 때문입니다.

그 대신 판정을 두 가지로 나눴습니다. 나눈 줄이 두 줄을 넘으면 "줄 수 초과", 한 단어가 12자를 넘어 어떻게 해도 칸에 안 들어가면 "단어가 칸보다 김"입니다. 앞의 경우는 글자를 줄이거나 칸을 키우면 되고, 뒤의 경우는 표기 자체를 바꿔야 합니다. 이 예제는 영문·숫자 라벨 기준입니다. 한글은 글자 폭이 달라 같은 12자라도 실제 인쇄 폭이 다릅니다.

## 문제 3. 명찰 7장을 3칸씩 배치하면 마지막 줄은?

명찰 용지가 한 줄에 3칸이라면 7장은 3줄이 되고 마지막 줄에 2칸이 빕니다. `itertools.batched(목록, 3)`은 목록을 3개씩 묶어 주고, 마지막 묶음은 남은 개수만큼만 줍니다([itertools.batched 문서](https://docs.python.org/3/library/itertools.html#itertools.batched)). 빈칸을 `(빈칸)`으로 채워 보여 주면 인쇄 전에 용지 낭비와 순서를 한 번에 확인할 수 있습니다. 같은 번호가 두 번 있거나 빈 줄이 있으면 명찰이 두 장 나오거나 빈 명찰이 나오므로 멈춥니다.

## 문제 4. 확대한 시안이 찌그러졌다

가로 120, 세로 80인 시안을 180×124로 키웠습니다. 나눗셈을 소수로 하면 1.5와 1.55라서 "거의 같다"고 넘기기 쉽습니다. `fractions.Fraction`은 분수를 그대로 유지하므로 `3/2`와 `31/20`이 정확히 다르다는 것을 보여 줍니다. 비율이 다르면 인쇄소 설정에 따라 그림이 늘어나거나 가장자리가 잘립니다. 포스터(180×120)는 두 방향 모두 3/2라 일치합니다.

## 문제 5. 첨부 파일이 메일 제한을 넘는다

첨부 폴더의 파일 크기를 모두 더해 제한과 비교합니다. 코드의 `MAIL_LIMIT`은 예시로 정한 1,000,000바이트입니다. 메일 서비스마다 제한이 다르고, 첨부 파일은 전송할 때 인코딩 때문에 실제 크기보다 커질 수 있으니 사용하는 서비스의 기준을 직접 확인해 여유 있게 정하세요. 바로가기(심볼릭 링크)와 폴더는 세지 않습니다.

## 전체 코드

```python
"""행사 문서 발송·인쇄 전 점검 5종. Python 3.12 이상(itertools.batched 사용), 표준 라이브러리만."""
import csv
import sys
import textwrap
from difflib import unified_diff
from fractions import Fraction
from itertools import batched
from pathlib import Path

HERE = Path(__file__).resolve().parent
LABEL_WIDTH, LABEL_LINES = 12, 2
CARDS_PER_ROW = 3
MAIL_LIMIT = 1_000_000  # 바이트. 메일 서비스의 실제 제한은 따로 확인한다


def lines(name):
    return (HERE / name).read_text(encoding="utf-8-sig").splitlines()


def changes():
    print("[안내문 변경]")
    diff = unified_diff(lines("old.txt"), lines("new.txt"), "이전", "수정", n=0, lineterm="")
    body = [d for d in diff if d[:1] in "+-" and d[:3] not in ("+++", "---")]
    print(*body or ["변경 없음"], sep="\n")


def labels():
    print(f"[라벨 줄바꿈] 한 줄 {LABEL_WIDTH}자, {LABEL_LINES}줄까지")
    for text in lines("labels.txt"):
        parts = textwrap.wrap(text, LABEL_WIDTH, break_long_words=False, break_on_hyphens=False)
        too_long = any(len(p) > LABEL_WIDTH for p in parts)
        state = "단어가 칸보다 김" if too_long else "줄 수 초과" if len(parts) > LABEL_LINES else "통과"
        print(state, "|", " / ".join(parts))


def cards():
    names = lines("cards.txt")
    if len(set(names)) != len(names) or "" in names:
        raise ValueError("명찰 목록에 빈 줄이나 중복")
    print(f"[명찰 배치] {len(names)}장, 한 줄 {CARDS_PER_ROW}칸")
    for row in batched(names, CARDS_PER_ROW):
        print(*row, *["(빈칸)"] * (CARDS_PER_ROW - len(row)))


def resize():
    print("[확대 비율]")
    with (HERE / "resize.csv").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f, strict=True):
            w, h, nw, nh = (int(r[k]) for k in ("width", "height", "new_width", "new_height"))
            if min(w, h, nw, nh) <= 0:
                raise ValueError(f"{r['design']} 크기는 양수")
            a, b = Fraction(nw, w), Fraction(nh, h)
            print(r["design"], f"가로 {a} 세로 {b}", "일치" if a == b else "비율 다름 → 늘어나거나 잘림")


def attachments():
    files = sorted(p for p in (HERE / "attach").iterdir() if p.is_file() and not p.is_symlink())
    total = sum(p.stat().st_size for p in files)
    print(f"[첨부 용량] {len(files)}개 {total:,}B / 제한 {MAIL_LIMIT:,}B",
          f"→ {total - MAIL_LIMIT:,}B 초과" if total > MAIL_LIMIT else "→ 여유")


if __name__ == "__main__":
    try:
        changes(); labels(); cards(); resize(); attachments()
    except (ValueError, OSError, csv.Error) as err:
        sys.exit(f"중단: {err}")
```

## 실행 결과

```text
$ python3 doc_check.py
[안내문 변경]
-시작 10시
+시작 11시
+준비물 필기구
[라벨 줄바꿈] 한 줄 12자, 2줄까지
통과 | A-101 BLUE / PEN
줄 수 초과 | B-202 LARGE / PAPER / STORAGE BOX
단어가 칸보다 김 | C-303 / EXTRA-LARGE-CARDBOARD-BOX
[명찰 배치] 7장, 한 줄 3칸
N01 N02 N03
N04 N05 N06
N07 (빈칸) (빈칸)
[확대 비율]
포스터 가로 3/2 세로 3/2 일치
배너 가로 3/2 세로 31/20 비율 다름 → 늘어나거나 잘림
[첨부 용량] 2개 1,050,000B / 제한 1,000,000B → 50,000B 초과
```

![행사 문서 점검 결과: 안내문에서 시작 시간과 준비물 두 줄 변경, 라벨 B-202는 3줄로 줄 수 초과, C-303은 단어가 칸보다 김, 명찰 7장은 마지막 줄 빈칸 2개, 배너는 가로 3/2 세로 31/20으로 비율 다름, 첨부 합계는 50,000바이트 초과](/examples/brief-changes/doc-check.svg)

## 일부러 틀려 보기

명찰 목록 맨 아래에 이미 있는 `N03`을 한 줄 더 넣고 실행하면, 안내문과 라벨 결과를 출력한 뒤 `중단: 명찰 목록에 빈 줄이나 중복`에서 종료 코드 1로 멈춥니다. `resize.csv`의 크기에 0을 넣으면 `중단: 배너 크기는 양수`가 나옵니다. Python 3.11 이하에서 실행하면 `from itertools import batched` 줄에서 `ImportError`가 납니다. 그때는 `python3 --version`으로 버전을 확인하세요.

## 한계

| 처리한다 | 처리하지 않는다 |
| --- | --- |
| 텍스트 안내문의 줄 단위 비교 | 워드·한글·PDF 파일 내부 비교 |
| 영문·숫자 라벨의 글자 수 | 한글 폭, 글꼴에 따른 실제 인쇄 폭 |
| 가로·세로 비율 일치 여부 | 해상도(DPI), 재단 여백 |
| 첨부 파일 크기 합계 | 메일 서비스별 인코딩 후 크기 |

워드나 PDF 안내문이라면 먼저 텍스트로 저장한 뒤 비교하면 같은 방법을 쓸 수 있습니다.

## 시리즈를 마치며

다섯 편에서 다룬 문제는 모두 "두 목록을 비교하거나, 기준을 정해 나누는" 일이었습니다. 주문과 입금, 마감일과 기준일, 예약과 예약, 응답과 분모, 이전 판과 수정 판. 어떤 업무든 기준을 코드 맨 위 상수로 빼 두고, 이상한 입력에서는 멈추게 하고, 결과를 바로 실행하지 말고 먼저 보여 주게 만들면 같은 틀로 응용할 수 있습니다.

처음부터 보려면 [업무 자동화 실습 1 · 주문과 재고](/blog/reconcile-split-payments/)로 가세요. 이전 편은 [업무 자동화 실습 4 · 집계와 숫자](/blog/survey-count/)입니다.
