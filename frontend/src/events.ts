import type { Listed, Summary } from '../../shared/summary';

/** 같은 날 같은 이름의 시간표를 한 공연으로 묶은 것 */
export interface Event { key: string; date: string; title: string; venue: string | null; tables: (Summary | Listed)[] }

export function groupEvents(tables: (Summary | Listed)[]): Event[] {
  const map = new Map<string, Event>();
  for (const t of tables) {
    if (!t.date) continue;
    const key = t.date + '|' + t.title.toLowerCase().replace(/\s+/g, ''), e = map.get(key);
    if (!e) map.set(key, { key, date: t.date, title: t.title, venue: t.venue, tables: [t] });
    else if (!e.tables.some(x => x.id === t.id)) { e.tables.push(t); e.venue ??= t.venue; }
  }
  return [...map.values()];
}
