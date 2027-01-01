import { describe, expect, it } from 'vitest';
import { lockPlan, wrap } from './picture';

const width = (s: string) => [...s].length;
describe('이미지', () => {
  it('낱말 사이에서 줄을 나누고 넘치면 … 로 끝낸다', () => {
    expect(wrap(width, 'STATION STARDUST', 10, 2)).toEqual(['STATION', 'STARDUST']);
    expect(wrap(width, '극동아시아타이거즈', 5, 2)).toEqual(['극동아시아', '타이거즈']);
    expect(wrap(width, '아주아주아주 긴 이름', 5, 1)).toEqual(['아주아주…']);
    expect(wrap(width, '', 5, 1)).toEqual([]);
  });
  it('몇 개를 골라도 시계와 아래 단추 자리를 침범하지 않는다', () => {
    for (let n = 1; n <= 60; n++) {
      const p = lockPlan(n), used = p.shown * p.row + (p.shown - 1) * p.gap + (n > p.shown ? p.row : 0);
      expect(p.top + used).toBeLessThanOrEqual(738.01);
      expect(p.row).toBeGreaterThanOrEqual(23);
    }
  });
});
