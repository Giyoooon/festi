// 목록에 보여 줄 요약. 썸네일은 스테이지 색과 공연 시간으로 그린다 (포스터를 쓰지 않으려고)
import { mins, type Timetable } from './timetable';

export const STAGE_COLORS = ['#19d9f5', '#ff6a33', '#eef1ef', '#2ff253', '#ffd23e', '#b79bff'];
export const stageColor = (tt: Pick<Timetable, 'stages'>, i: number) => tt.stages[i].color ?? STAGE_COLORS[i % STAGE_COLORS.length];

/** 스테이지마다 색과 [시작, 길이] (하루 전체를 100 으로 본 값) */
export type Thumb = { color: string; bars: [number, number][] }[];
export interface Summary { id: string; title: string; date: string | null; venue: string | null; stages: number; items: number; thumb: Thumb }
/** 공개 목록의 한 줄 */
export interface Listed extends Summary { saves: number; /** 공연 이름들. 달력용 목록에만 있다 (좋아하는 가수를 화면에서 찾으려고) */ names?: string[] }

export function summarize(id: string, tt: Timetable): Summary {
  const spans = tt.items.map(it => {
    const start = mins(it.start, tt.dayStartHour);
    return { stageId: it.stageId, start, end: it.end ? mins(it.end, tt.dayStartHour) : start + 40 };
  });
  const from = Math.min(...spans.map(s => s.start)), total = Math.max(...spans.map(s => s.end)) - from;   // 공연이 없으면 bars 가 비어서 쓰이지 않음
  return {
    id, title: tt.title, date: tt.date, venue: tt.venue, stages: tt.stages.length, items: tt.items.length,
    thumb: tt.stages.slice(0, 4).map((st, i) => ({
      color: stageColor(tt, i),
      bars: spans.filter(s => s.stageId === st.id).sort((a, b) => a.start - b.start).slice(0, 12)
        .map(s => [Math.round((s.start - from) / total * 100), Math.max(3, Math.round((s.end - s.start) / total * 100))]),
    })),
  };
}
