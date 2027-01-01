import { useEffect, useState } from 'react';
import type { Listed } from '../../shared/summary';
import { getBoard } from './api';
import { isPast, today } from './dates';
import { isFresh, keepBoard, loadBoard } from './months';
import { go } from './router';
import { loadLibrary } from './storage';
import { message } from './toast';
import { HeroCard, Icon, IconButton, Link, TabBar, TimetableRow } from './ui';

/** 가까운 날짜부터. 날짜가 없는 것은 뒤로 */
export const upcoming = () => loadLibrary().filter(x => !isPast(x.date, today())).sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'));

export function Home() {
  const mine = upcoming();
  return (
    <>
      <header className="titlebar"><h1 className="logo">FESTI</h1><IconButton name="plus" label="시간표 추가" onClick={() => go({ page: 'add' })} /></header>
      <main className="page">
        <section>
          <div className="sec"><h2>내 시간표</h2>{mine.length > 0 && <Link to={{ page: 'my' }}>전체 보기</Link>}</div>
          {mine.length ? <><HeroCard item={mine[0]} /><ul className="list">{mine.slice(1, 4).map(x => <TimetableRow key={x.id} item={x} mine />)}</ul></> : <AddCard />}
        </section>
        <Browse />
      </main>
      <TabBar page="home" />
    </>
  );
}

const AddCard = () => (
  <Link to={{ page: 'add' }} className="add-card">
    <span className="plus"><Icon name="plus" /></span><strong>첫 시간표를 추가해 보세요</strong><small>공연과 시간을 넣으면 누를 수 있는 시간표가 됩니다.</small>
  </Link>
);

function Browse() {
  const [sort, setSort] = useState<'popular' | 'recent'>('popular');
  const [list, setList] = useState<{ items: Listed[]; more: boolean; page: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    const had = loadBoard(sort);   // 받아 둔 것을 먼저 보여 주고, 오래됐을 때만 새로 받는다
    setList(had && { ...had, page: 0 }); setError(null);
    if (isFresh(had)) return;
    getBoard(sort, 0).then(r => { keepBoard(sort, { ...r, at: Date.now() }); if (live) setList({ ...r, page: 0 }); }, e => { if (live && !had) setError(message(e)); });
    return () => { live = false; };
  }, [sort, tries]);
  const more = () => list && getBoard(sort, list.page + 1).then(r => setList({ items: [...list.items, ...r.items.filter(x => !list.items.some(y => y.id === x.id))], more: r.more, page: list.page + 1 }), e => setError(message(e)));

  return (
    <section>
      <div className="sec"><h2>둘러보기</h2></div>
      <div className="row chips">
        {([['popular', '많이 공유된'], ['recent', '최근 추가']] as const).map(([k, label]) => <button key={k} type="button" className="chip" aria-pressed={sort === k} onClick={() => setSort(k)}>{label}</button>)}
      </div>
      {error ? <div className="state"><p>{error}</p><button type="button" className="btn" onClick={() => setTries(tries + 1)}>다시 불러오기</button></div>
        : !list ? <p className="state" role="status">불러오는 중…</p>
        : list.items.length === 0 ? <p className="state">아직 공개된 시간표가 없습니다. 시간표를 추가할 때 공개를 켜면 여기에 나옵니다.</p>
        : <><ul className="list">{list.items.map(x => <TimetableRow key={x.id} item={x} />)}</ul>{list.more && <button type="button" className="btn wide" onClick={more}>더 보기</button>}</>}
    </section>
  );
}
