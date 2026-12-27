import { describe, expect, it } from 'vitest';
import { addMonth, dday, isPast, longDate, monthDays } from './dates';

describe('날짜', () => {
  it('요일과 D-day', () => {
    expect(longDate('2026-12-31')).toBe('2026.12.31 목');
    expect([dday('2026-12-31', '2026-12-27'), dday('2026-12-31', '2026-12-31'), dday('2026-12-31', '2027-01-02')]).toEqual(['D-4', 'D-DAY', 'D+2']);
  });
  it('밤새 하는 행사는 다음 날까지 지난 것이 아니다', () => {
    expect([isPast('2026-12-31', '2027-01-01'), isPast('2026-12-31', '2027-01-02'), isPast(null, '2027-01-02')]).toEqual([false, true, false]);
  });
  it('달력 칸', () => {
    expect([addMonth('2026-12', 1), addMonth('2027-01', -1)]).toEqual(['2027-01', '2026-12']);
    const d = monthDays('2026-12');
    expect([d.length, d[0], d.at(-1)]).toEqual([35, '2026-11-29', '2027-01-02']);
    expect(monthDays('2026-02')).toHaveLength(28);   // 일요일에 시작해 토요일에 끝나는 달
  });
});
