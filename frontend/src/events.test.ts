import { expect, it } from 'vitest';
import { breakable, groupEvents, isPopular, savesOf, shortTitle } from './events';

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

it('달력 칸에는 알아볼 수 있는 부분만 남긴다', () => {
  expect(['제9회 진주 국제 재즈페스티벌 (12.02)', '부산원먼스페스티벌: 우리동네문화살롱페스타 9th', '히어로 락 페스티벌 [인천]', '행복은 페스타 [대전]', '민트페스타 vol.89', 'COUNTDOWN FANTASY 2026–2027', '2026', '[서울]'].map(shortTitle))
    .toEqual(['진주 국제 재즈', '부산원먼스', '히어로 락', '행복은 페스타', '민트페스타', 'COUNTDOWN FANTASY', '2026', '[서울]']);
});

it('칸 안에서 줄이 바뀔 자리를 넣는다', () => {
  expect(['진주국제재즈', '로드페스트7', '부산원먼스', '민트페스타', '행복은 페스타', 'COUNTDOWN', '가나다라마', '가나다라마바사'].map(s => breakable(s).split('\u200b').join('|')))
    .toEqual(['진주국제|재즈', '로드|페스트7', '부산|원먼스', '민트|페스타', '행복은 페스타', 'COUNT|DOWN', '가나다|라마', '가나다라|마바사']);
});
