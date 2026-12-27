import { expect, it } from 'vitest';
import { ALIASES } from './aliases';
import { artistKey, likedIn, likedText, matches } from './artists';

it('띄어쓰기·대소문자·괄호가 달라도 찾고, 일부만 같은 이름은 찾지 않는다', () => {
  expect(likedIn(['Dragon Pony', 'Young K (DAY6)', '혁오', '실리카겔'], ['young k', 'dragonpony', '혁', '실리카겔'])).toEqual(['young k', 'dragonpony', '실리카겔']);
  expect(likedIn(['혁오'], [])).toEqual([]);
});
it('문구의 조사를 맞춘다', () => {
  expect(['혁오', '실리카겔', 'LUCY', 'QWER', 'DJ Funkin Cat'].map(a => likedText([a]))).toEqual(['좋아하는 혁오가 나와요', '좋아하는 실리카겔이 나와요', '좋아하는 LUCY가 나와요', '좋아하는 QWER이 나와요', '좋아하는 DJ Funkin Cat이 나와요']);
  expect(likedText(['혁오', 'LUCY', 'ONEWE', '터치드', '산보'])).toBe('좋아하는 혁오, LUCY, ONEWE 외 2명이 나와요');
  expect(likedText([])).toBe('');
});
it('한글과 영어 표기를 같은 가수로 본다', () => {
  expect(likedIn(['HYUKOH', 'Silica Gel', 'can’t be blue', 'Young K (DAY6)'], ['혁오', '실리카겔', '캔트비블루', '영케이'])).toEqual(['혁오', '실리카겔', '캔트비블루', '영케이']);
  expect(likedIn(['혁오'], ['hyukoh', '혁오'])).toEqual(['hyukoh']);
  expect(artistKey('혁오')).not.toBe(artistKey('실리카겔'));
  expect([matches('혁오', 'hyuk'), matches('HYUKOH', '혁'), matches('혁오', ''), matches('혁오', 'luc')]).toEqual([true, true, true, false]);
});
it('표기 목록에서 한 이름이 두 가수에 들어가지 않는다', () => {
  const all = ALIASES.flat().map(n => n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
  expect(new Set(all).size).toBe(all.length);
  expect(ALIASES.every(x => x.length > 1)).toBe(true);
});
