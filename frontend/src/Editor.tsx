import { useEffect, useRef, useState } from 'react';
import { STAGE_COLORS, stageColor } from '../../shared/summary';
import { mins, parseTimetable, type Item, type Stage, type Timetable } from '../../shared/timetable';
import { canParse, createTimetable, parsePhotos, updateTimetable } from './api';
import { dropStage, emptyDraft, itemProblem, newItemId, newStage, putItem } from '../../shared/draft';
import { MAX_PHOTOS, shrink } from './photo';
import { back, closeSheet, go, openSheet, setGuard, useLocation } from './router';
import { likedIn, likedText } from './artists';
import { expireMonths } from './months';
import { loadArtists, putLibrary, saveEditToken } from './storage';
import type { Doc } from './TimetablePage';
import { message, say } from './toast';
import { AppBar, Confirm, Icon, Sheet, vars } from './ui';

interface Props { start?: Doc; saved?: { id: string; token: string }; onSaved?: (d: Doc) => void }

/** 시간표 만들기(제목·일정 → 공연 두 단계)와 고치기. M4 사진 인식 결과도 이 화면에서 검토한다 */
export function Editor({ start, saved, onSaved }: Props) {
  const { view, sheet, data } = useLocation();
  const prefill = useRef(saved ? null : data as Partial<Timetable> | null);   // 캘린더에서 넘어온 제목·날짜·장소
  const [tt, setTt] = useState<Timetable>(() => start?.tt ?? emptyDraft(prefill.current ?? {}));
  const [listed, setListed] = useState(start?.listed ?? false);
  const [dirty, setDirty] = useState(false), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false);
  const [stageId, setStageId] = useState(tt.stages[0].id);
  const items = view === 'items' || ['items', 'item', 'stage'].includes(sheet ?? '');
  const stage = tt.stages.find(s => s.id === stageId) ?? tt.stages[0];
  const [photo, setPhoto] = useState(false), [reading, setReading] = useState(false);   // photo: 서버가 사진 인식을 켜 두었는지
  const [shots, setShots] = useState<string[]>([]), [doubt, setDoubt] = useState<ReadonlySet<string>>(new Set()), [notes, setNotes] = useState<string[]>([]);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; if (!saved) void canParse().then(ok => { if (alive.current) setPhoto(ok); }); return () => { alive.current = false; }; }, []);
  useEffect(() => () => shots.forEach(URL.revokeObjectURL), [shots]);
  const change = (next: Timetable) => { setTt(next); setDirty(true); };

  // 작성 중에 나가려 하면 물어본다 (뒤로 버튼, 휴대폰 뒤로가기, 탭 닫기)
  useEffect(() => {
    if (!dirty) return;
    setGuard(() => setAsking(true));
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', f);
    return () => { setGuard(null); removeEventListener('beforeunload', f); };
  }, [dirty]);
  const release = () => { setGuard(null); setDirty(false); };

  /** 사진을 읽어 공연을 채운다. 이미 적은 제목·날짜·장소는 그대로 두고, 원본은 이 화면에서 비교할 때만 쓴다 */
  const readPhotos = async (files: File[]) => {
    if (!files.length) return;
    if (files.length > MAX_PHOTOS) { say(`사진은 ${MAX_PHOTOS}장까지 고를 수 있습니다`); return; }
    setReading(true); setDirty(true);
    try {
      const r = await parsePhotos(await Promise.all(files.map(shrink)));
      if (!alive.current) return;
      setTt(t => ({ ...r.data, title: t.title.trim() || r.data.title, date: t.date ?? r.data.date, venue: t.venue ?? r.data.venue }));
      setStageId(r.data.stages[0].id); setDoubt(new Set(r.uncertain)); setNotes(r.problems); setShots(files.map(f => URL.createObjectURL(f)));
      openSheet('items'); scrollTo(0, 0);
    } catch (e) { if (alive.current) say(message(e)); }
    if (alive.current) setReading(false);
  };

  const save = async () => {
    setBusy(true);
    try {
      const clean = parseTimetable(tt);
      if (saved) {
        const r = await updateTimetable(saved.id, saved.token, clean, listed);
        release(); putLibrary(saved.id, r.data); onSaved?.({ tt: r.data, listed: r.listed }); back();
        say(listed && !r.listed ? '저장했습니다. 신고가 쌓여 목록에는 공개되지 않습니다' : '저장했습니다');
      } else {
        const { id, editToken } = await createTimetable(clean, listed);
        release();
        const kept = saveEditToken(id, editToken);
        putLibrary(id, clean);
        closeSheet(() => { go({ id }, { replace: true }); openSheet('saved', { kept }); });   // 추가 화면을 시간표로 바꿔서, 뒤로 가면 메인이 나오게
      }
      expireMonths();
    } catch (e) { say(message(e)); setBusy(false); }
  };

  const liked = likedIn(tt.items.map(i => i.name), loadArtists());
  const noTitle = !tt.title.trim();
  const list = tt.items.filter(i => i.stageId === stage.id).sort((a, b) => mins(a.start, tt.dayStartHour) - mins(b.start, tt.dayStartHour));
  return (
    <>
      <AppBar title={saved ? (items ? '공연 수정' : '제목·일정 수정') : items ? '공연 입력' : '시간표 추가'} />
      {!items ? (
        <form className="page form" onSubmit={e => { e.preventDefault(); if (saved) void save(); else { openSheet('items'); scrollTo(0, 0); } }}>
          <label>제목<input value={tt.title} maxLength={100} required placeholder="예: 봄밤 페스티벌" onChange={e => change({ ...tt, title: e.target.value })} /></label>
          <label>날짜<input type="date" value={tt.date ?? ''} onChange={e => change({ ...tt, date: e.target.value || null })} /></label>
          <label>장소 (선택)<input value={tt.venue ?? ''} maxLength={100} placeholder="예: 난지한강공원" onChange={e => change({ ...tt, venue: e.target.value || null })} /></label>
          {!saved && (photo
            ? <label className={'photo-soon on' + (reading ? ' busy' : '')}>{reading ? <i className="spinner" aria-hidden="true" /> : <Icon name="camera" size={32} />}<strong role="status">{reading ? '시간표를 분석하는 중…' : '시간표 사진으로 만들기'}</strong>
              <small>{reading ? '최대 30초 정도 걸려요. 이 화면을 열어 두세요.' : `사진 ${MAX_PHOTOS}장까지. AI(Claude)로 보내 읽고, 이 서비스에는 저장하지 않습니다.`}</small>
              <input type="file" accept="image/*" multiple disabled={reading} onChange={e => { void readPhotos([...e.target.files ?? []]); e.target.value = ''; }} /></label>
            : <div className="photo-soon"><Icon name="camera" size={32} /><strong>지금은 사진으로 만들 수 없습니다</strong><small>공연을 직접 입력해 주세요.</small></div>)}
          <label className="switch"><span>다른 사람에게 공개<small>메인과 캘린더에서 다른 사람이 저장할 수 있습니다.</small></span>
            <input type="checkbox" role="switch" checked={listed} onChange={e => { setListed(e.target.checked); setDirty(true); }} /></label>
          <div className="footer">{noTitle && !reading && <p className="need">제목을 입력하면 {saved ? '저장할' : '다음으로 넘어갈'} 수 있습니다.</p>}<button className="btn primary wide tall" disabled={busy || reading || noTitle}>{busy ? '저장 중…' : saved ? '저장' : '다음: 공연 입력'}</button></div>
        </form>
      ) : (
        <main className={'page' + (shots.length ? ' review' : '')}>
          {shots.length > 0 && <Shots shots={shots} />}
          <div>
          {shots.length > 0 && <div className="review-note"><strong>사진과 맞는지 확인해 주세요{tt.items.some(i => doubt.has(i.id)) && ` · 확인 필요 ${tt.items.filter(i => doubt.has(i.id)).length}개`}</strong>{!tt.title.trim() && <p>제목을 읽지 못했습니다. 뒤로 가서 제목을 적어 주세요.</p>}{notes.map((n, i) => <p key={i}>{n}</p>)}</div>}
          <p className="hint">스테이지를 고르고 공연을 추가하세요. {tt.dayStartHour}시 전은 다음 날로 봅니다.</p>
          {liked.length > 0 && <p className="liked" role="status"><Icon name="heart" size={16} fill />{likedText(liked)}</p>}
          <div className="row chips">
            {tt.stages.map((s, i) => <button key={s.id} type="button" className="chip" aria-pressed={s.id === stage.id} onClick={() => setStageId(s.id)}><i style={{ background: stageColor(tt, i) }} />{s.name}{tt.items.some(x => x.stageId === s.id && doubt.has(x.id)) && <Icon name="warning" size={16} />}</button>)}
            {tt.stages.length < 20 && <button type="button" className="chip add" onClick={() => { const s = newStage(tt.stages, `스테이지 ${tt.stages.length + 1}`); change({ ...tt, stages: [...tt.stages, s] }); setStageId(s.id); openSheet('stage', s.id); }}><Icon name="plus" size={16} />스테이지</button>}
          </div>
          <div className="sec"><h2>{stage.name}</h2><button type="button" className="text-btn" onClick={() => openSheet('stage', stage.id)}>이름·색 수정</button></div>
          <ul className="list spaced">
            {list.map(i => <li key={i.id}><button type="button" className={'item-row' + (doubt.has(i.id) ? ' doubt' : '')} onClick={() => openSheet('item', i.id)}><strong>{i.name}{doubt.has(i.id) && <small><Icon name="warning" size={14} />확인 필요</small>}</strong><span>{i.start}–{i.end}</span></button></li>)}
          </ul>
          {!list.length && <p className="state">아직 공연이 없습니다.</p>}
          <button type="button" className="btn wide tall" onClick={() => openSheet('item')}>공연 추가</button>
          <div className="footer">{(noTitle || !tt.items.length) && <p className="need">{noTitle ? '뒤로 가서 제목을 입력하면 저장할 수 있습니다.' : '공연을 1개 이상 추가하면 저장할 수 있습니다.'}</p>}<button type="button" className="btn primary wide tall" disabled={busy || !tt.items.length || noTitle} onClick={save}>{busy ? '저장 중…' : `저장 (공연 ${tt.items.length}개)`}</button></div>
          </div>
        </main>
      )}
      {sheet === 'item' && <ItemSheet key={String(data)} tt={tt} stage={stage} item={tt.items.find(i => i.id === data) ?? null} onChange={next => { change(next); if (typeof data === 'string') setDoubt(d => new Set([...d].filter(x => x !== data))); }} />}
      {sheet === 'stage' && tt.stages.some(s => s.id === data) && <StageSheet tt={tt} stage={tt.stages.find(s => s.id === data)!} onChange={change} />}
      {asking && <Confirm title="작성을 그만둘까요?" body="입력한 내용은 저장되지 않습니다." yes="그만두기" no="계속 작성" onYes={() => { release(); back(); }} onNo={() => setAsking(false)} />}
    </>
  );
}

/** 인식 결과와 나란히 보는 원본 사진. 누르면 크게 */
function Shots({ shots }: { shots: string[] }) {
  const [big, setBig] = useState(false);
  return <div className="shots"><button type="button" aria-label={big ? '사진 작게' : '사진 크게'} className={big ? 'big' : ''} onClick={() => setBig(!big)}>{shots.map((s, i) => <img key={s} src={s} alt={`올린 시간표 사진 ${i + 1}`} />)}</button></div>;
}

function ItemSheet({ tt, stage, item, onChange }: { tt: Timetable; stage: Stage; item: Item | null; onChange: (t: Timetable) => void }) {
  const blank = { name: '', start: '', end: '', stageId: stage.id };
  const [v, setV] = useState(item ? { name: item.name, start: item.start, end: item.end ?? '', stageId: item.stageId } : blank);
  const [problem, setProblem] = useState<string | null>(null), nameBox = useRef<HTMLInputElement>(null);
  const put = (again: boolean) => {
    const bad = itemProblem({ ...v, end: v.end || null }, tt.dayStartHour);
    if (bad) { setProblem(bad); return; }
    onChange(putItem(tt, { id: item?.id ?? newItemId(tt.items, v.stageId, v.start), stageId: v.stageId, name: v.name.trim(), start: v.start, end: v.end || null, note: item?.note ?? null }));
    if (!again) { closeSheet(); return; }
    say(v.name.trim() + ' 추가');
    setProblem(null); setV({ ...blank, stageId: v.stageId, start: v.end }); nameBox.current?.focus();
  };
  return (
    <Sheet title={item ? '공연 수정' : '공연 추가'} sub={stage.name}>
      <form className="form" onSubmit={e => { e.preventDefault(); put(false); }}>
        <label>가수 이름<input ref={nameBox} value={v.name} maxLength={100} onChange={e => setV({ ...v, name: e.target.value })} /></label>
        <div className="row even"><label>시작<input type="time" value={v.start} onChange={e => setV({ ...v, start: e.target.value })} /></label><label>끝 (모르면 비움)<input type="time" value={v.end} onChange={e => setV({ ...v, end: e.target.value })} /></label></div>
        {item && tt.stages.length > 1 && <label>스테이지<select value={v.stageId} onChange={e => setV({ ...v, stageId: e.target.value })}>{tt.stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        {problem && <p className="problem" role="alert">{problem}</p>}
        <div className="row even">
          {item ? <button type="button" className="btn danger tall" onClick={() => { onChange({ ...tt, items: tt.items.filter(i => i.id !== item.id) }); closeSheet(); }}>공연 삭제</button> : <button type="button" className="btn tall" onClick={() => put(true)}>추가하고 계속</button>}
          <button className="btn primary tall">{item ? '확인' : '추가'}</button>
        </div>
      </form>
    </Sheet>
  );
}

function StageSheet({ tt, stage, onChange }: { tt: Timetable; stage: Stage; onChange: (t: Timetable) => void }) {
  const [name, setName] = useState(stage.name), [hall, setHall] = useState(stage.hall ?? ''), [door, setDoor] = useState(stage.doorOpen ?? ''), [color, setColor] = useState(stage.color ?? STAGE_COLORS[0]);
  const count = tt.items.filter(i => i.stageId === stage.id).length;
  return (
    <Sheet title="스테이지 수정">
      <form className="form" onSubmit={e => { e.preventDefault(); onChange({ ...tt, stages: tt.stages.map(s => (s.id === stage.id ? { ...s, name: name.trim(), hall: hall.trim() || null, doorOpen: door || null, color } : s)) }); closeSheet(); }}>
        <label>이름<input value={name} maxLength={60} required onChange={e => setName(e.target.value)} /></label>
        <div className="row even"><label>위치 (선택)<input value={hall} maxLength={60} placeholder="예: HALL 7" onChange={e => setHall(e.target.value)} /></label><label>입장 (선택)<input type="time" value={door} onChange={e => setDoor(e.target.value)} /></label></div>
        <fieldset className="row colors"><legend>색</legend>{STAGE_COLORS.map((c, i) => <button key={c} type="button" aria-label={`색 ${i + 1}`} aria-pressed={c === color} style={vars({ '--c': c })} onClick={() => setColor(c)}>{c === color && <Icon name="check" size={18} />}</button>)}</fieldset>
        <div className="row even">
          {tt.stages.length > 1 && <button type="button" className="btn danger tall" onClick={() => { onChange(dropStage(tt, stage.id)); closeSheet(); }}>{count ? `공연 ${count}개와 삭제` : '스테이지 삭제'}</button>}
          <button className="btn primary tall" disabled={!name.trim()}>확인</button>
        </div>
      </form>
    </Sheet>
  );
}
