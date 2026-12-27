import { useEffect, useMemo, useRef, useState } from 'react';
import { parseTimetable, type Timetable } from '../../shared/timetable';
import { createTimetable, deleteTimetable, getTimetable, updateTimetable } from './api';
import { Grid } from './Grid';
import { makeLink, readRoute } from './links';
import { MyPicks } from './MyPicks';
import { ShareBar } from './ShareBar';
import { loadEditToken, loadPicks, saveEditToken, savePicks } from './storage';
import { schedule } from './time';

const DEFAULT_ID = 'countdown-2026';   // 주소에 schedule 이 없을 때 보여 줄 타임테이블 (public/data)
const FALLBACK_COLORS = ['#19d9f5', '#ff6a33', '#eef1ef', '#2ff253', '#ffd23e', '#b79bff'];

const route = readRoute(location.href);
// 수정용 링크로 열면 권한을 이 브라우저에 기억하고, 주소에서는 바로 지운다 (주소를 그대로 공유하는 실수를 막으려고)
if (route.id && route.editToken) {
  saveEditToken(route.id, route.editToken);
  history.replaceState(null, '', makeLink(location.href, { id: route.id, picks: route.picks }));
}

/** 화면에 있는 타임테이블. id 가 null 이면 아직 저장하지 않은 기본 타임테이블 */
interface Doc { id: string | null; token: string | null; tt: Timetable; notice: { tokenKept: boolean } | null }
const message = (e: unknown) => (e instanceof Error ? e.message : '문제가 생겼습니다. 다시 해 주세요');

async function loadDoc(): Promise<Doc> {
  if (route.id) {
    const { data } = await getTimetable(route.id);
    return { id: route.id, token: route.editToken ?? loadEditToken(route.id), tt: data, notice: null };
  }
  const res = await fetch(`${import.meta.env.BASE_URL}data/${DEFAULT_ID}.json`);
  if (!res.ok) throw new Error('타임테이블을 불러오지 못했습니다. 새로고침해 주세요');
  return { id: null, token: null, tt: parseTimetable(await res.json()), notice: null };
}

export function App() {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { loadDoc().then(setDoc, e => setError(message(e))); }, []);
  // 저장하면서 주소를 바꾼 뒤 뒤로 가기를 누르면 그 주소의 화면을 새로 연다
  useEffect(() => { const f = () => location.reload(); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);

  if (error) return <header className="top"><h1>타임테이블을 열 수 없습니다</h1><p>{error}</p><p><a href={makeLink(location.href, {})}>기본 타임테이블 보기</a></p></header>;
  if (!doc) return <header className="top"><p role="status">불러오는 중…</p></header>;
  return <Viewer doc={doc} setDoc={setDoc} />;
}

function Viewer({ doc, setDoc }: { doc: Doc; setDoc: (d: Doc) => void }) {
  const { tt } = doc, picksId = doc.id ?? DEFAULT_ID;
  const slots = useMemo(() => schedule(tt), [tt]);
  const colors = useMemo(() => new Map(tt.stages.map((s, i) => [s.id, s.color ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length]])), [tt]);
  const [mine, setMine] = useState<ReadonlySet<string>>(() => new Set(loadPicks(picksId)));
  const [shared, setShared] = useState<ReadonlySet<string> | null>(() => route.picks && new Set(route.picks));
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number>(undefined);
  const chosen = slots.filter(s => (shared ?? mine).has(s.id));

  useEffect(() => { document.title = tt.title + ' 타임테이블'; }, [tt.title]);

  const say = (text: string) => { setToast(text); clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 3000); };
  const changePicks = (next: ReadonlySet<string>) => { setMine(next); savePicks(picksId, next); };
  const toggle = (id: string) => { const next = new Set(mine); if (!next.delete(id)) next.add(id); changePicks(next); };
  const copy = async (link: string, done: string) => {
    try { await navigator.clipboard.writeText(link); say(done); } catch { window.prompt('아래 링크를 복사해 주세요', link); }
  };
  const closeShared = () => { setShared(null); history.replaceState(null, '', makeLink(location.href, { id: doc.id })); };

  const save = async () => {
    try {
      const { id, editToken } = await createTimetable(tt);
      savePicks(id, mine);   // 고른 공연도 새 주소로 이어지게
      const tokenKept = saveEditToken(id, editToken);
      history.pushState(null, '', makeLink(location.href, { id }));
      setShared(null);
      setDoc({ id, token: editToken, tt, notice: { tokenKept } });
    } catch (e) { say(message(e)); }
  };
  const rename = async (title: string) => {
    try {
      const { data } = await updateTimetable(doc.id!, doc.token!, { ...tt, title });
      setDoc({ ...doc, tt: data });
      say('제목을 바꿨습니다');
      return true;
    } catch (e) { say(message(e)); return false; }
  };
  const remove = async () => {
    if (!confirm(`'${tt.title}' 공유를 삭제할까요? 링크를 받은 사람도 더는 볼 수 없고, 되돌릴 수 없습니다.`)) return;
    try {
      await deleteTimetable(doc.id!, doc.token!);
      saveEditToken(doc.id!, null);
      savePicks(doc.id!, null);
      location.replace(makeLink(location.href, {}));
    } catch (e) { say(message(e)); }
  };

  const [, name, year] = tt.title.match(/^(.*?)\s*(\d{4}(?:[–-]\d{2,4})?)?$/s)!;
  return (
    <>
      <header className="top">
        <h1>{name} {year && <span className="yr">{year}</span>}</h1>
        <p>{[tt.date?.replaceAll('-', '.'), tt.venue].filter(Boolean).join(' ')}</p>
        <p>가수를 누르면 내 타임테이블에 담기고, 다시 누르면 빠집니다. {tt.mapUrl && <a href="#map">행사장 약도 보기</a>}</p>
        <ShareBar saved={!!doc.id} canEdit={!!doc.token} title={tt.title} notice={doc.notice} onSave={save} onRename={rename} onDelete={remove}
          onCopyLink={() => copy(makeLink(location.href, { id: doc.id }), '공유 링크를 복사했습니다')}
          onCopyEditLink={() => copy(makeLink(location.href, { id: doc.id, editToken: doc.token }), '수정용 링크를 복사했습니다. 다른 사람에게는 보내지 마세요')} />
        {shared && (
          <div className="notice">
            <strong>공유받은 선택을 보고 있습니다.</strong> 가져오면 내가 고른 공연에 더해집니다.
            <div className="row">
              <button type="button" className="btn primary" onClick={() => { changePicks(new Set([...mine, ...chosen.map(s => s.id)])); closeShared(); say('내 타임테이블로 가져왔습니다'); }}>내 것으로 가져오기</button>
              <button type="button" className="btn" onClick={closeShared}>내 타임테이블 보기</button>
            </div>
          </div>
        )}
        <p className="swipe">← 좌우로 밀면 다른 스테이지가 보입니다 →</p>
      </header>

      <main className="wrap">
        <div>
          <Grid tt={tt} slots={slots} colors={colors} picks={shared ?? mine} onToggle={shared ? null : toggle} />
          {tt.notices.length > 0 && <div className="extra">{tt.notices.map((text, i) => {
            const m = text.match(/^(.{1,14}?): (.+)$/);   // "제목: 내용" 꼴이면 제목을 강조
            return <div key={i}>{m ? <><strong>{m[1]}</strong>{m[2]}</> : text}</div>;
          })}</div>}
        </div>
        <MyPicks tt={tt} chosen={chosen} colors={colors} readOnly={!!shared} onRemove={toggle} onClear={() => changePicks(new Set())}
          onCopyLink={() => copy(makeLink(location.href, { id: doc.id, picks: chosen.map(s => s.id) }), '내 선택 링크를 복사했습니다')} />
      </main>

      {tt.mapUrl && (
        <section className="map" id="map">
          <h2>FESTIVAL MAP</h2>
          <p>위치 관계만 옮긴 약도입니다. 거리와 크기는 정확하지 않으니 현장에서는 공식 지도를 우선하세요. 휴대폰에서는 좌우로 밀어서 봅니다.</p>
          <div className="mscroll"><img src={import.meta.env.BASE_URL + tt.mapUrl} alt="행사장 약도" /></div>
        </section>
      )}
      <div className={'toast' + (toast ? ' on' : '')} role="status">{toast}</div>
    </>
  );
}
