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
