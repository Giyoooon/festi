import type { Festival } from '../../shared/festival';
import type { Listed, Summary } from '../../shared/summary';

/** 같은 날 같은 이름의 시간표를 한 공연으로 묶은 것. KOPIS 에만 있으면 tables 가 비어 있다 */
export interface Event { key: string; date: string; title: string; venue: string | null; tables: (Summary | Listed)[] }

const LONGEST = 10;   // 이보다 긴 행사는 첫날에만 표시한다
/** 띄어쓰기·기호·연도를 빼고 비교한다: "COUNTDOWN FANTASY 2026–2027" = "Countdown Fantasy" */
const plain = (title: string) => { const s = title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); return s.replace(/20\d\d/g, '') || s; };
function days(from: string, to: string): string[] {
  const start = Date.parse(from + 'T00:00:00Z'), n = Math.round((Date.parse(to + 'T00:00:00Z') - start) / 86400_000) + 1;
  return Array.from({ length: n > LONGEST ? 1 : n }, (_, i) => new Date(start + i * 86400_000).toISOString().slice(0, 10));
}

export function groupEvents(tables: (Summary | Listed)[], festivals: Festival[] = []): Event[] {
  const map = new Map<string, Event>();
  const at = (date: string, title: string, venue: string | null) => {
    const key = date + '|' + plain(title), e = map.get(key) ?? { key, date, title, venue, tables: [] };
    map.set(key, e); e.venue ??= venue;
    return e;
  };
  for (const t of tables) {
    if (!t.date) continue;
    const e = at(t.date, t.title, t.venue);
    if (!e.tables.some(x => x.id === t.id)) e.tables.push(t);
  }
  for (const f of festivals) for (const d of days(f.from, f.to)) at(d, f.title, f.venue);
  return [...map.values()];
}

/** 이만큼 저장하면 달력에 표시한다. 이용자가 늘면 올릴 것 */
export const POPULAR_SAVES = 3;
/** 그 공연의 시간표들을 저장한 사람 수 */
export const savesOf = (e: Event) => e.tables.reduce((n, t) => n + ('saves' in t ? t.saves : 0), 0);
export const isPopular = (e: Event) => savesOf(e) >= POPULAR_SAVES;

/** 달력 칸에 넣을 짧은 이름. 회차·연도·지역 표시와 부제를 빼고, 남는 이름이 충분하면 끝의 "페스티벌"도 뺀다 */
export function shortTitle(title: string): string {
  const s = title.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/제\s*\d+\s*회/g, ' ').replace(/20\d\d(\s*[-–~]\s*(20)?\d\d)?/g, ' ').replace(/vol\.?\s*\d+/gi, ' ').replace(/\s+/g, ' ').trim();
  const main = s.split(/\s*[:：]\s*/)[0].trim(), bare = main.replace(/\s*(뮤직\s*)?(페스티벌|페스타|축제|festival|festa)$/i, '').trim();
  return (bare.length >= 4 ? bare : main) || title;
}

/** 좁은 칸에서 줄이 바뀔 자리(보이지 않는 글자)를 넣는다. 민트|페스타 처럼 흔한 말 앞에서 먼저 나누고, 그래도 길게 붙은 한글은 세네 자 뒤에서 */
export const breakable = (s: string) => s
  .replace(/([가-힣])(?=(페스타|페스티벌|페스트|원먼스|뮤직|재즈|콘서트|음악|축제|싱어))/g, '$1\u200b').replace(/(COUNT|STREET)(?=[A-Z])/gi, '$1\u200b')
  .replace(/[가-힣]{5,}/g, w => (w.length === 5 ? w.slice(0, 3) + '\u200b' + w.slice(3) : w.replace(/.{4}(?=.{2})/g, '$&\u200b')));

/** 긴 한글 낱말이 두 줄이 될 때 끝 글자만 떨어지지 않게 가운데에 줄이 바뀔 자리를 넣는다: 극동아시아|타이거즈 */
export const halved = (s: string) => s.replace(/[가-힣]{7,}/g, w => { const n = Math.ceil(w.length / 2); return w.slice(0, n) + '\u200b' + w.slice(n); });
