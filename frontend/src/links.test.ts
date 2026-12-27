import { describe, expect, it } from 'vitest';
import { makeLink, readRoute, SAMPLE_ID } from './links';

const BASE = 'https://giyoooon.github.io/festi/?schedule=old&picks=x#edit=t';
const EMPTY = { page: 'home', id: null, view: null, picks: null, editToken: null };

describe('주소', () => {
  it('만든 주소를 읽으면 같은 값이 나온다', () => {
    const picks = makeLink(BASE, { id: 'Ab_-1', picks: ['s1-1530', 's2-0020'] });
    expect(picks).toBe('https://giyoooon.github.io/festi/?schedule=Ab_-1&picks=s1-1530,s2-0020');
    expect(readRoute(picks)).toEqual({ ...EMPTY, id: 'Ab_-1', picks: ['s1-1530', 's2-0020'] });
    expect(readRoute(makeLink(BASE, { id: 'a', editToken: 'T_-9' }))).toEqual({ ...EMPTY, id: 'a', editToken: 'T_-9' });
    expect(readRoute(makeLink(BASE, { id: 'a', view: 'map' }))).toEqual({ ...EMPTY, id: 'a', view: 'map' });
    expect(readRoute(makeLink(BASE, { page: 'calendar' })).page).toBe('calendar');
    expect(readRoute(makeLink(BASE, { page: 'past' })).page).toBe('past');
  });
  it('아무것도 없거나 모르는 값이면 메인', () => {
    expect(makeLink(BASE, {})).toBe('https://giyoooon.github.io/festi/');
    expect(readRoute(makeLink(BASE, { page: 'home' }))).toEqual(EMPTY);
    expect(readRoute('https://x.test/?page=zzz&view=zzz')).toEqual(EMPTY);
  });
  it('예전 선택 링크(schedule 없음)는 카운트다운 판타지로 열린다', () => {
    expect(readRoute('https://x.test/?picks=s1-1530').id).toBe(SAMPLE_ID);
  });
});
