import { useState } from 'react';
import { isPast, today } from './dates';
import { upcoming } from './Home';
import { openSheet, useLocation } from './router';
import { loadArtists, loadCached, loadLibrary, sameName, saveArtists } from './storage';
import { say } from './toast';
import { Icon, Link, Sheet, TabBar, TimetableRow } from './ui';

export function My() {
  const { sheet } = useLocation(), artists = loadArtists(), soon = upcoming();
  const past = loadLibrary().filter(x => isPast(x.date, today())).sort((a, b) => b.date!.localeCompare(a.date!));
  const drop = (name: string) => { saveArtists(artists.filter(a => a !== name)); say('뺐습니다: ' + name, { label: '되돌리기', run: () => saveArtists(artists) }); };
  return (
    <>
      <header className="titlebar"><h1>마이</h1></header>
      <main className="page">
        <section>
          <div className="sec"><h2>좋아하는 가수</h2><button type="button" className="text-btn" onClick={() => openSheet('artist')}>추가</button></div>
          {artists.length ? <div className="row">{artists.map(a => <button key={a} type="button" className="artist on" aria-label={a + ' 빼기'} onClick={() => drop(a)}><Icon name="heart" size={18} fill />{a}</button>)}</div>
            : <p className="state">좋아하는 가수를 추가하면 시간표에서 하트로 표시해 드립니다.</p>}
        </section>
        <section>
          <div className="sec"><h2>다가오는 공연</h2></div>
          {soon.length ? <ul className="list">{soon.map(x => <TimetableRow key={x.id} item={x} mine />)}</ul> : <p className="state">다가오는 공연이 없습니다. <Link to={{ page: 'add' }}>시간표 추가</Link></p>}
        </section>
        <section>
          <div className="sec"><h2>지난 공연</h2></div>
          {past.length ? <ul className="list">{past.map(x => <TimetableRow key={x.id} item={x} mine />)}</ul> : <p className="state">날짜가 지난 시간표가 여기에 모입니다.</p>}
        </section>
        <p className="foot">저장한 시간표와 좋아하는 가수는 이 브라우저에만 남습니다.</p>
      </main>
      <TabBar page="my" />
      {sheet === 'artist' && <ArtistSheet />}
    </>
  );
}

/** 이름을 직접 쓰거나, 저장한 시간표에 나오는 가수 중에서 고른다 */
function ArtistSheet() {
  const [name, setName] = useState(''), artists = loadArtists(), liked = new Set(artists.map(sameName)), q = sameName(name);
  const known = [...new Map(loadLibrary().flatMap(x => loadCached(x.id)?.items ?? []).map(i => [sameName(i.name), i.name])).entries()];
  const found = known.filter(([k]) => k.includes(q)).slice(0, 30);
  const toggle = (n: string) => saveArtists(liked.has(sameName(n)) ? artists.filter(a => sameName(a) !== sameName(n)) : [...artists, n]);
  return (
    <Sheet title="좋아하는 가수 추가">
      <form className="row" onSubmit={e => { e.preventDefault(); const n = name.trim(); if (n && !liked.has(q)) toggle(n); setName(''); }}>
        <input aria-label="가수 이름" placeholder="가수 이름" value={name} maxLength={100} onChange={e => setName(e.target.value)} />
        <button className="btn primary" disabled={!name.trim()}>추가</button>
      </form>
      {found.length > 0 && <><h3>내 시간표에 나오는 가수</h3><div className="row scrolly">{found.map(([k, n]) => <button key={k} type="button" className={'artist' + (liked.has(k) ? ' on' : '')} aria-pressed={liked.has(k)} onClick={() => toggle(n)}><Icon name="heart" size={18} fill={liked.has(k)} />{n}</button>)}</div></>}
    </Sheet>
  );
}
