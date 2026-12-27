// 좋아하는 가수가 나오는지 (순수 함수). 비교는 이 기기에서만 하고 가수 목록을 서버에 보내지 않는다
import { sameName } from '../../shared/my';

/** "Young K (DAY6)" 은 "Young K" 로도 찾는다 */
const keys = (name: string) => [sameName(name), sameName(name.replace(/\([^)]*\)/g, ''))];
/** 공연 이름들에 나오는 좋아하는 가수. 내가 적은 이름과 순서로 돌려준다 */
export function likedIn(names: Iterable<string>, artists: string[]): string[] {
  if (!artists.length) return [];
  const all = new Set<string>();
  for (const n of names) for (const k of keys(n)) all.add(k);
  return artists.filter(a => all.has(sameName(a)));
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
