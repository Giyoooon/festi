import { useSyncExternalStore } from 'react';

interface Toast { text: string; action?: { label: string; run: () => void } }
let now: Toast | null = null, timer: number | undefined;
const listeners = new Set<() => void>();
const set = (t: Toast | null) => { now = t; listeners.forEach(f => f()); };

/** 잠깐 알린다. action 이 있으면(되돌리기) 조금 더 오래 둔다 */
export function say(text: string, action?: Toast['action']) {
  clearTimeout(timer);
  set({ text, action });
  timer = window.setTimeout(() => set(null), action ? 5000 : 3000);
}
export const message = (e: unknown) => (e instanceof Error ? e.message : '문제가 생겼습니다. 다시 해 주세요');

export function Toaster() {
  const t = useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => now);
  return (
    <div className={'toast' + (t ? ' on' : '')} role="status">
      {t?.text}{t?.action && <button type="button" onClick={() => { t.action!.run(); clearTimeout(timer); set(null); }}>{t.action.label}</button>}
    </div>
  );
}
export async function copy(link: string, done: string) {
  try { await navigator.clipboard.writeText(link); say(done); } catch { window.prompt('아래 링크를 복사해 주세요', link); }
}
