import { expect, it } from 'vitest';
import { widgetData } from './native';
import { SAMPLE } from './storage';

it('위젯에 넘길 내용: 날짜 있는 시간표만, 스테이지마다 색', () => {
  const { events } = widgetData([{ id: 'a', tt: SAMPLE, picks: ['s1-1930'] }, { id: 'b', tt: { ...SAMPLE, date: null }, picks: [] }, { id: 'c', tt: null, picks: [] }]);
  expect(events.map(e => e.id)).toEqual(['a']);
  expect(events[0].picks).toEqual(['s1-1930']);
  expect(Object.keys(events[0].colors)).toEqual(SAMPLE.stages.map(s => s.id));
  expect(Object.values(events[0].colors).every(c => /^#[0-9a-f]{6}$/i.test(c))).toBe(true);
});
