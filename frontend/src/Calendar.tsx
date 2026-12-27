import { useMemo, useState } from 'react';
import { FESTIVAL_SOURCE } from '../../shared/festival';
import { likedIn, likedText } from './artists';
import { addMonth, longDate, monthDays, shortDate, today, weekday } from './dates';
import { breakable, groupEvents, isPopular, savesOf, shortTitle } from './events';
import { dayColor, holiday } from './holidays';
import { useMonth } from './months';
import { closeSheet, go, openSheet, useLocation } from './router';
import { loadArtists, loadCached, loadLibrary, useStorage } from './storage';
import { Icon, IconButton, Sheet, TabBar, TimetableRow } from './ui';

export function Calendar() {
  const { sheet, data } = useLocation(), now = today(), version = useStorage();
  const [day, setDay] = useState(now), [month, setMonth] = useState(now.slice(0, 7));
  const { board, kopis, waiting, boardFailed, kopisFailed } = useMonth(month);
  // 날짜마다 묶어 두고, 좋아하는 가수가 나오는 것 → 많이 저장한 것 → 시간표가 있는 것 순으로 놓는다
  const { days, all } = useMemo(() => {
    const artists = loadArtists(), days = new Map<string, (ReturnType<typeof groupEvents>[number] & { liked: string[] })[]>();
    const names = (t: { id: string; names?: string[] }) => t.names ?? loadCached(t.id)?.items.map(i => i.name) ?? [];
    const all = groupEvents([...(board ?? []), ...loadLibrary()], kopis ?? []).map(e => ({ ...e, liked: artists.length ? likedIn(e.tables.flatMap(names), artists) : [] }));
    for (const e of all) days.set(e.date, [...(days.get(e.date) ?? []), e]);
    for (const list of days.values()) list.sort((a, b) => b.liked.length - a.liked.length || savesOf(b) - savesOf(a) || b.tables.length - a.tables.length);
    return { days, all };
  }, [board, kopis, version]);
  const on = (d: string) => days.get(d) ?? [], inMonth = all.filter(e => e.date.startsWith(month));
  const move = (n: number) => { const m = addMonth(month, n); setMonth(m); setDay(m === now.slice(0, 7) ? now : all.map(e => e.date).filter(d => d.startsWith(m)).sort()[0] ?? m + '-01'); };
  const open = sheet === 'event' ? all.find(e => e.key === data) : null;

  return (
    <div className="calendar">
      <header className="titlebar"><h1>페스티벌 캘린더</h1>
        <button type="button" className="btn clear" onClick={() => { setMonth(now.slice(0, 7)); setDay(now); }}>오늘</button>
        <IconButton name="plus" label="시간표 추가" onClick={() => go({ page: 'add' }, { data: { date: day } })} />
      </header>
      <main className="page">
        <div className="month"><IconButton name="back" label="이전 달" onClick={() => move(-1)} /><h2 aria-live="polite">{month.replace('-', '.')}</h2><IconButton name="next" label="다음 달" onClick={() => move(1)} /></div>
        <div className="week" aria-hidden="true">{[...'일월화수목금토'].map((d, i) => <span key={d} className={i === 0 ? 'red' : i === 6 ? 'blue' : undefined}>{d}</span>)}</div>
        <div className={'days' + (monthDays(month).length > 35 ? ' six' : '')}>
          {monthDays(month).map(d => {
            const ev = on(d), hot = ev.some(isPopular), liked = ev.some(e => e.liked.length), out = !d.startsWith(month);
            return (
              <button key={d} type="button" className={'day' + (out ? ' out' : '') + (d === now ? ' now' : '') + (hot ? ' hot' : '')} aria-pressed={d === day}
                aria-label={`${longDate(d)}요일${holiday(d) ? ' ' + holiday(d) : ''}, 공연 ${ev.length}개${liked ? ', 좋아하는 가수 있음' : ''}${hot ? ', 많이 저장한 공연 있음' : ''}`} onClick={() => { setDay(d); if (out) setMonth(d.slice(0, 7)); }}>
                <span className="num">{liked && <Icon name="heart" size={11} fill />}<b className={dayColor(d) ?? undefined}>{Number(d.slice(8))}</b>{ev.length > 1 && <small>+{ev.length - 1}</small>}</span>
                {ev[0] && <span className={'name' + (ev[0].tables.length ? ' has' : '')}>{breakable(shortTitle(ev[0].title))}</span>}
              </button>
            );
          })}
        </div>
        <div className="sec"><h2>{Number(day.slice(5, 7))}월 {Number(day.slice(8))}일 {weekday(day)}요일{holiday(day) && <small className="red">{holiday(day)}</small>}</h2>
          <span className="keys">{inMonth.some(e => e.liked.length) && <span className="key-liked"><Icon name="heart" size={13} fill />좋아하는 가수</span>}{inMonth.some(isPopular) && <span className="key-hot"><i />많이 저장함</span>}</span></div>
        <section key={day} className="day-list" tabIndex={0} aria-label="이날의 공연">
          <ul className="list spaced">
            {on(day).map(e => (
              <li key={e.key}><button type="button" className="event-row" onClick={() => openSheet('event', e.key)}>
                <span><strong>{e.title}</strong>{e.liked.length > 0 && <small className="liked"><Icon name="heart" size={13} fill />{likedText(e.liked)}</small>}{e.venue && <small>{e.venue}</small>}{e.tables.length > 0 ? <small className="good">시간표 {e.tables.length}개{savesOf(e) > 0 && ` · ${savesOf(e)}명이 저장`}</small> : <small>아직 시간표 없음</small>}</span><Icon name="next" />
              </button></li>
            ))}
          </ul>
          {on(day).length === 0 && <p className="state">{waiting ? '불러오는 중…' : '이날 등록된 공연이 없습니다.'}</p>}
          {boardFailed && <p className="state">다른 사람이 공개한 공연을 불러오지 못했습니다. 내 시간표만 보입니다.</p>}
          {kopisFailed && <p className="state">공연 일정을 지금 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>}
        </section>
        <p className="source">{FESTIVAL_SOURCE}</p>
      </main>
      <TabBar page="calendar" />
      {open && (
        <Sheet title={open.title} sub={shortDate(open.date)}>
          {open.liked.length > 0 && <p className="liked"><Icon name="heart" size={16} fill />{likedText(open.liked)}</p>}
          {open.tables.length > 0 ? <><h3>이미 만들어진 시간표</h3><ul className="list">{open.tables.map(t => <TimetableRow key={t.id} item={t} />)}</ul></> : <p>{open.venue && <>{open.venue}<br /></>}아직 시간표가 없습니다. 처음으로 만들어 보세요.</p>}
          <button type="button" className={'btn wide tall' + (open.tables.length ? '' : ' primary')} onClick={() => closeSheet(() => go({ page: 'add' }, { data: { title: open.title, date: open.date, venue: open.venue } }))}>{open.tables.length ? '이 일정으로 새로 만들기' : '이 일정으로 시간표 만들기'}</button>
        </Sheet>
      )}
    </div>
  );
}
