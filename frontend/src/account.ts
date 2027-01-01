// 로그인과 마이 데이터 맞추기. 이 브라우저의 값이 먼저 바뀌고 서버에는 뒤따라 저장한다 (인터넷이 끊겨도 쓸 수 있게)
import { mergeMy, type MyData } from '../../shared/my';
import { ApiError, getMy, getTimetable, loginWith, logoutFrom, putMy, removeMy } from './api';
import { LOGIN_STATE, returned } from './login-return';
import { cacheDoc, clearMine, exportMine, importMine, loadCached, loadLibrary, loadSync, onMineChange, refresh, saveSync } from './storage';
import { message, say } from './toast';

export type LoginState = 'out' | 'busy' | 'in';
let busy = false;
export const loginState = (): LoginState => (busy ? 'busy' : loadSync().token ? 'in' : 'out');
export const unsaved = () => { const s = loadSync(); return !!s.token && s.dirty; };

/** 카카오 로그인 화면으로 간다. 돌아올 주소는 카카오에 등록한 것과 글자까지 같아야 한다 */
export function startLogin(url: string) {
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem(LOGIN_STATE, state); } catch { say('이 브라우저는 저장이 막혀 있어 로그인할 수 없습니다'); return; }
  location.assign(`${url}&${new URLSearchParams({ redirect_uri: redirectUri(), state })}`);
}
const redirectUri = () => new URL('./', location.origin + location.pathname).href;

async function finishLogin() {
  if (!returned) return;
  if (!returned.code) { say('로그인을 취소했습니다'); return; }
  if (!returned.ok) { say('로그인을 확인하지 못했습니다. 다시 해 주세요'); return; }
  busy = true; refresh();
  try {
    const { token, user } = await loginWith(returned.code, redirectUri()), before = loadSync().user;
    // 전에 다른 사람이 쓰던 데이터면 섞지 않는다. 처음이거나 같은 사람이면 이 브라우저의 것을 계정에 합친다
    const other = !!before && before !== user;
    if (other) clearMine();
    saveSync({ token, user, rev: 0, dirty: !other });
    say('로그인했습니다. 이제 계속 남습니다');
  } catch (e) { say(message(e)); } finally { busy = false; refresh(); }
}

const expired = () => { saveSync({ ...loadSync(), token: null }); say('로그인이 풀렸습니다. 다시 로그인해 주세요'); };

async function exchange() {
  for (let i = 0; i < 5; i++) {
    const s = loadSync();
    if (!s.token) return;
    if (!s.dirty) {
      const got = await getMy(s.token), now = loadSync();
      if (now.token !== s.token) return;
      if (now.dirty) continue;   // 받는 사이에 바꿨으면 저장부터
      if (!got.data) { saveSync({ ...now, rev: got.rev, dirty: true }); continue; }
      if (got.rev !== s.rev) importMine(got.data);
      saveSync({ ...now, rev: got.rev });
      return;
    }
    const sent = exportMine();
    try {
      const { rev } = await putMy(s.token, s.rev, sent), now = loadSync();
      if (now.token !== s.token) return;
      const dirty = JSON.stringify(exportMine()) !== JSON.stringify(sent);   // 보내는 사이에 또 바꿨으면 한 번 더
      saveSync({ ...now, rev, dirty });
      if (!dirty) return;
    } catch (e) {
      if (loadSync().token !== s.token) return;
      const current = e instanceof ApiError && e.status === 409 ? (e.data as { current?: { rev: number; data: MyData | null } }).current : null;
      if (!current) throw e;
      if (current.data) importMine(mergeMy(current.data, exportMine()));   // 다른 기기에서 먼저 바꿈
      saveSync({ ...loadSync(), rev: current.rev, dirty: true });
    }
  }
}
/** 다른 기기에서 저장한 시간표의 내용도 받아 둔다. 공연장에서 인터넷이 끊겨도 열리게 */
async function fetchDocs() {
  for (const { id } of loadLibrary()) if (!loadCached(id)) await getTimetable(id).then(r => cacheDoc(id, r.data), () => {});
}

const CHECK = 10 * 60_000;   // 휴대폰을 켤 때마다 통신하지 않게, 보낼 것이 없으면 이만큼 지나야 다시 묻는다
let synced = 0;
const glance = () => { const ago = Date.now() - synced; if (loadSync().dirty || ago < 0 || ago > CHECK) void sync(); };

let running: Promise<boolean> | null = null, timer = 0;
/** 서버와 맞춘다. 됐으면 true */
export function sync(): Promise<boolean> {
  clearTimeout(timer);
  return running ??= exchange().then(() => { synced = Date.now(); void fetchDocs(); return !loadSync().dirty; }, e => { if (e instanceof ApiError && e.status === 401) expired(); return false; }).finally(() => { running = null; });
}

export async function logout() {
  await sync();
  const s = loadSync();
  if (!s.token) return;
  if (!await sync() || unsaved()) { say('아직 저장하지 못한 것이 있습니다. 인터넷 연결을 확인하고 다시 해 주세요'); return; }
  await logoutFrom(s.token).catch(() => {});
  saveSync({ token: null, user: null, rev: 0, dirty: false });
  clearMine();
  say('로그아웃했습니다');
}
export async function removeAccount() {
  const s = loadSync();
  if (!s.token) return;
  try { await removeMy(s.token); } catch (e) { say(message(e)); return; }
  saveSync({ token: null, user: null, rev: 0, dirty: false });
  say('계정에 저장한 것을 모두 지웠습니다');
}

export function startAccount() {
  onMineChange(() => {
    const s = loadSync();
    if (!s.token) return;
    if (!s.dirty) saveSync({ ...s, dirty: true });
    clearTimeout(timer); timer = window.setTimeout(sync, 1000);
  });
  document.addEventListener('visibilitychange', glance);   // 닫기 전에 저장하고, 다시 열면 받아 온다
  addEventListener('online', glance);
  finishLogin().then(sync);
}
