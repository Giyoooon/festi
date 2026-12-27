import { describe, expect, it } from 'vitest';
import { makeLink, readRoute } from './links';

const BASE = 'https://giyoooon.github.io/festi/?schedule=old&picks=x#edit=t';

describe('주소', () => {
  it('만든 주소를 읽으면 같은 값이 나온다', () => {
    const picks = makeLink(BASE, { id: 'Ab_-1', picks: ['s1-1530', 's2-0020'] });
    expect(picks).toBe('https://giyoooon.github.io/festi/?schedule=Ab_-1&picks=s1-1530,s2-0020');
    expect(readRoute(picks)).toEqual({ id: 'Ab_-1', picks: ['s1-1530', 's2-0020'], editToken: null });
    expect(readRoute(makeLink(BASE, { id: 'a', editToken: 'T_-9' }))).toEqual({ id: 'a', picks: null, editToken: 'T_-9' });
  });
  it('아무것도 없으면 기본 주소', () => {
    expect(makeLink(BASE, {})).toBe('https://giyoooon.github.io/festi/');
    expect(readRoute(makeLink(BASE, {}))).toEqual({ id: null, picks: null, editToken: null });
  });
});
