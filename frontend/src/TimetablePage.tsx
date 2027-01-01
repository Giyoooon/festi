import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { stageColor } from '../../shared/summary';
import { mins, type Timetable } from '../../shared/timetable';
import { expireMonths } from './months';
import { ApiError, deleteTimetable, getTimetable, reportTimetable } from './api';
import { shortDate } from './dates';
import { Editor } from './Editor';
import { Grid } from './Grid';
import { SAMPLE_ID } from './links';
import { useOffline } from './offline';
import { PictureSheet } from './PictureSheet';
import { MapView } from './MapView';
import { countText, MyPicks } from './MyPicks';
import { closeSheet, go, linkTo, openSheet, useLocation } from './router';
import { artistKey } from './artists';
import { dropLibrary, inLibrary, loadArtists, loadCached, loadChecked, loadEditToken, loadPicks, loadZoom, putLibrary, saveEditToken, savePicks, saveZoom, setChecked } from './storage';
import { schedule, type Slot } from './time';
import { copy, message, say } from './toast';
import { AppBar, Confirm, Icon, IconButton, Link, removeFromLibrary, saveToLibrary, Sheet } from './ui';

/** 저장한 시간표는 이 시간 안에 다시 열면 서버에 묻지 않는다. 연결이 안 됐으면 조금 뒤에 다시 해 본다 */
const FRESH = 6 * 3600_000, RETRY = 30 * 60_000;

export interface Doc { tt: Timetable; listed: boolean }

const wide = matchMedia('(min-width:861px)');
const useWide = () => useSyncExternalStore(f => { wide.addEventListener('change', f); return () => wide.removeEventListener('change', f); }, () => wide.matches);

/** 시간표 하나를 불러와서 보기·약도·수정 화면에 넘긴다 */
export function TimetablePage({ id }: { id: string }) {
  const { view } = useLocation();
  const [doc, setDoc] = useState<Doc | null>(() => { const tt = loadCached(id); return tt && { tt, listed: false }; });
  const [error, setError] = useState<string | null>(null), [fresh, setFresh] = useState(id === SAMPLE_ID);
  const token = loadEditToken(id), canEdit = !!token;
  useEffect(() => {
    if (id === SAMPLE_ID) return;
    const ago = Date.now() - loadChecked(id);
    if (ago >= 0 && ago < FRESH && loadCached(id) && !canEdit) return;   // 수정할 수 있는 사람은 늘 새 내용을 받는다
    let live = true;
    getTimetable(id).then(r => {
      if (!live) return;
      setDoc({ tt: r.data, listed: r.listed }); setFresh(true);
      if (inLibrary(id)) { putLibrary(id, r.data); setChecked(id, Date.now()); }
    }, e => {
      if (!live) return;
      if (!loadCached(id)) { setError(message(e)); return; }
      setChecked(id, Date.now() - FRESH + RETRY);
      say(e instanceof ApiError && e.status === 404 ? '만든 사람이 지운 시간표입니다. 저장해 둔 내용을 보여 드립니다' : '인터넷 연결이 없어 저장해 둔 내용을 보여 드립니다');
    });
    return () => { live = false; };
  }, [id, canEdit]);   // 수정용 링크로 열면 권한이 조금 뒤에 생긴다

  if (error) return <><AppBar title="시간표" /><main className="page"><div className="state"><p>{error}</p><Link to={{ page: 'home' }} replace className="btn">메인으로</Link></div></main></>;
  if (!doc) return <><AppBar title="시간표" /><p className="state" role="status">불러오는 중…</p></>;
  if (view === 'map' && doc.tt.mapUrl) return <MapView src={import.meta.env.BASE_URL + doc.tt.mapUrl} title={doc.tt.title} />;
  // 저장해 둔 옛 내용으로 새 내용을 덮어쓰지 않게, 서버에서 받은 뒤에만 고친다
  if ((view === 'edit' || view === 'items') && token) return fresh ? <Editor start={doc} saved={{ id, token }} onSaved={setDoc} /> : <><AppBar title="수정" /><p className="state" role="status">불러오는 중…</p></>;
  const check = async () => {
    try { const r = await getTimetable(id); setDoc({ tt: r.data, listed: r.listed }); setFresh(true); putLibrary(id, r.data); setChecked(id, Date.now()); say(JSON.stringify(r.data) === JSON.stringify(doc.tt) ? '바뀐 내용이 없습니다' : '바뀐 내용을 받았습니다'); } catch (e) { say(message(e)); }
  };
  return <Viewer id={id} doc={doc} token={token} onCheck={check} />;
}

function Viewer({ id, doc, token, onCheck }: { id: string; doc: Doc; token: string | null; onCheck: () => Promise<void> }) {
  const { tt } = doc, { sheet, data, picks: linked } = useLocation(), isWide = useWide();
  const slots = useMemo(() => schedule(tt), [tt]);
  const colors = useMemo(() => new Map(tt.stages.map((s, i) => [s.id, stageColor(tt, i)])), [tt]);
  const [busy, setBusy] = useState(false);
  const mine = new Set(loadPicks(id)), shown = linked ? new Set(linked) : mine, chosen = slots.filter(s => shown.has(s.id));
  const liked = new Set(loadArtists().map(artistKey)), saved = inLibrary(id), zoom = loadZoom(), { ready } = useOffline();
  useEffect(() => { document.title = tt.title + ' 타임테이블'; }, [tt.title]);

  // 누르는 순간의 값을 읽는다 (연달아 눌러도 앞의 것이 사라지지 않게)
  const setPick = (s: Slot, on: boolean) => { const next = new Set(loadPicks(id)); if (on) next.add(s.id); else next.delete(s.id); savePicks(id, next); };
  const save = () => { saveToLibrary(id, tt); say('내 시간표에 저장했습니다'); };
  const toggle = (s: Slot) => {
    if (loadPicks(id).includes(s.id)) { setPick(s, false); say(s.name + ' 뺌', { label: '되돌리기', run: () => setPick(s, true) }); return; }
    setPick(s, true);
    if (!inLibrary(id)) { saveToLibrary(id, tt); say('고른 공연과 함께 내 시간표에 저장했습니다'); }
  };
  const clear = () => { const before = loadPicks(id); savePicks(id, []); say('모두 지웠습니다', { label: '되돌리기', run: () => savePicks(id, before) }); };
  const importPicks = () => { savePicks(id, new Set([...loadPicks(id), ...chosen.map(s => s.id)])); if (!inLibrary(id)) saveToLibrary(id, tt); go({ id }, { replace: true }); say('내 타임테이블로 가져왔습니다'); };
  const copyLink = () => copy(linkTo({ id }), '공유 링크를 복사했습니다');
  const copyEdit = () => copy(linkTo({ id, editToken: token }), '수정용 링크를 복사했습니다. 다른 사람에게는 보내지 마세요');
  const remove = async () => {
    setBusy(true);
    try { await deleteTimetable(id, token!); expireMonths(); } catch (e) { say(message(e)); setBusy(false); return; }
    dropLibrary(id); saveEditToken(id, null); savePicks(id, null);
    closeSheet(() => { go({ page: 'home' }, { replace: true }); say('삭제했습니다'); });
  };
  const report = async () => {
    setBusy(true);
    try { await reportTimetable(id); closeSheet(); say('신고했습니다. 여러 사람이 신고하면 목록에서 내려갑니다'); } catch (e) { say(message(e)); }
    setBusy(false);
  };

  const picksList = <MyPicks tt={tt} chosen={chosen} colors={colors} readOnly={!!linked} onRemove={toggle} onClear={clear} onPicture={() => openSheet('image', null, sheet !== null)} onCopyLink={() => copy(linkTo({ id, picks: chosen.map(s => s.id) }), '내 선택 링크를 복사했습니다')} />;
  const importRow = linked && <div className="row even"><button type="button" className="btn" onClick={() => go({ id }, { replace: true })}>내 것 보기</button><button type="button" className="btn primary" onClick={importPicks}>내 것으로 가져오기</button></div>;
  const picksTitle = linked ? '공유받은 선택' : '내 타임테이블';
  const more = (label: string, run: () => void, cls = '') => <li><button type="button" className={cls} onClick={run}>{label}</button></li>;

  return (
    <div className={'viewer ' + zoom}>
      <AppBar title={tt.title} meta={[tt.date && shortDate(tt.date), tt.venue].filter(Boolean).join(' · ')}>
        <IconButton name="share" label="공유 링크 복사" onClick={copyLink} /><IconButton name="more" label="더보기" onClick={() => openSheet('more')} />
      </AppBar>
      <div className="tools">
        <div className="seg" role="group" aria-label="시간표 크기">{([['fit', '한눈에'], ['big', '크게']] as const).map(([z, label]) => <button key={z} type="button" aria-pressed={zoom === z} onClick={() => saveZoom(z)}>{label}</button>)}</div>
        {ready && saved && <span className="ready"><Icon name="check" size={12} />오프라인 준비 완료</span>}
        {tt.mapUrl && <Link to={{ id, view: 'map' }} className="map-btn"><Icon name="map" size={18} />약도</Link>}
      </div>
      <main className="wrap">
        <Grid tt={tt} slots={slots} colors={colors} picks={shown} liked={liked} zoom={zoom} onToggle={linked ? null : toggle} />
        {isWide && <aside className="side" aria-label={picksTitle}>
          {!saved && !linked && <button type="button" className="btn primary wide tall" onClick={save}>내 시간표에 저장</button>}
          <h2>{picksTitle} <span>{countText(chosen)}</span></h2>{importRow}{picksList}
        </aside>}
      </main>
      {!isWide && (saved || linked || chosen.length > 0
        ? <button type="button" className="picks-bar" aria-haspopup="dialog" onClick={() => openSheet('picks')}>{picksTitle} <span>{countText(chosen)}</span><i aria-hidden="true">▲</i></button>
        : <div className="save-bar"><button type="button" className="btn primary wide tall" onClick={save}>내 시간표에 저장</button></div>)}

      {sheet === 'picks' && !isWide && <Sheet title={picksTitle} sub={countText(chosen)}>{importRow}{picksList}</Sheet>}
      {sheet === 'more' && (
        <Sheet title="더보기">
          <ul className="menu">
            {more('이미지로 저장', () => openSheet('image', null, true))}
            {saved && id !== SAMPLE_ID && more('바뀐 내용 확인', () => closeSheet(() => { void onCheck(); }))}
            {more('행사 안내 (입장 시간, 부스)', () => openSheet('info', null, true))}
            {token && <>{more('제목·일정 수정', () => go({ id, view: 'edit' }, { replace: true }))}{more('공연 수정', () => go({ id, view: 'items' }, { replace: true }))}{more('수정용 링크 복사', copyEdit)}</>}
            {saved ? more('내 시간표에서 빼기', () => closeSheet(() => removeFromLibrary(id))) : more('내 시간표에 저장', () => closeSheet(save))}
            {token ? more('삭제', () => openSheet('delete', null, true), 'bad') : id !== SAMPLE_ID && more('신고', () => openSheet('report', null, true), 'bad')}
          </ul>
        </Sheet>
      )}
      {sheet === 'image' && <PictureSheet tt={tt} slots={slots} picks={shown} colors={colors} />}
      {sheet === 'info' && <Sheet title="행사 안내"><Info tt={tt} /></Sheet>}
      {sheet === 'saved' && (
        <Sheet title="저장했습니다">
          <p>링크를 아는 사람은 이 시간표를 볼 수 있습니다. {(data as { kept?: boolean } | null)?.kept === false ? '이 브라우저는 수정 권한을 기억하지 못하니' : '수정과 삭제는 이 브라우저에서만 되니, 다른 기기에서도 고치려면'} 수정용 링크를 보관해 주세요.</p>
          <button type="button" className="btn primary wide tall" onClick={copyLink}>공유 링크 복사</button><button type="button" className="btn wide tall" onClick={copyEdit}>수정용 링크 복사</button>
        </Sheet>
      )}
      {sheet === 'delete' && <Confirm title="시간표를 삭제할까요?" body="링크를 받은 사람도 더는 볼 수 없고, 되돌릴 수 없습니다." yes="삭제" busy={busy} onYes={remove} />}
      {sheet === 'report' && <Confirm title="이 시간표를 신고할까요?" body="잘못된 정보나 문제가 되는 내용일 때 신고해 주세요." yes="신고" busy={busy} onYes={report} />}
    </div>
  );
}

function Info({ tt }: { tt: Timetable }) {
  const doors = tt.stages.filter(s => s.doorOpen).sort((a, b) => mins(a.doorOpen!, tt.dayStartHour) - mins(b.doorOpen!, tt.dayStartHour));
  if (!doors.length && !tt.notices.length) return <p className="state">등록된 안내가 없습니다.</p>;
  return (
    <dl className="info">
      {doors.map(s => <div key={s.id}><dt>{s.doorOpen}</dt><dd>{[s.name, s.hall].filter(Boolean).join(' · ')} 입장</dd></div>)}
      {tt.notices.map((text, i) => { const m = text.match(/^(.{1,14}?): (.+)$/); return <div key={i}>{m ? <><dt>{m[1]}</dt><dd>{m[2]}</dd></> : <dd>{text}</dd>}</div>; })}
    </dl>
  );
}
