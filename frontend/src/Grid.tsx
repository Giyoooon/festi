import { useRef, type CSSProperties } from 'react';
import { mins, type Timetable } from '../../shared/timetable';
import { gridRange, NO_END_MIN, type Slot } from './time';

const PPM = 2;   // 1분 = 2px (30분 = 60px)

interface Props { tt: Timetable; slots: Slot[]; colors: Map<string, string>; picks: ReadonlySet<string>; onToggle: ((id: string) => void) | null }

/** 세로 시간축 + 스테이지 열. onToggle 이 없으면 읽기 전용 */
export function Grid({ tt, slots, colors, picks, onToggle }: Props) {
  const heads = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null), axis = useRef<HTMLDivElement>(null);
  const cols = useRef(new Map<string, HTMLDivElement>());
  const { start, end } = gridRange(tt, slots);
  const y = (m: number) => (m - start) * PPM;
  const at = (hm: string) => y(mins(hm, tt.dayStartHour));
  const height = y(end);
  const hours = Array.from({ length: (end - start) / 60 + 1 }, (_, i) => start + i * 60);
  const colored = (id: string, style: CSSProperties = {}) => ({ ...style, '--c': colors.get(id) }) as CSSProperties;

  const showStage = (id: string) => {
    const col = cols.current.get(id);
    if (col && axis.current) scroller.current?.scrollTo({ left: col.offsetLeft - axis.current.offsetWidth - 6, behavior: 'smooth' });
  };

  return (
    <div className="tt" style={{ '--n': tt.stages.length } as CSSProperties}>
      {/* 스테이지 이름 줄은 세로로 고정하려고 스크롤 상자 밖에 두고, 가로 위치만 따라가게 한다 */}
      <div className="heads-wrap" ref={heads}>
        <div className="heads">
          <div className="corner" />
          {tt.stages.map(st => (
            <button key={st.id} type="button" className="head" style={colored(st.id)} onClick={() => showStage(st.id)}>
              {st.name}{st.hall && <small>{st.hall}</small>}
            </button>
          ))}
        </div>
      </div>
      <div className="scroll" ref={scroller} onScroll={e => { if (heads.current) heads.current.scrollLeft = e.currentTarget.scrollLeft; }}>
        <div className="grid">
          <div className="axis" ref={axis} style={{ height }}>
            {hours.map(m => <span key={m} className={m % 1440 === 0 ? 'mid' : ''} style={{ top: y(m) }}>{String((m / 60) % 24).padStart(2, '0')}:00</span>)}
          </div>
          {tt.stages.map(st => (
            <div key={st.id} className="col" style={colored(st.id, { height })} ref={n => { if (n) cols.current.set(st.id, n); else cols.current.delete(st.id); }}>
              {st.doorOpen && <div className="mark" style={{ top: at(st.doorOpen) }}>DOOR OPEN {st.doorOpen}</div>}
              {tt.marks.filter(m => m.stageId === st.id).map((m, i) => <div key={i} className="mark event" style={{ top: at(m.time) }}>{m.label}</div>)}
              {slots.filter(s => s.stageId === st.id).map(s => (
                <button key={s.id} type="button" className="slot" aria-pressed={picks.has(s.id)} aria-disabled={!onToggle} onClick={() => onToggle?.(s.id)}
                  style={{ top: y(s.startMin) + 2, height: ((s.endMin ?? s.startMin + NO_END_MIN) - s.startMin) * PPM - 4 }}>
                  <b>{s.name}</b><i>{s.start}–{s.end ?? ' 종료 미표기'}</i>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
