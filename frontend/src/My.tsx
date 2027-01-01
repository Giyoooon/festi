import { useEffect, useState } from 'react';
import { loginState, logout, removeAccount, startLogin, unsaved } from './account';
import { loginUrl } from './api';
import kakaoButton from './assets/kakao-login.png';
import { install, installed, isIos, useOffline } from './offline';
import { upcoming } from './Home';
import { knownNames } from './months';
import { PAST_SHOWN, pastEvents } from './Past';
import { closeSheet, openSheet, useLocation } from './router';
import { artistKey, matches } from './artists';
import { loadArtists, loadCached, loadLibrary, saveArtists } from './storage';
import { say } from './toast';
import { Confirm, Icon, Link, Sheet, TabBar, TimetableRow } from './ui';

export function My() {
  const { sheet } = useLocation(), artists = loadArtists(), soon = upcoming();
  const login = loginState();
  const past = pastEvents();
  const drop = (name: string) => { saveArtists(artists.filter(a => a !== name)); say('뺐습니다: ' + name, { label: '되돌리기', run: () => saveArtists(artists) }); };
  return (
    <>
      <header className="titlebar"><h1>마이</h1></header>
      <main className="page">
        {login !== 'in' && <LoginNote busy={login === 'busy'} />}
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
          <div className="sec"><h2>지난 공연</h2>{past.length > PAST_SHOWN && <Link to={{ page: 'past' }}>자세히 보기</Link>}</div>
          {past.length ? <ul className="list">{past.slice(0, PAST_SHOWN).map(x => <TimetableRow key={x.id} item={x} mine />)}</ul> : <p className="state">날짜가 지난 시간표가 여기에 모입니다.</p>}
        </section>
        <OfflineNote count={loadLibrary().filter(x => loadCached(x.id)).length} loggedIn={login === 'in'} />
        {login === 'in' && <section className="account">
          <p>{unsaved() ? '아직 저장하지 못한 변경이 있습니다. 인터넷에 연결되면 저장합니다.' : '카카오 계정으로 로그인했습니다. 좋아하는 가수, 내 시간표, 고른 공연이 계속 남습니다.'}</p>
          <div className="row"><button type="button" className="btn" onClick={() => openSheet('logout')}>로그아웃</button><button type="button" className="btn clear" onClick={() => openSheet('leave')}>계정 삭제</button></div>
        </section>}
      </main>
      <TabBar page="my" />
      {sheet === 'artist' && <ArtistSheet />}
      {sheet === 'logout' && <Confirm title="로그아웃할까요?" body="이 기기에서는 마이 내용이 지워지고, 다시 로그인하면 돌아옵니다." yes="로그아웃" onYes={() => closeSheet(() => { void logout(); })} />}
      {sheet === 'leave' && <Confirm title="계정을 삭제할까요?" body="서버에 저장한 마이 내용을 모두 지우고 되돌릴 수 없습니다. 이 기기에 있는 내용은 남습니다." yes="계정 삭제" onYes={() => closeSheet(() => { void removeAccount(); })} />}
    </>
  );
}

/** 공연장에서는 인터넷이 잘 안 된다. 집에서 미리 준비됐는지 볼 수 있게 */
function OfflineNote({ count, loggedIn }: { count: number; loggedIn: boolean }) {
  const { ready, canInstall } = useOffline();
  if (!ready) return null;
  return (
    <section className="account">
      <div className="sec"><h2>인터넷이 안 될 때</h2></div>
      <p>{count ? `시간표 ${count}개를 이 기기에 담아 두었습니다. 공연장에서 인터넷이 안 돼도 열립니다.` : '시간표를 저장하면 공연장에서 인터넷이 안 돼도 열립니다.'}
        {!installed() && isIos() && ` Safari의 공유 단추에서 "홈 화면에 추가"를 누르면 앱처럼 열립니다. 홈 화면 앱에는 저장한 내용이 따로 남으니 ${loggedIn ? '그 앱에서도 로그인해 주세요.' : '먼저 로그인해 주세요.'}`}</p>
      {canInstall && <button type="button" className="btn" onClick={() => { void install(); }}>홈 화면에 추가</button>}
    </section>
  );
}

function LoginNote({ busy }: { busy: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let on = true; void loginUrl().then(u => { if (on) setUrl(u); }); return () => { on = false; }; }, []);
  return (
    <section className="login-note">
      <p><strong>로그인해야 계속 남아요</strong><small>{busy ? '로그인하는 중입니다…' : '지금은 이 브라우저에만 저장됩니다.'}</small></p>
      {url && !busy && <><button type="button" onClick={() => startLogin(url)}><img src={kakaoButton} width={183} height={45} alt="카카오 로그인" /></button><small>이름과 이메일은 받지 않고, 카카오 회원번호만 받습니다.</small></>}
    </section>
  );
}

/** 이름을 직접 쓰거나, 저장한 시간표에 나오는 가수 중에서 고른다 */
function ArtistSheet() {
  const [name, setName] = useState(''), artists = loadArtists(), liked = new Set(artists.map(artistKey)), q = artistKey(name);
  const known = [...new Map([...knownNames(), ...loadLibrary().flatMap(x => loadCached(x.id)?.items ?? []).map(i => i.name)].map(n => [artistKey(n), n])).entries()];
  const found = known.filter(([, n]) => matches(n, name)).slice(0, 30);
  const toggle = (n: string) => saveArtists(liked.has(artistKey(n)) ? artists.filter(a => artistKey(a) !== artistKey(n)) : [...artists, n]);
  return (
    <Sheet title="좋아하는 가수 추가">
      <form className="row" onSubmit={e => { e.preventDefault(); const n = name.trim(); if (n && !liked.has(q)) toggle(n); setName(''); }}>
        <input aria-label="가수 이름" placeholder="가수 이름" value={name} maxLength={100} onChange={e => setName(e.target.value)} />
        <button className="btn primary" disabled={!name.trim()}>추가</button>
      </form>
      {found.length > 0 && <><h3>시간표에 나오는 가수</h3><div className="row scrolly">{found.map(([k, n]) => <button key={k} type="button" className={'artist' + (liked.has(k) ? ' on' : '')} aria-pressed={liked.has(k)} onClick={() => toggle(n)}><Icon name="heart" size={18} fill={liked.has(k)} />{n}</button>)}</div></>}
    </Sheet>
  );
}
