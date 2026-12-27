// 편집기에서 쓰는 순수 함수. 공연 id 는 고른 목록이 이걸로 저장되므로 한 번 정하면 바꾸지 않는다
import { STAGE_COLORS } from '../../shared/summary';
import { mins, type Item, type Stage, type Timetable } from '../../shared/timetable';

export const DAY_START = 6;   // 새 시간표: 새벽 6시 전은 다음 날로 본다

export const emptyDraft = (over: Partial<Timetable> = {}): Timetable => ({
  title: '', date: null, venue: null, dayStartHour: DAY_START, stages: [newStage([], '스테이지 1')], items: [], marks: [], notices: [], mapImageKey: null, mapUrl: null, ...over,
});
export function newStage(stages: Stage[], name: string): Stage {
  let n = stages.length + 1;
  while (stages.some(s => s.id === 's' + n)) n++;
  const color = STAGE_COLORS.find(c => !stages.some(s => s.color === c)) ?? STAGE_COLORS[stages.length % STAGE_COLORS.length];
  return { id: 's' + n, name, hall: null, color, doorOpen: null };
}
export function newItemId(items: Item[], stageId: string, start: string): string {
  const base = `${stageId}-${start.replace(':', '')}`;
  let id = base;
  for (let n = 2; items.some(i => i.id === id); n++) id = `${base}-${n}`;
  return id;
}
export const putItem = (tt: Timetable, item: Item): Timetable => ({ ...tt, items: tt.items.some(i => i.id === item.id) ? tt.items.map(i => (i.id === item.id ? item : i)) : [...tt.items, item] });
export const dropStage = (tt: Timetable, id: string): Timetable => ({ ...tt, stages: tt.stages.filter(s => s.id !== id), items: tt.items.filter(i => i.stageId !== id), marks: tt.marks.filter(m => m.stageId !== id) });

/** 공연 입력값의 문제. 없으면 null */
export function itemProblem(it: Pick<Item, 'name' | 'start' | 'end'>, dayStartHour: number): string | null {
  if (!it.name.trim()) return '가수 이름을 입력해 주세요';
  if (!it.start) return '시작 시간을 입력해 주세요';
  if (it.end && mins(it.end, dayStartHour) <= mins(it.start, dayStartHour)) return `끝나는 시간이 시작보다 늦어야 합니다. ${dayStartHour}시 전은 다음 날로 봅니다`;
  return null;
}
