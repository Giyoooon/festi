# 디자인 — Figma 와 코드 대응표

Figma: https://www.figma.com/design/uFEumu3GqJ0SBmHOOdW9Ad (페이지: 1 기초, 2 컴포넌트, 3 화면)

코드에서 바뀐 디자인은 `design/figma-plugin/` 플러그인으로 옮긴다(MCP 는 무료 요금제에서 한 달 20번뿐). Figma 데스크톱 앱 → Plugins → Development → Import plugin from manifest. 실행 전 버전 기록을 남기고, 다시 실행하면 플러그인이 만든 `390 / ` 화면과 Calendar Cell, Logo, Login Note 만 새로 그린다.

자동 동기화는 없다. Figma 에서 고치면 이 표를 보고 코드에 옮기고, 코드에서 고치면 Figma 도 고친다. 이름은 양쪽에서 같이 바꾼다.

## 변수 (Figma `festi` 컬렉션 ↔ `frontend/src/style.css` `:root`)

| Figma | CSS | 쓰는 곳 |
|---|---|---|
| color/bg, panel, line, line-half | `--bg` `--panel` `--line` `--half` | 배경, 테두리, 격자 선 |
| color/text, text-muted | `--text` `--muted` | 글자 |
| color/text-soft | `--soft` | "좋아하는 …가 나와요" 문구(밝은 회색) |
| color/on-color | `--on-color` | 색 블록 위 글자 |
| color/action | `--green` | 주 버튼, 켜진 아이콘, 테두리. 글자에는 쓰지 않음 |
| color/pick | `--pick` | 선택 테두리, 하트, 겹침·자정 선. 글자에는 쓰지 않음 |
| color/danger | `--danger` | 삭제 |
| color/holiday, saturday | `--red` `--blue` | 달력의 일요일·공휴일, 토요일 |
| stage/1~6 | `--c` | 데이터의 `stages[].color`, 없으면 `App.tsx` `FALLBACK_COLORS` 순서 |
| radius/xs~xl | `--r-xs`~`--r-xl` | 4, 6, 8, 10, 14px |
| space/* | (CSS 변수 없음) | 4~16px 간격 |

## 컴포넌트

| Figma | 코드 |
|---|---|
| Button | `.btn` `.primary` `.danger` `.clear` |
| Stage Header Fit, Slot, Mark | `Grid.tsx` `.head` `.slot` `.mark` |
| Pick Item, Gap Item | `MyPicks.tsx` `.pick` `.gap` |
| Tab Bar, App Bar, Sheet Header, Dialog, Mini Timetable, Timetable Row, My Timetable Card | `ui.tsx` `TabBar` `AppBar` `Sheet` `Confirm` `Mini` `TimetableRow` `HeroCard` |
| Calendar Day, Event Row | `Calendar.tsx` `.day` `.event-row` |
| Field, Toggle Row, Review Row | `Editor.tsx` `.form label` `.switch` `.item-row` |
| Toast, Toast Action | `toast.tsx` |

Figma 의 ✓, ⚠ 는 글꼴에 없어서 아이콘(Icon/Check, Icon/Warning)으로 그렸다. 코드에서는 글자다.

## 여러 페스티벌 앱

하단 메뉴는 캘린더, 메인, 마이 세 개다. Figma `3 화면` 의 아래 줄에 있다.

| 화면 | 쓰는 컴포넌트 |
|---|---|
| 메인 (시간표 있음 / 없음) | My Timetable Card, Add Timetable, Chip, Timetable Row |
| 캘린더, 공연 누름 | Calendar Day, Event Row, Timetable Row |
| 마이 | Artist Chip, Timetable Row |
| 시간표 추가 (직접 / 캘린더에서) | App Bar, Field, Photo Upload, Toggle Row |
| 인식 결과 확인 | Chip, Review Row |
| 시간표 (한눈에 / 크게 / 다른 사람 것) | Timetable Bar, View Toggle, Icon Button, Stage Header Fit, Slot |
| 내 타임테이블 | Sheet Header, Pick Item, Gap Item |
| 약도 (전체 / 확대) | App Bar, Icon/Plus, Icon/Minus |
| 저장 직후, 더보기 | Sheet Header, Button |
| 인식 중, 나가기 확인 | App Bar, Dialog |

- Slot 크기: S = 한눈에(1시간 36px), M = 크게(1시간 84px), L = PC(1시간 120px)
- 휴대폰 "크게"의 스테이지 머리글에는 홀(찾아갈 곳)을 13px 굵게 같이 보여 준다. "한눈에"에는 넣지 않는다
- 휴대폰 "크게"의 이벤트 표시(COUNTDOWN EVENT 등)는 9px. 두 줄이 되어도 10분 뒤 공연 칸과 겹치지 않아야 한다
- 공연 칸(사용자 결정, 2027-01-01: 전부 보여 주고 고른 것만 강조, 햇빛과 어두운 실내에서 모두 읽히게): 고르지 않은 것은 `--slot` 무채색 + 왼쪽 3px 스테이지 색 막대 + 흰 글자, 고른 것은 스테이지 색으로 꽉 채우고 흰 테두리 1.5px + 검은 글자 + ✓. 바탕은 완전한 검정. 시간표 글자의 명암비는 7:1 이상을 지킨다. 저장하는 이미지(`picture.ts`)도 같은 색을 쓰니 같이 바꿀 것
- Figma 변수 stage-tint/1~6 은 이제 `--slot` 과 같은 무채색이다. 왼쪽 막대와 흰 테두리는 Figma 컴포넌트에 아직 없다. color/pick-tint 는 겹침색 20%를 `--panel` 에 섞은 색
- 이름이 `이전/` 으로 시작하는 컴포넌트와 화면은 예전 디자인이다. 코드에는 더 이상 없다

- 썸네일(Mini Timetable)은 스테이지 색과 공연 시간으로 그린다. 포스터는 쓰지 않는다
- 공통 컴포넌트: Tab Bar, Section Header, Icon/*
- 화면 속 봄밤 페스티벌 같은 이름과 저장 수는 예시다. 실제 행사가 아니다
- 마이의 로그인 안내(Login Note): 로그인 전에만 "좋아하는 가수" 위에 둔다. 단추는 카카오가 배포한 이미지(`assets/kakao-login.png`)를 그대로 쓰고 색·모양을 바꾸지 않는다. Figma: Login Note, `390 / 마이 (로그인 전)`
- 로고: `design/logo/`. 시간표 칸을 쌓은 F, 색은 스테이지 초록·하늘과 선택 분홍, 바탕 #0b0d0c. 탭 아이콘(`frontend/public/favicon.svg`)과 홈 화면 아이콘도 같은 그림. Figma: Logo/Icon, Logo/Wordmark
- 글자색: 형광색(초록·분홍·스테이지 색)은 글자에 쓰지 않는다. 글자는 `--text`, `--soft`, `--muted`, 경고는 `--danger` 만(사용자 결정, 2026-12-27: 눈이 아픔). 아래에서 올라오는 창의 제목은 한 줄, 넘치면 …. Figma 도 같음
- 지난 공연: 마이에는 최근 3개만, 4개부터 "자세히 보기"로 별도 화면(`Past.tsx`, App Bar + 해마다 Section Header + Timetable Row). Figma: `390 / 지난 공연`, `390 / 마이 (지난 공연 3개)`
- 테두리가 있는 것은 안쪽을 넉넉히 비운다(사용자 의견: 너무 좁음). 카드 18px, 단추·입력칸 옆 16px
- 캘린더: 날짜보다 공연 이름이 중요하다(사용자 결정). 날짜 칸(높이 최대 76px, 화면이 낮으면 줄어듦)에는 날짜와 같은 12px 로 짧게 줄인 이름(`events.ts` `shortTitle`)을 세 줄까지 넣고, 나머지는 날짜 옆에 +n. 굵은 흰 글자는 시간표가 있는 공연, 회색은 아직 없는 공연. 좋아하는 가수가 나오는 날은 하트, 저장이 많은 공연(`POPULAR_SAVES`)이 있는 날은 초록 테두리. 달력은 고정하고 아래 목록만 넘기며(스크롤 막대·구분선 없음) 출처는 메뉴 바로 위에 고정(사용자 결정). Figma: Calendar Cell, `390 / 캘린더`. 일요일·공휴일은 `--red`, 토요일은 `--blue`(형광이 아닌 옅은 색), 공휴일은 `holidays.ts`
- 시간표: 행사 중에는 현재 시각을 분홍 선으로 긋는다. "크게"는 열 때 한 번만 그 위치로 옮긴다
- 누를 수 없는 저장·다음 단추 위에는 무엇이 빠졌는지 한 줄로 쓴다
- 오프라인 준비 완료: 저장한 시간표의 "한눈에/크게"와 약도 단추 사이, 12px `--muted` + 초록 체크. 자세한 안내는 마이 맨 아래 "인터넷이 안 될 때". Figma 에는 아직 없다
- 이미지로 저장(`PictureSheet.tsx`): "잠금 · 내 공연", "잠금 · 전체", "확대용" 세 가지. 잠금화면용 둘은 바탕이 완전한 검정이고, 글 자리는 높이 844 기준 아이폰 326~728(사용자 아이폰 캡처에서 잰 값, "위로"는 236부터), 안드로이드 270~640(아직 실제 기기로 확인 못 함) 이고 위·아래로 옮길 수 있다. 미리보기에만 시계와 단추를 흐리게 겹친다. 많이 고르면 한 줄씩 줄여 그리고, 그래도 넘치면 "외 N개". Figma 에는 아직 없다
- 휴대폰 "한눈에"의 긴 이름은 칸 높이가 24px 이상이면 두 줄까지 보여 준다. 아이폰 홈 화면 앱은 상태 막대 아래가 흐려져서 제목을 16px 내린다
- "잠금 · 전체"(사용자 결정, 2027-01-01: 시간 포함): 칸마다 이름 아래에 시작–끝 시간, 30분 공연은 이름 오른쪽에. 30분마다 점선 눈금. 그림은 멈춰 있어 지금 시각 막대는 넣지 않는다(저장한 시각에 멈춘 막대는 틀린 정보가 된다). 움직이는 막대는 위젯에서
- 아이폰 위젯(`ios/Shared/Views.swift`): Figma 2 컴포넌트의 `Widget/Lock Strip`(172×76, `ios/Shared/Strip.swift`, 왼쪽 막대가 지금이고 오른쪽으로 85분, 스테이지 세 줄, 공연 시간은 늘 표시(사용자 결정), State = Now, Evening, Start, Late), `Widget/Lock`(172×76, 내 공연, State = Now, Next, Before, Empty), `Widget/Board`(364×382), 3 화면의 `402 / 위젯 · 잠금화면`, `402 / 위젯 · 홈 화면`. 플러그인의 `widgets()` 가 같은 것을 다시 그린다. Figma 글꼴은 IBM Plex Sans KR·Chakra Petch 지만 실제 위젯은 아이폰 기본 글꼴이다. 변수에 묶은 색은 색의 투명도가 먹지 않으니 도형 투명도를 쓸 것

## 컴포넌트 규칙 (2027-01-01 고도화)

- 상태는 모든 곳에서 같은 모양: 평소 = 무채색 + 왼쪽 스테이지 색, 고름·지금 = 스테이지 색 + 흰 테두리 + 검은 글자, 끝남 = 어둡게(글자 `#a5afaa`). 내 타임테이블의 카드도 시간표의 칸과 같다. 색만으로 구분하지 않는다(✓, 시각)
- 현재 시각 막대는 글자 위에 그리지 않는다. 웹은 칸 바탕(`--at`), 위젯은 막대로 나뉜 두 쪽 중 넓은 쪽에 글자
- 보조 단추·칩은 테두리 대신 면(`--raise`). 점선 테두리는 "새로 추가"에만
- 누르면 0.12초 안에 반응(살짝 작아짐). `:hover` 는 `@media (hover:hover)` 안에서만. 나타나는 것은 ease-out
- 위젯 글자는 11pt 이상(애플 권장). 지킬 수 없으면 정보를 줄이거나 시간대를 자른다. 전체 시간표 위젯과 잠금화면의 시간(9.5pt)만 예외. 잠금화면의 고른 칸은 검은 글자 대신 글자를 뚫는다(iOS 가 색을 바꿔도 남게)
- 시간이 잘린 칸은 잘린 쪽 모서리를 세워 이어진다는 것을 보인다
- 지금 시간대 위젯(`ios/Shared/Window.swift`): `Widget/Window`(큰 크기, 3시간), `Widget/Strip`(중간 크기, 2시간). 상태표: `State/Slot`, `State/Pick Card`, `State/Control`. 화면: `402 / 위젯 · 지금 시간대`, `390 / 내 타임테이블 · 지금`. 변수 `color/raise` = `--raise`
