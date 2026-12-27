import { expect, it } from 'vitest';
import { groupEvents } from './events';

const t = (id: string, title: string, date: string | null, venue: string | null = null) => ({ id, title, date, venue, stages: 1, items: 1, thumb: [] });

it('같은 날 같은 이름은 한 공연으로 묶고, 중복과 날짜 없는 것은 뺀다', () => {
  const e = groupEvents([t('a', 'Spring Fest', '2027-05-15'), t('b', 'spring  fest', '2027-05-15', '한강'), t('a', 'Spring Fest', '2027-05-15'), t('c', 'Spring Fest', '2027-05-16'), t('d', 'X', null)]);
  expect(e.map(x => [x.date, x.venue, x.tables.map(y => y.id)])).toEqual([['2027-05-15', '한강', ['a', 'b']], ['2027-05-16', null, ['c']]]);
});
