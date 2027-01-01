// 여러 화면에서 쓰는 부품. 이름과 모양은 Figma "2 컴포넌트" 와 같다 (DESIGN.md)
import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Listed, Summary, Thumb } from '../../shared/summary';
import { countSave, getTimetable } from './api';
import { dday, longDate, shortDate, today } from './dates';
import type { Page, Route } from './links';
import { SAMPLE_ID } from './links';
import { expireMonths } from './months';
import { back, closeSheet, go, linkTo } from './router';
import { dropLibrary, inLibrary, loadCached, loadPicks, putLibrary, setChecked } from './storage';
import { message, say } from './toast';

const PATHS = {
  calendar: 'M4 6.5H20V20H4Z M4 10.5H20 M8 3.5V8 M16 3.5V8', home: 'M4 11L12 4L20 11V20H14.5V14.5H9.5V20H4Z',
  user: 'M12 12A4 4 0 1 0 12 4A4 4 0 1 0 12 12Z M4.5 20.5C5 16.5 8 15 12 15C16 15 19 16.5 19.5 20.5', plus: 'M12 5V19 M5 12H19', minus: 'M5 12H19',
  heart: 'M12 20L4.6 12.4A4.6 4.6 0 0 1 12 7A4.6 4.6 0 0 1 19.4 12.4Z', back: 'M15 5L8 12L15 19', next: 'M9 5L16 12L9 19',
  share: 'M12 15V4 M8 8L12 4L16 8 M5 13V20H19V13', camera: 'M4 8H8L9.5 5.5H14.5L16 8H20V19H4Z M12 16.5A3.3 3.3 0 1 0 12 9.9A3.3 3.3 0 1 0 12 16.5Z',
  bookmark: 'M6 4H18V20L12 15.5L6 20Z', close: 'M6 6L18 18 M18 6L6 18', check: 'M4.5 12.5L10 18L19.5 6.5',
  map: 'M4 6L9.5 4L14.5 6L20 4V18L14.5 20L9.5 18L4 20Z M9.5 4V18 M14.5 6V20', more: 'M12 5.5V5.6 M12 12V12.1 M12 18.5V18.6',
  warning: 'M12 4L21 20H3Z M12 10V14.5 M12 17V17.1',
};
export const Icon = ({ name, size = 24, fill = false }: { name: keyof typeof PATHS; size?: number; fill?: boolean }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'more' ? 2.8 : name === 'check' ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);
export const IconButton = ({ name, label, onClick, size }: { name: keyof typeof PATHS; label: string; onClick: () => void; size?: number }) =>
  <button type="button" className="icon-btn" aria-label={label} title={label} onClick={onClick}><Icon name={name} size={size} /></button>;

/** 앱 안에서 이동하는 링크. 새 탭으로 열기도 된다 */
export function Link({ to, data, replace, children, ...rest }: { to: Partial<Route>; data?: unknown; replace?: boolean; children: ReactNode; className?: string; 'aria-current'?: 'page' | undefined }) {
  const click = (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to, { data, replace }); };
  return <a href={linkTo(to)} onClick={click} {...rest}>{children}</a>;
}

const TABS: [Page, keyof typeof PATHS, string][] = [['calendar', 'calendar', '캘린더'], ['home', 'home', '메인'], ['my', 'user', '마이']];
export const TabBar = ({ page }: { page: Page }) => (
  <nav className="tabs" aria-label="주 메뉴">
    {TABS.map(([p, icon, label]) => <Link key={p} to={{ page: p }} replace={page !== 'home'} aria-current={p === page ? 'page' : undefined}><Icon name={icon} />{label}</Link>)}
  </nav>
);
export const AppBar = ({ title, meta, children }: { title: string; meta?: string; children?: ReactNode }) => (
  <header className="appbar">
    <IconButton name="back" label="뒤로" onClick={back} />
    <div><h1>{title}</h1>{meta && <p>{meta}</p>}</div>
    {children}
  </header>
);

/** 아래에서 올라오는 창. 닫기 버튼, 바깥 누르기, Esc, 휴대폰 뒤로가기로 닫힌다 */
export function Sheet({ title, sub, children, center = false, onClose = () => closeSheet() }: { title: string; sub?: string; children: ReactNode; center?: boolean; onClose?: () => void }) {
  const box = useRef<HTMLDivElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const page = document.getElementById('root')!, before = document.activeElement as HTMLElement | null;
    page.inert = true;   // 창 뒤의 화면은 누르거나 읽히지 않게
    document.documentElement.classList.add('locked');
    box.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    addEventListener('keydown', esc);
    return () => { page.inert = false; document.documentElement.classList.remove('locked'); removeEventListener('keydown', esc); before?.focus?.(); };
  }, []);
  return createPortal(
    <div className={'scrim' + (center ? ' center' : '')} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={center ? 'dialog' : 'sheet'} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        {center ? <h2>{title}</h2> : <div className="sheet-head"><h2>{title}</h2>{sub && <span>{sub}</span>}<IconButton name="close" label="닫기" size={20} onClick={onClose} /></div>}
        {children}
      </div>
    </div>, document.body);
}
/** 되돌릴 수 없는 행동 앞에서만 쓴다 */
export const Confirm = ({ title, body, yes, no = '취소', busy = false, onYes, onNo = () => closeSheet() }: { title: string; body: string; yes: string; no?: string; busy?: boolean; onYes: () => void; onNo?: () => void }) => (
  <Sheet title={title} center onClose={onNo}>
    <p>{body}</p>
    <div className="row even"><button type="button" className="btn danger" disabled={busy} onClick={onYes}>{busy ? '잠시만요…' : yes}</button><button type="button" className="btn primary" disabled={busy} onClick={onNo}>{no}</button></div>
  </Sheet>
);

/** 시간표를 줄인 그림 */
export const Mini = ({ thumb }: { thumb: Thumb }) => (
  <span className="mini" aria-hidden="true">
    {thumb.map((c, i) => <span key={i}>{c.bars.map(([a, h], n) => <i key={n} style={{ top: a + '%', height: h + '%', background: c.color }} />)}</span>)}
  </span>
);

// ───────────── 시간표 목록 ─────────────
/** 내 시간표에 넣는다. 서버에는 저장한 사람 수만 알린다 */
export async function saveToLibrary(id: string, known?: Parameters<typeof putLibrary>[1]) {
  putLibrary(id, known ?? loadCached(id) ?? (await getTimetable(id)).data);
  if (id !== SAMPLE_ID) { setChecked(id, Date.now()); countSave(id, true); expireMonths(); }
}
export function removeFromLibrary(id: string) {
  const tt = loadCached(id), at = loadPicks(id).length;
  dropLibrary(id);
  if (id !== SAMPLE_ID) { countSave(id, false); expireMonths(); }
  say(at ? '내 시간표에서 뺐습니다. 고른 공연은 남아 있습니다' : '내 시간표에서 뺐습니다', tt ? { label: '되돌리기', run: () => { saveToLibrary(id, tt).catch(() => {}); } } : undefined);
}

const picked = (id: string) => { const n = loadPicks(id).length; return n ? `고른 공연 ${n}개` : '아직 고른 공연이 없습니다'; };
const joined = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(' · ');

export function HeroCard({ item }: { item: Summary }) {
  return (
    <Link to={{ id: item.id }} className="hero">
      <Mini thumb={item.thumb} />
      <span>{item.date && <><b className="dday">{dday(item.date, today())}</b><b>{shortDate(item.date)}</b></>}<small>{picked(item.id)}</small></span>
      <strong>{item.title}</strong>{item.venue && <small>{item.venue}</small>}
    </Link>
  );
}
/** 목록 한 줄. mine 이면 고른 공연 수, 아니면 저장한 사람 수를 보여 준다 */
export function TimetableRow({ item, mine = false }: { item: Summary | Listed; mine?: boolean }) {
  const saved = inLibrary(item.id), saves = 'saves' in item ? item.saves : 0;
  const toggle = () => { if (saved) removeFromLibrary(item.id); else saveToLibrary(item.id).then(() => say('내 시간표에 저장했습니다'), e => say(message(e))); };
  return (
    <li className="tt-row">
      <Link to={{ id: item.id }}>
        <Mini thumb={item.thumb} />
        <span><strong>{item.title}</strong><small>{joined(item.date && longDate(item.date), mine ? item.venue : `스테이지 ${item.stages}개`)}</small><small>{mine ? picked(item.id) : joined(`공연 ${item.items}개`, saves > 0 && `${saves}명이 저장`)}</small></span>
      </Link>
      <button type="button" className={'icon-btn' + (saved ? ' on' : '')} aria-pressed={saved} aria-label={item.title + ' 저장'} onClick={toggle}><Icon name="bookmark" fill={saved} /></button>
    </li>
  );
}
export const vars = (v: Record<string, string | number>) => v as CSSProperties;
