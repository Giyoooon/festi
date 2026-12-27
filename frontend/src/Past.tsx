import { isPast, today } from './dates';
import { loadLibrary } from './storage';
import { AppBar, TimetableRow } from './ui';

/** 마이에는 이만큼만 보이고, 나머지는 지난 공연 화면에서 본다 */
export const PAST_SHOWN = 3;
/** 지난 공연. 최근 것부터 */
export const pastEvents = () => loadLibrary().filter(x => isPast(x.date, today())).sort((a, b) => b.date!.localeCompare(a.date!));

/** 지난 공연 전체를 해마다 나눠 보여 준다 */
export function Past() {
  const past = pastEvents(), years = [...new Set(past.map(x => x.date!.slice(0, 4)))];
  return (
    <>
      <AppBar title="지난 공연" meta={past.length ? `모두 ${past.length}개` : undefined} />
      <main className="page">
        {years.map(y => (
          <section key={y}>
            <div className="sec"><h2>{y}년</h2></div>
            <ul className="list">{past.filter(x => x.date!.startsWith(y)).map(x => <TimetableRow key={x.id} item={x} mine />)}</ul>
          </section>
        ))}
        {!past.length && <p className="state">날짜가 지난 시간표가 여기에 모입니다.</p>}
      </main>
    </>
  );
}
