// 화면 이동. 아래에서 올라오는 창(sheet)도 방문 기록에 넣어서 휴대폰의 뒤로가기로 닫힌다
import { useSyncExternalStore } from 'react';
import { makeLink, readRoute, type Route } from './links';

/** depth: 앱 안에서 몇 번째 화면인지 (0 이면 뒤로 갈 앱 화면이 없음). data: 창이나 화면에 넘기는 값 */
interface State { depth: number; sheet?: string; data?: unknown }
export interface Location extends Route { sheet: string | null; data: unknown; depth: number }

const stateNow = (): State => ({ depth: 0, ...(history.state as State | null) });
const read = (): Location => { const s = stateNow(); return { ...readRoute(location.href), sheet: s.sheet ?? null, data: s.data ?? null, depth: s.depth }; };

// 새로고침하면 창은 닫힌 채로 시작한다 (창 안에서 쓰던 값이 사라졌으므로)
history.replaceState({ depth: stateNow().depth, data: stateNow().sheet ? undefined : stateNow().data }, '');
let current = read(), href = location.href, state = stateNow();
const listeners = new Set<() => void>();
let guard: (() => void) | null = null, afterPop: (() => void) | null = null;

function sync() { current = read(); href = location.href; state = stateNow(); listeners.forEach(f => f()); }

addEventListener('popstate', () => {
  // 작성 중에 화면을 벗어나려 하면 제자리로 돌리고 물어본다
  if (guard && new URL(href).search !== location.search) { afterPop = null; history.pushState(state, '', href); guard(); return; }
  sync();
  const next = afterPop; afterPop = null; next?.();
});

export const useLocation = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => current);
/** 화면을 벗어나기 전에 부를 함수. null 이면 그냥 나간다 */
export const setGuard = (f: (() => void) | null) => { guard = f; };

export const linkTo = (to: Partial<Route>) => makeLink(location.href, to);

export function go(to: Partial<Route>, { replace = false, data }: { replace?: boolean; data?: unknown } = {}) {
  const depth = stateNow().depth + (replace ? 0 : 1);
  history[replace ? 'replaceState' : 'pushState']({ depth, data }, '', linkTo(to));
  sync();
  if (!replace || !to.id) scrollTo(0, 0);
}
/** 뒤로. 링크로 바로 들어와서 앱 안에 앞 화면이 없으면 메인으로 간다 */
export function back() {
  if (stateNow().depth > 0) history.back(); else if (guard) guard(); else go({ page: 'home' }, { replace: true });
}
export function openSheet(sheet: string, data?: unknown, replace = false) {
  const depth = stateNow().depth + (replace ? 0 : 1);
  history[replace ? 'replaceState' : 'pushState']({ depth, sheet, data }, '');
  sync();
}
/** 창을 닫고, 닫힌 뒤에 할 일이 있으면 이어서 한다 */
export function closeSheet(then?: () => void) { afterPop = then ?? null; history.back(); }
