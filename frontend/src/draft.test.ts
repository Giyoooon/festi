import { describe, expect, it } from 'vitest';
import { parseTimetable } from '../../shared/timetable';
import { dropStage, emptyDraft, itemProblem, newItemId, newStage, putItem } from '../../shared/draft';

const item = (id: string, start: string, end: string | null = null) => ({ id, stageId: 's1', name: 'A', start, end, note: null });

describe('편집', () => {
  it('새 스테이지는 id 와 색이 겹치지 않는다', () => {
    const a = emptyDraft().stages, b = newStage(a, 'B');
    expect([b.id, b.color === a[0].color]).toEqual(['s2', false]);
    expect(newStage([b], 'C').id).toBe('s3');   // s1 을 지운 뒤에도 s2 와 겹치지 않게
  });
  it('같은 시각에 넣어도 공연 id 가 겹치지 않고, 고쳐도 id 는 그대로다', () => {
    expect(newItemId([], 's1', '00:20')).toBe('s1-0020');
    expect(newItemId([item('s1-0020', '00:20')], 's1', '00:20')).toBe('s1-0020-2');
    const tt = putItem(putItem(emptyDraft({ title: 'T' }), item('s1-1000', '10:00')), item('s1-1000', '11:00'));
    expect(tt.items).toEqual([item('s1-1000', '11:00')]);
    expect(parseTimetable(tt).items).toHaveLength(1);
  });
  it('자정을 넘는 공연은 되고, 끝이 시작보다 이르면 안 된다', () => {
    expect(itemProblem({ name: 'A', start: '23:20', end: '00:20' }, 6)).toBeNull();
    expect(itemProblem({ name: 'A', start: '02:00', end: null }, 6)).toBeNull();
    expect(itemProblem({ name: 'A', start: '20:00', end: '19:00' }, 6)).toContain('끝나는 시간');
    expect(itemProblem({ name: ' ', start: '20:00', end: null }, 6)).toContain('이름');
  });
  it('스테이지를 지우면 그 공연도 지워진다', () => {
    expect(dropStage(putItem(emptyDraft(), item('s1-1000', '10:00')), 's1')).toMatchObject({ stages: [], items: [] });
  });
});
