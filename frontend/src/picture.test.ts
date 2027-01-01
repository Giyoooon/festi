import { describe, expect, it } from 'vitest';
import { halved } from './events';
import { lockArea, lockPlan, lockSize, wrap } from './picture';

const width = (s: string) => [...s].length;
describe('이미지', () => {
  it('낱말 사이에서 줄을 나누고 넘치면 … 로 끝낸다', () => {
    expect(wrap(width, 'STATION STARDUST', 10, 2)).toEqual(['STATION', 'STARDUST']);
    expect(wrap(width, '극동아시아타이거즈', 5, 2)).toEqual(['극동아시아', '타이거즈']);
    expect(wrap(width, '아주아주아주 긴 이름', 5, 1)).toEqual(['아주아주…']);
    expect(wrap(s => [...s.replaceAll('\u200b', '')].length, halved('극동아시아타이거즈'), 8, 2)).toEqual(['극동아시아', '타이거즈']);
    expect(wrap(width, '', 5, 1)).toEqual([]);
  });
  it('몇 개를 골라도 시계와 아래 단추 자리를 침범하지 않는다', () => {
    for (const android of [true, false]) for (const place of ['up', 'mid', 'down'] as const) for (let n = 1; n <= 60; n++) {
      const area = lockArea(android, place), p = lockPlan(n, area), used = p.shown * p.row + (p.shown - 1) * p.gap + (n > p.shown ? p.row : 0);
      expect(p.top + used).toBeLessThanOrEqual(area.bottom + 0.01);
      expect(p.row).toBeGreaterThanOrEqual(21.9);
      expect(p.top).toBeGreaterThanOrEqual(230); expect(area.bottom).toBeLessThanOrEqual(738); if (!android) expect(area.top / 844).toBeGreaterThan(0.27);
    }
  });
  it('휴대폰 화면의 실제 픽셀 크기로 만든다', () => {
    expect(lockSize(390, 844, 3)).toEqual([1170, 2532]);   // 아이폰 14
    expect(lockSize(402, 874, 3)).toEqual([1206, 2622]);   // 아이폰 16 Pro
    expect(lockSize(360, 780, 3)).toEqual([1080, 2340]);   // 갤럭시 S24
    expect(lockSize(780, 360, 3)).toEqual([1080, 2340]);   // 눕혀서 만들어도
    expect(lockSize(1920, 1080, 1)).toEqual([1170, 2532]);   // 컴퓨터
  });
});
