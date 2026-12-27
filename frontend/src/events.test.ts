import { expect, it } from 'vitest';
import { groupEvents, isPopular, savesOf } from './events';

const t = (id: string, title: string, date: string | null, venue: string | null = null) => ({ id, title, date, venue, stages: 1, items: 1, thumb: [] });

it('같은 날 같은 이름은 한 공연으로 묶고, 중복과 날짜 없는 것은 뺀다', () => {
  const e = groupEvents([t('a', 'Spring Fest', '2027-05-15'), t('b', 'spring  fest', '2027-05-15', '한강'), t('a', 'Spring Fest', '2027-05-15'), t('c', 'Spring Fest', '2027-05-16'), t('d', 'X', null)]);
  expect(e.map(x => [x.date, x.venue, x.tables.map(y => y.id)])).toEqual([['2027-05-15', '한강', ['a', 'b']], ['2027-05-16', null, ['c']]]);
});

it('KOPIS 축제는 하는 날마다 넣고, 연도만 다른 같은 이름은 시간표와 묶는다', () => {
  const f = (title: string, from: string, to: string) => ({ id: title, title, from, to, venue: '홀' });
  const e = groupEvents([t('a', 'COUNTDOWN FANTASY 2026–2027', '2026-12-31')], [f('Countdown Fantasy', '2026-12-31', '2027-01-01'), f('긴 행사', '2026-12-01', '2027-02-28'), f('2026', '2026-12-05', '2026-12-05')]);
  expect(e.map(x => [x.date, x.title, x.tables.length, x.venue])).toEqual([['2026-12-31', 'COUNTDOWN FANTASY 2026–2027', 1, '홀'], ['2027-01-01', 'Countdown Fantasy', 0, '홀'], ['2026-12-01', '긴 행사', 0, '홀'], ['2026-12-05', '2026', 0, '홀']]);
});

it('같은 공연의 시간표들을 저장한 수를 더해 많이 저장했는지 본다', () => {
  const [a, b] = groupEvents([{ ...t('a', 'A', '2027-05-15'), saves: 2 }, { ...t('b', 'a', '2027-05-15'), saves: 1 }, t('a', 'A', '2027-05-15'), t('c', 'C', '2027-05-15')]);
  expect([savesOf(a), isPopular(a), savesOf(b), isPopular(b)]).toEqual([3, true, 0, false]);
});
