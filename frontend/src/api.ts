// 서버(festi-api) 호출. 저장은 사람 확인(Turnstile) 통과증이 필요하다
import type { Festival } from '../../shared/festival';
import type { MyData } from '../../shared/my';
import type { ParsedPhoto } from '../../shared/parsed';
import type { Timetable } from '../../shared/timetable';
import type { Listed } from '../../shared/summary';
import { deviceId, loadPass, savePass } from './storage';

const API = (import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');
const SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '';

export class ApiError extends Error { constructor(message: string, readonly status: number, readonly data: unknown = null) { super(message); } }

async function request<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}, timeout = 10_000): Promise<T> {
  if (!API) throw new ApiError('저장 서버가 아직 연결되지 않았습니다', 0);
  let res: Response;
  try {
    res = await fetch(API + path, {
      method, signal: AbortSignal.timeout(timeout), body: body === undefined ? undefined : JSON.stringify(body),
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
    });
  } catch { throw new ApiError('서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 해 주세요', 0); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `서버 응답 ${res.status}`, res.status, data);
  return data as T;
}

export interface Saved { data: Timetable; listed: boolean; saves: number }
export const getTimetable = (id: string) => request<Saved>('GET', '/api/timetables/' + encodeURIComponent(id));
export const updateTimetable = (id: string, token: string, data: Timetable, listed: boolean) => request<Saved>('PUT', '/api/timetables/' + id, { ...data, listed }, { 'X-Edit-Token': token });
export const deleteTimetable = (id: string, token: string) => request('DELETE', '/api/timetables/' + id, undefined, { 'X-Edit-Token': token });

export const getBoard = (sort: 'popular' | 'recent', page: number) => request<{ items: Listed[]; more: boolean }>('GET', `/api/board?sort=${sort}&page=${page}`);
export const getMonth = (month: string) => request<{ items: Listed[] }>('GET', '/api/board?month=' + month);
/** 그 달의 대중음악 축제 (KOPIS). ok 가 false 면 지금 받지 못한 것 */
export const getFestivals = (month: string) => request<{ items: Festival[]; ok: boolean }>('GET', '/api/festivals?month=' + month, undefined, {}, 30_000);
/** 저장한 사람 수에 더하거나 뺀다. 세지 못해도 저장 자체는 되므로 실패를 삼킨다 */
export const countSave = (id: string, on: boolean) => { request(on ? 'POST' : 'DELETE', `/api/timetables/${id}/save`, { device: deviceId() }).catch(() => {}); };

export const createTimetable = (data: Timetable, listed: boolean) => asHuman<{ id: string; editToken: string }>('/api/timetables', { ...data, listed });
export const reportTimetable = (id: string) => asHuman(`/api/timetables/${id}/report`, { device: deviceId() });

export const canParse = () => request<{ ready: boolean }>('GET', '/api/parse').then(r => r.ready, () => false);
/** 사진(base64) → 초안. 두 번까지 읽을 수 있어서 오래 기다린다 */
export const parsePhotos = (images: string[]) => asHuman<ParsedPhoto>('/api/parse', { images }, 310_000);

const bearer = (token: string) => ({ Authorization: 'Bearer ' + token });
/** 카카오 로그인 화면 주소. 꺼져 있거나 연결이 안 되면 null */
export const loginUrl = () => request<{ url: string | null }>('GET', '/api/login').then(r => r.url, () => null);
export const loginWith = (code: string, redirect: string) => request<{ token: string; user: string }>('POST', '/api/login', { code, redirect }, {}, 25_000);
export const logoutFrom = (token: string) => request('POST', '/api/logout', undefined, bearer(token));
export const getMy = (token: string) => request<{ rev: number; data: MyData | null }>('GET', '/api/my', undefined, bearer(token));
export const putMy = (token: string, rev: number, data: MyData) => request<{ rev: number }>('PUT', '/api/my', { rev, data }, bearer(token));
export const removeMy = (token: string) => request('DELETE', '/api/my', undefined, bearer(token));

async function asHuman<T>(path: string, body: unknown, timeout?: number): Promise<T> {
  const send = async () => {
    const pass = await humanPass();
    return request<T>('POST', path, body, pass ? { 'X-Human-Pass': pass } : {}, timeout);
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
