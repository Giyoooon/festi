// 서버(festi-api) 호출. 저장은 사람 확인(Turnstile) 통과증이 필요하다
import type { Timetable } from '../../shared/timetable';
import { loadPass, savePass } from './storage';

const API = (import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');
const SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '';

export class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }

async function request<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  if (!API) throw new ApiError('저장 서버가 아직 연결되지 않았습니다', 0);
  let res: Response;
  try {
    res = await fetch(API + path, {
      method, signal: AbortSignal.timeout(10_000), body: body === undefined ? undefined : JSON.stringify(body),
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
    });
  } catch { throw new ApiError('서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요', 0); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `서버 응답 ${res.status}`, res.status);
  return data as T;
}

export const getTimetable = (id: string) => request<{ data: Timetable }>('GET', '/api/timetables/' + encodeURIComponent(id));
export const updateTimetable = (id: string, token: string, data: Timetable) => request<{ data: Timetable }>('PUT', '/api/timetables/' + id, data, { 'X-Edit-Token': token });
export const deleteTimetable = (id: string, token: string) => request('DELETE', '/api/timetables/' + id, undefined, { 'X-Edit-Token': token });

export async function createTimetable(data: Timetable): Promise<{ id: string; editToken: string }> {
  const send = async () => {
    const pass = await humanPass();
    return request<{ id: string; editToken: string }>('POST', '/api/timetables', data, pass ? { 'X-Human-Pass': pass } : {});
  };
  try { return await send(); } catch (e) {
    // 통과증이 만료됐거나 무효면 새로 확인하고 한 번만 다시 보낸다
    if (!(e instanceof ApiError) || e.status !== 401 || !SITE_KEY) throw e;
    savePass(null);
    return send();
  }
}

// ───────────── 사람 확인 (Cloudflare Turnstile) ─────────────
interface Turnstile { render(el: HTMLElement, options: Record<string, unknown>): string; remove(id: string): void }
let script: Promise<Turnstile> | null = null;

function loadTurnstile(): Promise<Turnstile> {
  return script ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = () => resolve((window as unknown as { turnstile: Turnstile }).turnstile);
    s.onerror = () => { script = null; s.remove(); reject(new Error('사람 확인을 불러오지 못했습니다. 잠시 뒤 다시 해 주세요')); };
    document.head.append(s);
  });
}

/** 쓸 수 있는 통과증. 사이트 키가 없으면(로컬) null. 대부분 자동으로 통과하고, 의심스러울 때만 체크 상자가 보인다 */
async function humanPass(): Promise<string | null> {
  if (!SITE_KEY) return null;
  const saved = loadPass();
  if (saved) return saved;
  const ts = await loadTurnstile(), box = document.createElement('div');
  box.className = 'human-check';
  document.body.append(box);
  try {
    const token = await new Promise<string>((resolve, reject) => {
      ts.render(box, {
        sitekey: SITE_KEY, appearance: 'interaction-only', language: 'ko', theme: 'dark', action: 'festi', callback: resolve,
        'error-callback': () => reject(new Error('사람 확인에 실패했습니다. 새로고침한 뒤 다시 해 주세요')),
        'timeout-callback': () => reject(new Error('사람 확인 시간이 지났습니다. 다시 해 주세요')),
      });
    });
    const p = await request<{ pass: string | null; exp: number }>('POST', '/api/human', { token });
    if (p.pass) savePass({ pass: p.pass, exp: p.exp });
    return p.pass;
  } finally { box.remove(); }
}
