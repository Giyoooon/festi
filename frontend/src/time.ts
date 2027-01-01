// 시간 계산 (순수 함수, 화면과 무관). 모든 값은 "행사일 0시 기준 분"
import { mins, type Item, type Timetable } from '../../shared/timetable';

export const NO_END_MIN = 40;   // 종료 시간이 없는 공연을 격자에 그릴 길이

export interface Slot extends Item { startMin: number; endMin: number | null }

/** 공연마다 startMin·endMin(종료 미표기면 null)을 붙여 시간순으로 돌려준다 */
export function schedule(tt: Pick<Timetable, 'dayStartHour' | 'stages' | 'items'>): Slot[] {
  const order = new Map(tt.stages.map((s, i) => [s.id, i]));
  return tt.items
    .map(it => ({ ...it, startMin: mins(it.start, tt.dayStartHour), endMin: it.end ? mins(it.end, tt.dayStartHour) : null }))
    .sort((a, b) => a.startMin - b.startMin || order.get(a.stageId)! - order.get(b.stageId)!);
}

/** 격자에 그릴 시간 범위 (정시로 내림·올림). 공연·입장 시각·표시가 모두 들어간다 */
export function gridRange(tt: Pick<Timetable, 'dayStartHour' | 'stages' | 'marks'>, slots: Slot[]): { start: number; end: number } {
  const points = [
    ...tt.stages.flatMap(s => (s.doorOpen ? [mins(s.doorOpen, tt.dayStartHour)] : [])),
    ...tt.marks.map(m => mins(m.time, tt.dayStartHour)),
    ...slots.flatMap(i => [i.startMin, i.endMin ?? i.startMin + NO_END_MIN]),
  ];
  if (!points.length) return { start: tt.dayStartHour * 60, end: (tt.dayStartHour + 1) * 60 };
  const start = Math.floor(Math.min(...points) / 60) * 60;
  return { start, end: Math.max(start + 60, Math.ceil(Math.max(...points) / 60) * 60) };
}

/** 앞 공연과의 관계 */
export type Gap =
  /** 겹침 분 수와 상대. 바로 앞이 아니어도 가장 길게 겹치는 공연을 찾는다 */
  | { kind: 'clash'; min: number; with: Slot }
  /** 앞 공연이 끝나기 전에 시작하지만 종료 미표기라 겹침 분 수를 셀 수 없음 (겹침 수에서 제외) */
  | { kind: 'early'; with: Slot }
  /** 바로 앞 공연의 종료 시간이 없음 */
  | { kind: 'unknown' }
  /** 여유 분 수, 스테이지가 바뀌는지 */
  | { kind: 'free'; min: number; moved: boolean };

/** 시간순으로 고른 공연마다 앞 공연과의 관계. 첫 공연은 null */
export function gaps(chosen: Slot[]): (Gap | null)[] {
  return chosen.map((it, n) => {
    if (n === 0) return null;
    const before = chosen.slice(0, n).filter((p): p is Slot & { endMin: number } => p.endMin != null);
    const running = before.filter(p => p.endMin > it.startMin);
    if (running.length) {
      const end = it.endMin;
      if (end == null) return { kind: 'early', with: running[running.length - 1] };
      const overlap = (p: { endMin: number }) => Math.min(p.endMin, end) - it.startMin;
      const worst = running.reduce((a, b) => (overlap(b) >= overlap(a) ? b : a));
      return { kind: 'clash', min: overlap(worst), with: worst };
    }
    if (chosen[n - 1].endMin == null) return { kind: 'unknown' };
    const last = before.reduce((a, b) => (b.endMin >= a.endMin ? b : a));
    return { kind: 'free', min: it.startMin - last.endMin, moved: last.stageId !== it.stageId };
  });
}

/** 지금이 행사일 0시부터 몇 분째인지. 자정을 넘기면 1440 보다 커진다 */
export function minutesInto(date: string, now: Date): number {
  const [y, m, d] = date.split('-').map(Number);
  return Math.floor((now.getTime() - new Date(y, m - 1, d).getTime()) / 60_000);
}

/** prev 는 바로 앞에 고른 공연 */
export function gapText(gap: Gap, prev: Slot): string {
  switch (gap.kind) {
    case 'clash': return `${gap.with === prev ? '' : gap.with.name + ' 공연과 '}${gap.min}분 겹침`;
    case 'early': return `${gap.with.name} 공연이 끝나기 전에 시작합니다`;
    case 'unknown': return '앞 공연 종료 시간이 원본에 없습니다';
    case 'free': return `여유 ${gap.min}분${gap.moved ? ' · 스테이지 이동' : ''}`;
  }
}
