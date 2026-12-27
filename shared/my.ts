// 로그인하면 계정에 남는 마이 데이터: 좋아하는 가수, 내 시간표 목록, 고른 공연. 화면과 서버가 같이 쓴다
// 수정 토큰은 넣지 않는다 (서버에는 해시만 두는 규칙을 지키려고)
import type { Summary, Thumb } from './summary';

/** library 가 null 이면 내 시간표를 아직 건드린 적이 없는 것 (처음 들어 있는 카운트다운 판타지 그대로) */
export interface MyData { artists: string[]; library: Summary[] | null; picks: Record<string, string[]> }
export class InvalidMy extends Error {}

const bad = (what: string): never => { throw new InvalidMy('마이 데이터가 올바르지 않습니다: ' + what); };
const text = (v: unknown, max: number, what: string): string => (typeof v === 'string' && v.length > 0 && v.length <= max ? v : bad(what));
const orNull = (v: unknown, max: number, what: string) => (v === null ? null : text(v, max, what));
const list = (v: unknown, max: number, what: string): unknown[] => (Array.isArray(v) && v.length <= max ? v : bad(what));
const num = (v: unknown, max: number, what: string): number => (typeof v === 'number' && v >= 0 && v <= max ? v : bad(what));
const id = (v: unknown): string => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : bad('시간표 번호'));
const obj = (v: unknown, what: string) => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : bad(what));

const thumb = (v: unknown): Thumb => list(v, 4, '그림').map(c => {
  const o = obj(c, '그림'), color = text(o.color, 7, '색');
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) bad('색');
  return { color, bars: list(o.bars, 12, '그림').map(b => { const [a, h] = list(b, 2, '그림'); return [num(a, 100, '그림'), num(h, 100, '그림')]; }) };
});

/** 아는 필드만 골라 담는다 */
export function parseMy(input: unknown): MyData {
  const o = obj(input, '형식');
  return {
    artists: list(o.artists, 500, '가수').map(a => text(a, 100, '가수')),
    library: o.library === null ? null : list(o.library, 300, '내 시간표').map(v => {
      const s = obj(v, '내 시간표');
      return { id: id(s.id), title: text(s.title, 200, '제목'), date: orNull(s.date, 10, '날짜'), venue: orNull(s.venue, 200, '장소'), stages: num(s.stages, 100, '스테이지'), items: num(s.items, 1000, '공연'), thumb: thumb(s.thumb) };
    }),
    picks: Object.fromEntries(list(Object.entries(obj(o.picks, '고른 공연')), 500, '고른 공연').map(e => { const [k, v] = e as [string, unknown]; return [id(k), list(v, 500, '고른 공연').map(p => text(p, 100, '고른 공연'))]; })),
  };
}

/** 띄어쓰기와 대소문자를 무시하고 비교 */
export const sameName = (name: string) => name.toLowerCase().replace(/\s+/g, '');

/** 두 곳의 데이터를 합친다. 어느 쪽에 있던 것도 버리지 않는다 */
export function mergeMy(saved: MyData, here: MyData): MyData {
  const names = new Set(saved.artists.map(sameName)), ids = new Set(saved.library?.map(x => x.id));
  const picks = { ...saved.picks };
  for (const [k, v] of Object.entries(here.picks)) picks[k] = [...new Set([...(picks[k] ?? []), ...v])];
  return {
    artists: [...saved.artists, ...here.artists.filter(a => !names.has(sameName(a)))],
    library: saved.library && here.library ? [...saved.library, ...here.library.filter(x => !ids.has(x.id))] : saved.library ?? here.library,
    picks,
  };
}
