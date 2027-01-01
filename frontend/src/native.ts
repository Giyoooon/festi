// 아이폰 앱(ios/) 안에서 열렸을 때, 시간표와 고른 공연을 위젯에 넘긴다. 통신은 하지 않는다
import { stageColor } from '../../shared/summary';
import type { Timetable } from '../../shared/timetable';
import { loadCached, loadLibrary, loadPicks, onStorage } from './storage';

interface Bridge { postMessage(s: string): void }
const bridge = () => (globalThis as { webkit?: { messageHandlers?: { festi?: Bridge } } }).webkit?.messageHandlers?.festi;
export const isNative = () => !!bridge();

/** ios/Shared/Model.swift 의 Payload 와 같은 모양 */
export function widgetData(list: { id: string; tt: Timetable | null; picks: string[] }[]) {
  return { events: list.flatMap(({ id, tt, picks }) => (tt?.date ? [{ id, picks, colors: Object.fromEntries(tt.stages.map((s, i) => [s.id, stageColor(tt, i)])), tt }] : [])) };
}

export function startNative() {
  const to = bridge();
  if (!to) return;
  let last = '', timer = 0;
  const send = () => {
    const s = JSON.stringify(widgetData(loadLibrary().map(x => ({ id: x.id, tt: loadCached(x.id), picks: loadPicks(x.id) }))));
    if (s !== last) { last = s; to.postMessage(s); }
  };
  onStorage(() => { clearTimeout(timer); timer = window.setTimeout(send, 300); });
  // 고르자마자 휴대폰을 잠가도 위젯에 들어가게
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); send(); } });
  send();
}
