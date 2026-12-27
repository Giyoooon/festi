# 디자인 — Figma 와 코드 대응표

Figma: https://www.figma.com/design/uFEumu3GqJ0SBmHOOdW9Ad (페이지: 1 기초, 2 컴포넌트, 3 화면)

자동 동기화는 없다. Figma 에서 고치면 이 표를 보고 코드에 옮기고, 코드에서 고치면 Figma 도 고친다. 이름은 양쪽에서 같이 바꾼다.

## 변수 (Figma `festi` 컬렉션 ↔ `frontend/src/style.css` `:root`)

| Figma | CSS | 쓰는 곳 |
|---|---|---|
| color/bg, panel, line, line-half | `--bg` `--panel` `--line` `--half` | 배경, 테두리, 격자 선 |
| color/text, text-muted | `--text` `--muted` | 글자 |
| color/on-color | `--on-color` | 색 블록 위 글자 |
| color/action | `--green` | 주 버튼, 링크, 개수 |
| color/pick | `--pick` | 선택 테두리, 겹침, 자정 |
| color/danger | `--danger` | 삭제 |
| stage/1~6 | `--c` | 데이터의 `stages[].color`, 없으면 `App.tsx` `FALLBACK_COLORS` 순서 |
| radius/xs~xl | `--r-xs`~`--r-xl` | 4, 6, 8, 10, 14px |
| space/* | (CSS 변수 없음) | 4~16px 간격 |

## 컴포넌트

| Figma | 코드 |
|---|---|
| Button | `.btn` `.primary` `.danger` `.clear` |
| Stage Header, Slot, Mark, Grid Column | `Grid.tsx` `.head` `.slot` `.mark` `.col` |
| Picks Header, Pick Card, Gap | `MyPicks.tsx` `.side-top` `.pick` `.gap` |
| Notice, Input, Toast | `.notice` `.row input` `.toast` |

Figma 의 ✓, ⚠ 는 글꼴에 없어서 아이콘(Icon/Check, Icon/Warning)으로 그렸다. 코드에서는 글자다.
