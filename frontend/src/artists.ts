// 좋아하는 가수가 나오는지 (순수 함수). 비교는 이 기기에서만 하고 가수 목록을 서버에 보내지 않는다
import { ALIASES } from './aliases';

/** 띄어쓰기·대소문자·기호를 뺀 이름 */
const plain = (name: string) => name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') || name;
const first = new Map(ALIASES.flatMap(names => names.map(n => [plain(n), plain(names[0])] as const)));
/** 같은 가수면 같은 값: 혁오 = HYUKOH, "Young K (DAY6)" = 영케이 */
export function artistKey(name: string): string {
  const whole = plain(name), bare = plain(name.replace(/\([^)]*\)/g, ''));
  return first.get(whole) ?? first.get(bare) ?? bare;
}
/** 가수 이름을 찾을 때 쓰는 모든 표기 */
const spellings = new Map(ALIASES.map(names => [plain(names[0]), names.map(plain)]));
export const matches = (name: string, typed: string) => { const q = typed.trim() ? plain(typed) : ''; return plain(name).includes(q) || !!spellings.get(artistKey(name))?.some(n => n.includes(q)); };

/** 공연 이름들에 나오는 좋아하는 가수. 내가 적은 이름과 순서로 돌려주고, 두 표기를 다 넣었어도 한 번만 센다 */
export function likedIn(names: Iterable<string>, artists: string[]): string[] {
  if (!artists.length) return [];
  const all = new Set<string>();
  for (const n of names) all.add(artistKey(n));
  return artists.filter(a => all.delete(artistKey(a)));
}
/** 이름 뒤에 붙는 이/가. 한글은 받침으로, 영어는 흔한 끝소리로 고른다 */
function subject(name: string): string {
  const c = name.trim().slice(-1), code = c.charCodeAt(0) - 0xac00;
  if (code >= 0 && code < 11172) return code % 28 ? '이' : '가';
  return /[LMNR136780lmnktpbg]/.test(c) ? '이' : '가';
}
export function likedText(liked: string[]): string {
  if (!liked.length) return '';
  const more = liked.length - 3;
  return '좋아하는 ' + (more > 0 ? liked.slice(0, 3).join(', ') + ` 외 ${more}명이` : liked.join(', ') + subject(liked[liked.length - 1])) + ' 나와요';
}
