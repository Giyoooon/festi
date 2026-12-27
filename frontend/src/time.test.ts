import { describe, expect, it } from 'vitest';
import { mins, type Timetable } from '../../shared/timetable';
import json from '../../shared/samples/countdown-2026.json';
import { gaps, gridRange, schedule, minutesInto } from './time';

const tt = (rows: [stageId: string, start: string, end: string | null][]) => ({
  dayStartHour: 13,
  stages: ['s1', 's2'].map(id => ({ id, name: id, hall: null, color: null, doorOpen: null })),
  items: rows.map(([stageId, start, end]) => ({ id: stageId + '-' + start.replace(':', ''), stageId, name: stageId + ' ' + start, start, end, note: null })),
});
const gapsOf = (...rows: Parameters<typeof tt>[0]) => gaps(schedule(tt(rows)));

describe('mins', () => {
  it('dayStartHour 보다 이른 시각은 다음날로 본다', () => {
    expect(mins('13:00', 13)).toBe(780);
    expect(mins('23:59', 13)).toBe(1439);
    expect(mins('00:20', 13)).toBe(1460);
    expect(mins('12:59', 13)).toBe(2219);
  });
});

describe('schedule', () => {
  it('자정을 넘는 공연도 시간순으로 놓고 길이가 맞다', () => {
    const list = schedule(tt([['s1', '00:50', '01:40'], ['s1', '23:20', '00:20'], ['s2', '14:00', null]]));
    expect(list.map(i => i.id)).toEqual(['s2-1400', 's1-2320', 's1-0050']);
    expect(list[1].endMin! - list[1].startMin).toBe(60);
    expect(list[0].endMin).toBeNull();
  });
});

describe('gaps', () => {
  it('자정을 넘는 공연끼리 겹침을 센다', () => {
    expect(gapsOf(['s1', '23:20', '00:20'], ['s2', '23:50', '00:40'])[1]).toMatchObject({ kind: 'clash', min: 30 });
  });
  it('정확히 맞닿으면 겹침이 아니라 여유 0분', () => {
    expect(gapsOf(['s1', '15:30', '16:10'], ['s2', '16:10', '16:40'])[1]).toEqual({ kind: 'free', min: 0, moved: true });
  });
  it('같은 스테이지면 이동 표시가 없다', () => {
    expect(gapsOf(['s1', '15:30', '16:10'], ['s1', '16:30', '17:10'])[1]).toEqual({ kind: 'free', min: 20, moved: false });
  });
  it('앞 공연 안에 통째로 들어가면 뒤 공연 길이만큼만 겹친다', () => {
    expect(gapsOf(['s1', '22:00', '22:50'], ['s2', '22:10', '22:40'])[1]).toMatchObject({ kind: 'clash', min: 30 });
  });
  it('바로 앞이 아닌 긴 공연과 겹치는 것도 찾는다', () => {
    const g = gapsOf(['s1', '15:00', '18:00'], ['s2', '15:30', '16:00'], ['s2', '16:30', '17:00'])[2];
    expect(g).toMatchObject({ kind: 'clash', min: 30, with: { id: 's1-1500' } });
  });
  it('종료 시간이 없는 공연은 겹침에서 뺀다', () => {
    expect(gapsOf(['s1', '00:20', null], ['s2', '00:30', '01:00'])[1]).toEqual({ kind: 'unknown' });
    expect(gapsOf(['s1', '23:50', '00:40'], ['s2', '00:20', null])[1]).toMatchObject({ kind: 'early', with: { id: 's1-2350' } });
  });
});

describe('countdown-2026.json', () => {
  const data: Timetable = json;
  it('id 가 겹치지 않고 모든 공연이 있는 스테이지를 가리킨다', () => {
    const stageIds = data.stages.map(s => s.id);
    expect(new Set(data.items.map(i => i.id)).size).toBe(data.items.length);
    for (const i of data.items) {
      expect(stageIds).toContain(i.stageId);
      expect(i.id).toBe(i.stageId + '-' + i.start.replace(':', ''));
    }
  });
  it('격자 범위는 프로토타입과 같은 13:00 ~ 다음날 05:00', () => {
    expect(gridRange(data, schedule(data))).toEqual({ start: 13 * 60, end: 29 * 60 });
  });
});

it('지금 위치는 자정을 넘겨도 이어서 센다', () => {
  expect(minutesInto('2026-12-31', new Date(2026, 11, 31, 17, 40))).toBe(17 * 60 + 40);
  expect(minutesInto('2026-12-31', new Date(2027, 0, 1, 0, 20, 59))).toBe(1440 + 20);
  expect(minutesInto('2026-12-31', new Date(2026, 11, 30, 23, 0))).toBe(-60);
});
