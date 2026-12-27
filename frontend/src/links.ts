// 주소 만들기·읽기 (순수 함수)
//   ?schedule=<id>            저장한 타임테이블. 없으면 기본 타임테이블
//   &picks=<공연 id,...>      고른 공연 공유 (읽기 전용으로 열림)
//   #edit=<토큰>              수정용 링크. # 뒤는 서버로 전송되지 않아 접속 기록에 남지 않는다
export interface Route { id: string | null; picks: string[] | null; editToken: string | null }

export function readRoute(href: string): Route {
  const url = new URL(href), picks = url.searchParams.get('picks');
  return {
    id: url.searchParams.get('schedule') || null,
    picks: picks === null ? null : picks.split(',').filter(Boolean),
    editToken: url.hash.match(/^#edit=([\w-]+)$/)?.[1] ?? null,
  };
}

export function makeLink(base: string, { id, picks, editToken }: Partial<Route>): string {
  const url = new URL(base);
  // id 는 모두 [A-Za-z0-9_-] 라 그대로 이어 붙여도 안전하다 (쉼표가 %2C 로 바뀌지 않게 직접 만듦)
  url.search = [id && 'schedule=' + id, picks && 'picks=' + picks.join(',')].filter(Boolean).join('&');
  url.hash = id && editToken ? 'edit=' + editToken : '';
  return url.href;
}
