// 한국의 공휴일 (순수 함수). 노동절·제헌절은 2026년부터 공휴일이다
/** 음력 명절의 양력 날짜: 설날, 부처님오신날, 추석. 2035년 뒤에는 더 적어야 한다 */
const LUNAR: Record<number, [string, string, string]> = {
  2025: ['01-29', '05-05', '10-06'],
  2026: ['02-17', '05-24', '09-25'],
  2027: ['02-07', '05-13', '09-15'],
  2028: ['01-27', '05-02', '10-03'],
  2029: ['02-13', '05-20', '09-22'],
  2030: ['02-03', '05-09', '09-12'],
  2031: ['01-23', '05-28', '10-01'],
  2032: ['02-11', '05-16', '09-19'],
  2033: ['01-31', '05-06', '09-08'],
  2034: ['02-19', '05-25', '09-27'],
  2035: ['02-08', '05-15', '09-16'],
};
/** 선거일이나 임시공휴일처럼 그해에만 쉬는 날. 정부가 정하면 여기에 적는다 */
const EXTRA: Record<string, string> = { '2025-01-27': '임시공휴일', '2025-06-03': '대통령 선거일', '2026-06-03': '지방선거일' };

const DAY = 86400_000, at = (d: string) => Date.parse(d + 'T00:00:00Z'), plus = (d: string, n: number) => new Date(at(d) + n * DAY).toISOString().slice(0, 10), dow = (d: string) => new Date(at(d)).getUTCDay();
/** 대체공휴일이 생기는 조건. both: 토·일요일, sun: 일요일만(명절), no: 없음. 다른 공휴일과 겹쳐도 생긴다(no 제외) */
type Rule = 'both' | 'sun' | 'no';

function build(y: number): Map<string, string> {
  const list: [string, string, Rule][] = [[`${y}-01-01`, '신정', 'no'], [`${y}-03-01`, '삼일절', 'both'], [`${y}-05-05`, '어린이날', 'both'], [`${y}-06-06`, '현충일', 'no'], [`${y}-08-15`, '광복절', 'both'], [`${y}-10-03`, '개천절', 'both'], [`${y}-10-09`, '한글날', 'both'], [`${y}-12-25`, '성탄절', 'both']];
  if (y >= 2026) list.push([`${y}-05-01`, '노동절', 'both'], [`${y}-07-17`, '제헌절', 'both']);
  if (LUNAR[y]) {
    const [seol, buddha, chu] = LUNAR[y].map(d => `${y}-${d}`);
    list.push([buddha, '부처님오신날', 'both']);
    for (const [d, name] of [[seol, '설날'], [chu, '추석']]) for (const n of [-1, 0, 1]) list.push([plus(d, n), n ? name + ' 연휴' : name, 'sun']);
  }
  const days = new Map<string, string>(Object.entries(EXTRA).filter(([d]) => d.startsWith(String(y))));
  const clashes: [string, string][] = [];
  for (const [d, name, rule] of list.sort((a, b) => a[0].localeCompare(b[0]))) {
    const w = dow(d);
    if (rule !== 'no' && (w === 0 || (w === 6 && rule === 'both') || days.has(d))) clashes.push([d, name]);
    days.set(d, days.has(d) ? `${days.get(d)}, ${name}` : name);
  }
  for (const [from, name] of clashes) {   // 그 뒤로 처음 오는, 쉬는 날이 아닌 날
    let d = plus(from, 1);
    while (days.has(d) || dow(d) === 0 || dow(d) === 6) d = plus(d, 1);
    days.set(d, `대체공휴일(${name.replace(' 연휴', '')})`);
  }
  return days;
}
const years = new Map<number, Map<string, string>>();
/** 공휴일 이름. 아니면 null */
export function holiday(d: string): string | null {
  const y = Number(d.slice(0, 4));
  if (!years.has(y)) years.set(y, build(y));
  return years.get(y)!.get(d) ?? null;
}
/** 날짜 색: 공휴일·일요일은 빨강, 토요일은 파랑 */
export const dayColor = (d: string): 'red' | 'blue' | null => (dow(d) === 0 || holiday(d) ? 'red' : dow(d) === 6 ? 'blue' : null);
