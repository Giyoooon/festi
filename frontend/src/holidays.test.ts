import { expect, it } from 'vitest';
import { dayColor, holiday } from './holidays';

const all = (y: number) => { const o: string[] = []; for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += 86400_000) { const d = new Date(t).toISOString().slice(0, 10); if (holiday(d)) o.push(d.slice(5)); } return o.join(' '); };
it('2027년은 정부가 발표한 월력요항과 같다 (24일)', () => {
  expect(all(2027)).toBe('01-01 02-06 02-07 02-08 02-09 03-01 05-01 05-03 05-05 05-13 06-06 07-17 07-19 08-15 08-16 09-14 09-15 09-16 10-03 10-04 10-09 10-11 12-25 12-27');
  expect(holiday('2027-02-09')).toBe('대체공휴일(설날)');
});
it('2026년: 추석 연휴가 토요일이어도 대체공휴일이 없고, 현충일도 없다', () => {
  expect(all(2026)).toBe('01-01 02-16 02-17 02-18 03-01 03-02 05-01 05-05 05-24 05-25 06-03 06-06 07-17 08-15 08-17 09-24 09-25 09-26 10-03 10-05 10-09 12-25');
});
it('두 공휴일이 겹치면 하루를 더 쉬고, 2025년에는 노동절과 제헌절이 없다', () => {
  expect([holiday('2025-05-05'), holiday('2025-05-06'), holiday('2028-10-05')]).toEqual(['어린이날, 부처님오신날', expect.stringContaining('대체공휴일'), expect.stringContaining('대체공휴일')]);
  expect([holiday('2025-05-01'), holiday('2025-07-17')]).toEqual([null, null]);
});
it('날짜 색', () => { expect(['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'].map(dayColor)).toEqual(['red', 'blue', 'red', null]); });
