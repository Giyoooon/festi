// 인터넷 없이 열리는 준비 (sw.js 등록), 홈 화면에 추가
import { useSyncExternalStore } from 'react';
import { isNative } from './native';
import { hasMine } from './storage';
import { say } from './toast';

interface InstallPrompt extends Event { prompt(): Promise<void> }
let ready = false, prompt: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach(f => f());

/** ready: 앱 화면이 이 기기에 있어서 인터넷 없이 열린다. canInstall: 단추로 홈 화면에 넣을 수 있다 (안드로이드) */

let current = { ready: false, canInstall: false };
export const useOffline = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => {
  if (current.ready !== ready || current.canInstall !== !!prompt) current = { ready, canInstall: !!prompt };
  return current;
});
export const installed = () => isNative() || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac OS') && navigator.maxTouchPoints > 1);
export const isAndroid = () => /Android/.test(navigator.userAgent);
export async function install() { const p = prompt; prompt = null; changed(); await p?.prompt(); }

export function startOffline() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e as InstallPrompt; changed(); });
  addEventListener('appinstalled', () => { prompt = null; changed(); });
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker, before = sw.controller;
  // 새 버전은 뒤에서 받아 두고, 작성 중일 수 있으니 바꿀지는 사람이 정한다. 누르지 않아도 다음에 열 때 바뀐다
  let told = false;
  sw.addEventListener('controllerchange', () => { if (before && !told) { told = true; say('새 버전을 받았습니다', { label: '새로고침', run: () => location.reload() }); } });
  const start = () => sw.register('./sw.js').then(() => sw.ready).then(async reg => {
    ready = true; changed();
    if (hasMine()) void navigator.storage?.persist?.().catch(() => {});   // 저장 공간이 모자랄 때 지우지 말아 달라고 부탁한다
    await document.fonts.ready;
    const fonts = performance.getEntriesByType('resource').map(r => r.name).filter(u => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u));
    reg.active?.postMessage({ fonts });
  }).catch(() => { /* 막힌 브라우저에서는 지금까지처럼 인터넷으로 연다 */ });
  if (document.readyState === 'complete') void start(); else addEventListener('load', () => { void start(); });
}
