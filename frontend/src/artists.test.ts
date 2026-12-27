import { expect, it } from 'vitest';
import { likedIn, likedText } from './artists';

it('띄어쓰기·대소문자·괄호가 달라도 찾고, 일부만 같은 이름은 찾지 않는다', () => {
  expect(likedIn(['Dragon Pony', 'Young K (DAY6)', '혁오', '실리카겔'], ['young k', 'dragonpony', '혁', '실리카겔'])).toEqual(['young k', 'dragonpony', '실리카겔']);
  expect(likedIn(['혁오'], [])).toEqual([]);
});
it('문구의 조사를 맞춘다', () => {
  expect(['혁오', '실리카겔', 'LUCY', 'QWER', 'DJ Funkin Cat'].map(a => likedText([a]))).toEqual(['좋아하는 혁오가 나와요', '좋아하는 실리카겔이 나와요', '좋아하는 LUCY가 나와요', '좋아하는 QWER이 나와요', '좋아하는 DJ Funkin Cat이 나와요']);
  expect(likedText(['혁오', 'LUCY', 'ONEWE', '터치드', '산보'])).toBe('좋아하는 혁오, LUCY, ONEWE 외 2명이 나와요');
  expect(likedText([])).toBe('');
});
