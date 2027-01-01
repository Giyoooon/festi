// 캘린더의 달마다 받은 것을 기억해 둔다. 저장해 둔 것을 바로 그리고, 오래됐을 때만 뒤에서 새로 받는다
import { useEffect, useState } from 'react';
import type { Festival } from '../../shared/festival';
import type { Listed } from '../../shared/summary';
import { getFestivals, getMonth } from './api';

interface Part<T> { at: number; items: T[] }
interface Kept { board?: Part<Listed>; kopis?: Part<Festival> }
const FRESH = { board: 5 * 60_000, kopis: 60 * 60_000 }, KEEP = 6, PREFIX = 'festi-month:';
const memory = new Map<string, Kept>();

function load(month: string): Kept {
  if (!memory.has(month)) {
    let kept: Kept = {};
    try { kept = JSON.parse(localStorage.getItem(PREFIX + month) ?? '{}') ?? {}; } catch { /* 없는 셈 친다 */ }
    memory.set(month, kept);
  }
  return memory.get(month)!;
}
const stored = () => { try { return Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).sort(); } catch { return []; } };
function keep(month: string, part: Kept) {
  const next = { ...load(month), ...part };
  memory.set(month, next);
  try {
    const others = stored().filter(k => k !== PREFIX + month);
    for (const k of others.slice(0, Math.max(0, others.length - KEEP + 1))) localStorage.removeItem(k);   // 옛 달부터 버린다
    localStorage.setItem(PREFIX + month, JSON.stringify(next));
  } catch { /* 저장 공간이 없으면 메모리에만 */ }
}
/** 메인의 둘러보기 첫 쪽. 공개 목록과 같은 시간 동안 다시 묻지 않는다 */
export interface Board { at: number; items: Listed[]; more: boolean }
export function loadBoard(sort: string): Board | null { try { const b = JSON.parse(localStorage.getItem('festi-board:' + sort) ?? 'null'); return Array.isArray(b?.items) ? b : null; } catch { return null; } }
export function keepBoard(sort: string, b: Board) { try { localStorage.setItem('festi-board:' + sort, JSON.stringify(b)); } catch { /* 다음에 새로 받는다 */ } }
export const isFresh = (b: Board | null) => { const ago = b ? Date.now() - b.at : -1; return ago >= 0 && ago < FRESH.board; };

/** 공개된 시간표를 바꾼 뒤에 부른다. 보여 줄 것은 남기고 다음에 열 때 새로 받는다 */
export function expireMonths() {
  for (const s of ['popular', 'recent'] as const) { const b = loadBoard(s); if (b) keepBoard(s, { ...b, at: 0 }); }
  for (const k of new Set([...memory.keys(), ...stored().map(k => k.slice(PREFIX.length))])) { const { board } = load(k); if (board) keep(k, { board: { ...board, at: 0 } }); }
}
/** 받아 둔 시간표에 나오는 공연 이름들 (가수를 고를 때 보여 준다) */
export const knownNames = () => stored().flatMap(k => load(k.slice(PREFIX.length)).board?.items.flatMap(x => x.names ?? []) ?? []);

export function useMonth(month: string) {
  const [state, setState] = useState({ month: '', waiting: true, boardFailed: false, kopisFailed: false });
  useEffect(() => {
    let live = true;
    const now = Date.now(), had = load(month), old = (p: Part<unknown> | undefined, ms: number) => !p || now - p.at > ms || p.at > now;
    const board = old(had.board, FRESH.board) ? getMonth(month).then(r => { keep(month, { board: { at: now, items: r.items } }); return false; }, () => true) : Promise.resolve(false);
    const kopis = old(had.kopis, FRESH.kopis) ? getFestivals(month).then(r => { if (r.ok || !had.kopis) keep(month, { kopis: { at: r.ok ? now : 0, items: r.items } }); return !r.ok; }, () => true) : Promise.resolve(false);
    setState({ month, waiting: true, boardFailed: false, kopisFailed: false });
    void board.then(boardFailed => { if (live) setState(s => ({ ...s, boardFailed })); });
    void kopis.then(kopisFailed => { if (live) setState(s => ({ ...s, kopisFailed })); });
    void Promise.all([board, kopis]).then(() => { if (live) setState(s => ({ ...s, waiting: false })); });
    return () => { live = false; };
  }, [month]);
  const kept = load(month), mine = state.month === month;
  return { board: kept.board?.items, kopis: kept.kopis?.items, waiting: !mine || state.waiting, boardFailed: mine && state.boardFailed && !kept.board, kopisFailed: mine && state.kopisFailed && !kept.kopis?.items.length };
}
