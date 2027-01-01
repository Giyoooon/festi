import { useEffect, useRef, useState } from 'react';
import { mins, type Timetable } from '../../shared/timetable';
import { artistKey } from './artists';
import { halved } from './events';
import { gridRange, minutesInto, NO_END_MIN, type Slot } from './time';
import { Icon, vars } from './ui';

interface Props {
  tt: Timetable; slots: Slot[]; colors: Map<string, string>; picks: ReadonlySet<string>; liked: ReadonlySet<string>;
  /** fit: 하루 전체가 한 화면에, big: 세로로만 넘김. 넓은 화면은 둘 다 크게 */
  zoom: 'fit' | 'big';
  /** 없으면 읽기 전용 */
  onToggle: ((s: Slot) => void) | null;
}

/** 30초마다, 그리고 휴대폰을 다시 켰을 때 지금 시각을 새로 읽는다 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date()), timer = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}

/** 세로 시간축 + 스테이지 열. 스테이지 수만큼 폭을 나눠서 좌우로 넘기지 않는다. 세로 위치는 전체 시간에 대한 % */
export function Grid({ tt, slots, colors, picks, liked, zoom, onToggle }: Props) {
  const { start, end } = gridRange(tt, slots), pct = (min: number) => (min / (end - start)) * 100 + '%';
  const at = (hm: string) => pct(mins(hm, tt.dayStartHour) - start);
  const clock = useNow(), nowMin = tt.date ? minutesInto(tt.date, clock) : -1, live = nowMin >= start && nowMin <= end, line = useRef<HTMLDivElement>(null);
  // 행사 중에 열거나 "크게"로 바꾸면 지금 위치로 한 번 옮긴다. 그 뒤로는 보던 자리를 건드리지 않는다
  useEffect(() => {
    if (!live) return;
    const frame = requestAnimationFrame(() => { const y = line.current?.getBoundingClientRect().top; if (y && y > innerHeight * 0.7) scrollTo(0, y + scrollY - innerHeight * 0.4); });
    return () => cancelAnimationFrame(frame);
  }, [zoom, live]);
  const hours = Array.from({ length: (end - start) / 60 + 1 }, (_, i) => start + i * 60);
  return (
    <div className={'tt ' + zoom} style={vars({ '--n': tt.stages.length, '--hours': (end - start) / 60 })}>
      <div className="heads">
        <span />
        {tt.stages.map(st => <div key={st.id} className="head" style={vars({ '--c': colors.get(st.id)! })} title={[st.name, st.hall].filter(Boolean).join(' · ')}><b>{st.name}</b>{st.hall && <small>{st.hall}</small>}</div>)}
      </div>
      <div className="grid">
        <div className="axis">{hours.map(m => <span key={m} className={m % 1440 === 0 ? 'mid' : ''} style={{ top: pct(m - start) }}>{String((m / 60) % 24).padStart(2, '0')}<i>:00</i></span>)}</div>
        {hours.map(m => <i key={m} className="line" style={{ top: pct(m - start) }} />)}
        {live && <div className="now-line" ref={line} style={{ top: pct(nowMin - start) }}><span><span className="sr">지금 </span>{String(clock.getHours()).padStart(2, '0')}:{String(clock.getMinutes()).padStart(2, '0')}</span></div>}
        {tt.stages.map(st => (
          <div key={st.id} className="col" style={vars({ '--c': colors.get(st.id)! })}>
            {st.doorOpen && <div className="mark" style={{ top: at(st.doorOpen) }}>OPEN {st.doorOpen}</div>}
            {tt.marks.filter(m => m.stageId === st.id).map((m, i) => <div key={i} className="mark event" style={{ top: at(m.time) }}>{m.label}</div>)}
            {slots.filter(s => s.stageId === st.id).map(s => {
              const len = (s.endMin ?? s.startMin + NO_END_MIN) - s.startMin, on = picks.has(s.id), stop = s.startMin + len, state = !live || nowMin < s.startMin ? '' : nowMin < stop ? ' live' : ' past', like = liked.has(artistKey(s.name));
              return (
                <button key={s.id} type="button" className={'slot' + (len < 40 ? ' short' : '') + (len < 25 ? ' tiny' : '') + state} aria-pressed={on} aria-disabled={!onToggle} onClick={() => onToggle?.(s)}
                  aria-label={`${s.name}${like ? ' (좋아하는 가수)' : ''}, ${st.name}, ${s.start}부터 ${s.end ? s.end + '까지' : '종료 미표기'}`} style={{ top: pct(s.startMin - start), height: `calc(${pct(len)} - 2px)`, ...vars({ '--at': ((nowMin - s.startMin) / len) * 100 + '%' }) }}>
                  <b>{like && <Icon name="heart" size={11} fill />}{halved(s.name)}</b><i>{s.start}–{s.end}</i>{on && <Icon name="check" size={12} />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
