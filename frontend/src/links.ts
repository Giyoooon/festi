// 주소 만들기·읽기 (순수 함수)
//   (없음) | ?page=calendar|my|past|add     메인, 캘린더, 마이, 지난 공연, 시간표 추가
//   ?schedule=<id>                     시간표
//   &view=map|edit|items               약도, 제목·일정 수정, 공연 수정
//   &picks=<공연 id,...>               고른 공연 공유 (읽기 전용으로 열림)
//   #edit=<토큰>                       수정용 링크. # 뒤는 서버로 전송되지 않아 접속 기록에 남지 않는다
export const SAMPLE_ID = 'countdown-2026';   // 앱에 들어 있는 시간표
export type Page = 'home' | 'calendar' | 'my' | 'past' | 'add';
export type View = 'map' | 'edit' | 'items';
export interface Route { page: Page; id: string | null; view: View | null; picks: string[] | null; editToken: string | null }

const oneOf = <T extends string>(v: string | null, all: readonly T[]): T | null => (all.includes(v as T) ? v as T : null);

export function readRoute(href: string): Route {
  const url = new URL(href), q = url.searchParams, picks = q.get('picks');
  return {
    page: oneOf(q.get('page'), ['calendar', 'my', 'past', 'add'] as const) ?? 'home',
    // 예전에는 schedule 없이 picks 만 있으면 기본 시간표(카운트다운 판타지)의 선택이었다
    id: q.get('schedule') || (picks === null ? null : SAMPLE_ID),
    view: oneOf(q.get('view'), ['map', 'edit', 'items'] as const),
    picks: picks === null ? null : picks.split(',').filter(Boolean),
    editToken: url.hash.match(/^#edit=([\w-]+)$/)?.[1] ?? null,
  };
}

export function makeLink(base: string, { page, id, view, picks, editToken }: Partial<Route>): string {
  const url = new URL(base);
  // id 는 모두 [A-Za-z0-9_-] 라 그대로 이어 붙여도 안전하다 (쉼표가 %2C 로 바뀌지 않게 직접 만듦)
  url.search = [page && page !== 'home' && 'page=' + page, id && 'schedule=' + id, view && 'view=' + view, picks && 'picks=' + picks.join(',')].filter(Boolean).join('&');
  url.hash = id && editToken ? 'edit=' + editToken : '';
  return url.href;
}
