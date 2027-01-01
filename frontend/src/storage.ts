// 이 브라우저에 저장하는 것. 로그인하면 마이 데이터(가수, 내 시간표, 고른 공연)는 account.ts 가 서버와 맞춘다. 저장이 막힌 브라우저에서도 앱을 닫을 때까지는 쓸 수 있게 메모리에도 둔다
import { useSyncExternalStore } from 'react';
import sampleJson from '../../shared/samples/countdown-2026.json';
import { sameName, type MyData } from '../../shared/my';
import { summarize, type Summary } from '../../shared/summary';
import { parseTimetable, type Timetable } from '../../shared/timetable';
import { SAMPLE_ID } from './links';

const memory = new Map<string, string | null>();
let version = 0;
const listeners = new Set<() => void>();
export { sameName };
/** 저장한 값과 상관없이 다시 그린다 */
export const refresh = () => changed();
const changed = () => { version++; listeners.forEach(f => f()); };
export const onStorage = (f: () => void) => { listeners.add(f); };
/** 저장한 값이 바뀌면 다시 그린다 */
export const useStorage = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f); }, () => version);
if (typeof addEventListener === 'function') addEventListener('storage', () => { memory.clear(); changed(); });   // 다른 탭에서 바꿈

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!;
  try { return localStorage.getItem(key); } catch { return null; }
}
const isMine = (key: string) => key === 'festi-artists' || key === 'festi-library' || key.startsWith('picks:');
let mineChanged: (() => void) | null = null, importing = false;
export const onMineChange = (f: () => void) => { mineChanged = f; };

function write(key: string, value: string | null): boolean {
  const mine = !importing && isMine(key) && read(key) !== value;
  memory.set(key, value);
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); return true; } catch { return false; } finally { if (mine) mineChanged?.(); changed(); }
}
function readJson<T>(key: string, ok: (v: unknown) => v is T, fallback: T): T {
  try { const v: unknown = JSON.parse(read(key) ?? 'null'); return ok(v) ? v : fallback; } catch { return fallback; }
}
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string');

// ───────────── 고른 공연, 수정 권한 ─────────────
export const loadPicks = (id: string) => readJson('picks:' + id, isStrings, []);
export const savePicks = (id: string, picks: Iterable<string> | null) => write('picks:' + id, picks && JSON.stringify([...picks]));
export const loadEditToken = (id: string) => read('edit:' + id);
/** 저장에 실패하면 false → 수정용 링크를 꼭 복사하라고 안내 */
export const saveEditToken = (id: string, token: string | null) => write('edit:' + id, token);

// GitHub Pages 는 marker 와 주소(origin)를 같이 써서 이름에 festi 를 붙임
export function loadPass(): string | null {
  try {
    const p = JSON.parse(read('festi-human-pass') ?? 'null');
    return p && p.exp - 5 * 60_000 > Date.now() ? p.pass : null;
  } catch { return null; }
}
export const savePass = (p: { pass: string; exp: number } | null) => write('festi-human-pass', p && JSON.stringify(p));

/** 저장 수를 기기마다 한 번만 세려고 만드는 무작위 번호 */
export function deviceId(): string {
  const saved = read('festi-device');
  if (saved) return saved;
  const made = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  write('festi-device', made);
  return made;
}

// ───────────── 내 시간표 ─────────────
export const SAMPLE: Timetable = parseTimetable(sampleJson);
export const SAMPLE_SUMMARY: Summary = summarize(SAMPLE_ID, SAMPLE);
const isLibrary = (v: unknown): v is Summary[] => Array.isArray(v) && v.every(x => x && typeof x.id === 'string' && typeof x.title === 'string' && Array.isArray(x.thumb));

/** 처음에는 카운트다운 판타지가 들어 있다. 빼면 다시 생기지 않는다 */
export const loadLibrary = () => readJson('festi-library', isLibrary, [SAMPLE_SUMMARY]);
export const inLibrary = (id: string) => loadLibrary().some(x => x.id === id);
/** 넣거나, 이미 있으면 내용을 새로 고친다. 공연장에서 인터넷이 끊겨도 열리게 시간표도 통째로 둔다 */
export function putLibrary(id: string, tt: Timetable) {
  const list = loadLibrary(), next = summarize(id, tt), at = list.findIndex(x => x.id === id);
  write('festi-library', JSON.stringify(at < 0 ? [...list, next] : list.map((x, i) => (i === at ? next : x))));
  if (id !== SAMPLE_ID) write('festi-doc:' + id, JSON.stringify(tt));
}
export function dropLibrary(id: string) {
  setChecked(id, 0);
  write('festi-library', JSON.stringify(loadLibrary().filter(x => x.id !== id)));
  write('festi-doc:' + id, null);
}
export function loadCached(id: string): Timetable | null {
  if (id === SAMPLE_ID) return SAMPLE;
  try { const s = read('festi-doc:' + id); return s ? parseTimetable(JSON.parse(s)) : null; } catch { return null; }
}

/** 서버에서 바뀐 내용을 마지막으로 확인한 때. 공연장에서 열 때마다 통신하지 않으려고 둔다 */
const isTimes = (v: unknown): v is Record<string, number> => !!v && typeof v === 'object' && !Array.isArray(v);
export const loadChecked = (id: string) => readJson('festi-checked', isTimes, {})[id] ?? 0;
export function setChecked(id: string, at: number) {
  const { [id]: _, ...rest } = readJson('festi-checked', isTimes, {});
  write('festi-checked', JSON.stringify(at ? { ...rest, [id]: at } : rest));
}
/** 이 브라우저에 남겨 둘 만한 것이 있는가 */
export const hasMine = () => read('festi-library') !== null || pickKeys().length > 0;

// ───────────── 좋아하는 가수, 보기 설정 ─────────────
export const loadArtists = () => readJson('festi-artists', isStrings, []);
export const saveArtists = (names: string[]) => write('festi-artists', JSON.stringify(names));
export const loadZoom = (): 'fit' | 'big' => (read('festi-zoom') === 'big' ? 'big' : 'fit');
export const saveZoom = (z: 'fit' | 'big') => write('festi-zoom', z);

export const loadPlace = () => { const p = read('festi-lock'); return p === 'up' || p === 'down' ? p : 'mid'; };
export const savePlace = (p: 'up' | 'mid' | 'down') => write('festi-lock', p);

// ───────────── 계정에 남기는 것 ─────────────
/** user: 이 브라우저의 마이 데이터가 누구 것인지. rev: 서버에서 마지막으로 본 번호. dirty: 아직 서버에 저장하지 못한 변경이 있음 */
export interface Sync { token: string | null; user: string | null; rev: number; dirty: boolean }
export const loadSync = () => readJson('festi-sync', (v): v is Sync => !!v && typeof v === 'object' && 'token' in v && 'rev' in v, { token: null, user: null, rev: 0, dirty: false });
export const saveSync = (s: Sync) => write('festi-sync', JSON.stringify(s));

function pickKeys(): string[] {
  const keys = new Set(memory.keys());
  try { for (let i = 0; i < localStorage.length; i++) keys.add(localStorage.key(i)!); } catch { /* 메모리에 있는 것만 */ }
  return [...keys].filter(k => k.startsWith('picks:') && read(k) !== null);
}
export function exportMine(): MyData {
  const picks = pickKeys().map(k => k.slice(6)).map(id => [id, loadPicks(id)] as const).filter(([, v]) => v.length);
  return { artists: loadArtists(), library: read('festi-library') === null ? null : loadLibrary(), picks: Object.fromEntries(picks) };
}
/** 서버에서 받은 것으로 바꾼다 */
export function importMine(d: MyData) {
  importing = true;
  try {
    const keep = new Set((d.library ?? [SAMPLE_SUMMARY]).map(x => x.id));
    for (const { id } of loadLibrary()) if (!keep.has(id)) write('festi-doc:' + id, null);
    for (const k of pickKeys()) if (!d.picks[k.slice(6)]) write(k, null);
    for (const [id, v] of Object.entries(d.picks)) savePicks(id, v);
    saveArtists(d.artists);
    write('festi-library', d.library && JSON.stringify(d.library));
  } finally { importing = false; }
}
/** 이 브라우저에서 마이 데이터를 지운다. 수정 권한은 서버에 없어서 남겨 둔다 */
export const clearMine = () => importMine({ artists: [], library: null, picks: {} });
export const cacheDoc = (id: string, tt: Timetable) => { if (id !== SAMPLE_ID && inLibrary(id)) write('festi-doc:' + id, JSON.stringify(tt)); };
