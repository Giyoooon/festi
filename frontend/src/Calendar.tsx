import { useEffect, useMemo, useState } from 'react';
import { FESTIVAL_SOURCE, type Festival } from '../../shared/festival';
import type { Listed } from '../../shared/summary';
import { getFestivals, getMonth } from './api';
import { addMonth, longDate, monthDays, shortDate, today, weekday } from './dates';
import { groupEvents, isPopular, savesOf } from './events';
import { closeSheet, go, openSheet, useLocation } from './router';
import { loadLibrary } from './storage';
import { Icon, IconButton, Sheet, TabBar, TimetableRow } from './ui';

export function Calendar() {
  const { sheet, data } = useLocation(), now = today();
  const [day, setDay] = useState(now), [month, setMonth] = useState(now.slice(0, 7));
  const [remote, setRemote] = useState<{ month: string; items: Listed[]; failed: boolean }>({ month: '', items: [], failed: false });
  useEffect(() => {
    let live = true;
    getMonth(month).then(r => { if (live) setRemote({ month, items: r.items, failed: false }); }, () => { if (live) setRemote({ month, items: [], failed: true }); });
    return () => { live = false; };
  }, [month]);
  const [kopis, setKopis] = useState<{ month: string; items: Festival[]; failed: boolean }>({ month: '', items: [], failed: false });
  useEffect(() => {
    let live = true;
    getFestivals(month).then(r => { if (live) setKopis({ month, items: r.items, failed: !r.ok }); }, () => { if (live) setKopis({ month, items: [], failed: true }); });
    return () => { live = false; };
  }, [month]);
  const library = loadLibrary();
  const events = useMemo(() => groupEvents([...(remote.month === month ? remote.items : []), ...library], kopis.month === month ? kopis.items : []), [remote, kopis, month, library]);
  const on = (d: string) => events.filter(e => e.date === d).sort((a, b) => savesOf(b) - savesOf(a));
  const move = (n: number) => { const m = addMonth(month, n); setMonth(m); setDay(m === now.slice(0, 7) ? now : events.find(e => e.date.startsWith(m))?.date ?? m + '-01'); };
  const open = sheet === 'event' ? events.find(e => e.key === data) : null;

  return (
    <div className="calendar">
      <header className="titlebar"><h1>페스티벌 캘린더</h1>
        <button type="button" className="btn clear" onClick={() => { setMonth(now.slice(0, 7)); setDay(now); }}>오늘</button>
        <IconButton name="plus" label="시간표 추가" onClick={() => go({ page: 'add' }, { data: { date: day } })} />
      </header>
      <main className="page">
        <div className="month"><IconButton name="back" label="이전 달" onClick={() => move(-1)} /><h2 aria-live="polite">{month.replace('-', '.')}</h2><IconButton name="next" label="다음 달" onClick={() => move(1)} /></div>
        <div className="week" aria-hidden="true">{[...'일월화수목금토'].map(d => <span key={d}>{d}</span>)}</div>
        <div className="days">
          {monthDays(month).map(d => {
            const ev = on(d), hot = ev.some(isPopular), out = !d.startsWith(month);
            return (
              <button key={d} type="button" className={'day' + (out ? ' out' : '') + (d === now ? ' now' : '') + (hot ? ' hot' : '')} aria-pressed={d === day} aria-label={`${longDate(d)}요일, 공연 ${ev.length}개${hot ? ', 많이 저장한 공연 있음' : ''}`}
                onClick={() => { setDay(d); if (out) setMonth(d.slice(0, 7)); }}>
                <b>{Number(d.slice(8))}</b>{ev.length > 0 && <small>{hot && <Icon name="bookmark" size={11} fill />}{ev.length}개</small>}
              </button>
            );
          })}
        </div>
        <div className="sec"><h2>{Number(day.slice(5, 7))}월 {Number(day.slice(8))}일 {weekday(day)}요일</h2>{events.some(e => e.date.startsWith(month) && isPopular(e)) && <span className="hot-key"><Icon name="bookmark" size={13} fill />많이 저장함</span>}</div>
        <section key={day} className="day-list" tabIndex={0} aria-label="이날의 공연">
          <ul className="list spaced">
            {on(day).map(e => (
              <li key={e.key}><button type="button" className="event-row" onClick={() => openSheet('event', e.key)}>
                <span><strong>{e.title}</strong>{e.venue && <small>{e.venue}</small>}{e.tables.length > 0 ? <small className="good">시간표 {e.tables.length}개{savesOf(e) > 0 && ` · ${savesOf(e)}명이 저장`}</small> : <small>아직 시간표 없음</small>}</span><Icon name="next" />
              </button></li>
            ))}
          </ul>
          {on(day).length === 0 && <p className="state">{remote.month !== month || kopis.month !== month ? '불러오는 중…' : '이날 등록된 공연이 없습니다.'}</p>}
          {remote.failed && <p className="state">다른 사람이 공개한 공연을 불러오지 못했습니다. 내 시간표만 보입니다.</p>}
          {kopis.failed && kopis.month === month && <p className="state">공연 일정을 지금 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>}
          <p className="foot">{FESTIVAL_SOURCE}</p>
        </section>
      </main>
      <TabBar page="calendar" />
      {open && (
        <Sheet title={open.title} sub={shortDate(open.date)}>
          {open.tables.length > 0 ? <><h3>이미 만들어진 시간표</h3><ul className="list">{open.tables.map(t => <TimetableRow key={t.id} item={t} />)}</ul></> : <p>{open.venue && <>{open.venue}<br /></>}아직 시간표가 없습니다. 처음으로 만들어 보세요.</p>}
          <button type="button" className={'btn wide tall' + (open.tables.length ? '' : ' primary')} onClick={() => closeSheet(() => go({ page: 'add' }, { data: { title: open.title, date: open.date, venue: open.venue } }))}>{open.tables.length ? '이 일정으로 새로 만들기' : '이 일정으로 시간표 만들기'}</button>
        </Sheet>
      )}
    </div>
  );
}
