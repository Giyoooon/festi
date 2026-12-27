// 카카오 로그인과 마이 데이터
// - 본인 확인은 카카오가 한다. 여기서는 회원번호를 확인해 로그인 토큰을 주고, 그 토큰의 주인 데이터만 내준다
// - 화면이 보내는 사용자 번호는 어디에서도 받지 않는다. 누구인지는 항상 토큰으로만 찾는다
// - 토큰은 한 번만 알려 주고 DB 에는 해시만 둔다. 카카오 토큰은 회원번호를 읽고 버린다
import { parseMy, type MyData } from '../../shared/my';
import { hash, random } from './timetables';
import type { Env } from './types';

export class NeedLogin extends Error {}
export class LoginFailed extends Error {}
/** 다른 기기에서 먼저 저장함. 지금 저장된 것을 함께 돌려준다 */
export class Conflict extends Error { constructor(readonly current: My) { super('다른 기기에서 바뀌었습니다'); } }
export interface My { rev: number; data: MyData | null }

const DAY = 24 * 60 * 60 * 1000;
/** 90일 동안 한 번도 열지 않으면 다시 로그인. 열 때마다 늘어난다 */
export const SESSION_MS = 90 * DAY;

/** 카카오 로그인 화면 주소. 키가 없으면 null (화면은 로그인 단추를 숨긴다) */
export const loginUrl = (env: Env) => env.KAKAO_REST_KEY && env.KAKAO_CLIENT_SECRET
  ? `${env.KAKAO_BASE ?? 'https://kauth.kakao.com'}/oauth/authorize?${new URLSearchParams({ response_type: 'code', client_id: env.KAKAO_REST_KEY })}` : null;

async function kakaoId(env: Env, code: string, redirect: string): Promise<string> {
  try {
    const res = await fetch(`${env.KAKAO_BASE ?? 'https://kauth.kakao.com'}/oauth/token`, {
      method: 'POST', signal: AbortSignal.timeout(10_000), headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: new URLSearchParams({ grant_type: 'authorization_code', client_id: env.KAKAO_REST_KEY!, client_secret: env.KAKAO_CLIENT_SECRET!, redirect_uri: redirect, code }).toString(),
    });
    const token = await res.json() as { access_token?: string; error_code?: string };
    if (!token.access_token) throw new Error('token ' + res.status + ' ' + String(token.error_code).slice(0, 20));
    const info = await fetch(`${env.KAKAO_BASE ?? 'https://kapi.kakao.com'}/v1/user/access_token_info`, { signal: AbortSignal.timeout(10_000), headers: { Authorization: 'Bearer ' + token.access_token } });
    const user = await info.json() as { id?: number };
    if (!info.ok || !user.id) throw new Error('info ' + info.status);
    return String(user.id);
  } catch (e) {
    console.error('카카오 로그인 실패', e instanceof Error ? e.message : '');   // 코드와 키는 남기지 않는다
    throw new LoginFailed('카카오 로그인을 마치지 못했습니다. 다시 해 주세요');
  }
}

export async function login(env: Env, body: unknown, now = Date.now()): Promise<{ token: string; user: string }> {
  if (!loginUrl(env)) throw new LoginFailed('지금은 로그인할 수 없습니다');
  const { code, redirect } = (body ?? {}) as { code?: unknown; redirect?: unknown };
  const sites = (env.ALLOWED_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean);
  if (typeof code !== 'string' || !code || code.length > 1000 || typeof redirect !== 'string' || !sites.some(s => redirect.startsWith(s + '/'))) throw new LoginFailed('로그인 요청이 올바르지 않습니다');
  const kakao = await kakaoId(env, code, redirect), token = random(32);
  await env.DB.prepare('INSERT INTO users (id, kakao_id, created_at) VALUES (?, ?, ?) ON CONFLICT (kakao_id) DO NOTHING').bind(random(12), kakao, new Date(now).toISOString()).run();
  const user = (await env.DB.prepare('SELECT id FROM users WHERE kakao_id = ?').bind(kakao).first<{ id: string }>())!.id;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now),
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await hash(token), user, now + SESSION_MS),
  ]);
  return { token, user };
}

/** 토큰의 주인. 마이 데이터를 다루는 모든 요청이 여기를 먼저 지난다 */
export async function requireUser(env: Env, req: Request, now = Date.now()): Promise<string> {
  const token = req.headers.get('Authorization')?.match(/^Bearer ([\w-]{20,100})$/)?.[1], key = token && await hash(token);
  const row = key ? await env.DB.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ? AND expires_at > ?').bind(key, now).first<{ user_id: string; expires_at: number }>() : null;
  if (!row) throw new NeedLogin('로그인이 필요합니다');
  if (row.expires_at < now + SESSION_MS - DAY) await env.DB.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').bind(now + SESSION_MS, key).run();
  return row.user_id;
}

export async function getMy(env: Env, user: string): Promise<My> {
  const row = await env.DB.prepare('SELECT rev, my FROM users WHERE id = ?').bind(user).first<{ rev: number; my: string | null }>();
  if (!row) throw new NeedLogin('로그인이 필요합니다');
  return { rev: row.rev, data: row.my ? JSON.parse(row.my) : null };
}

/** 화면이 마지막으로 본 rev 와 같을 때만 저장한다 */
export async function putMy(env: Env, user: string, body: unknown): Promise<{ rev: number }> {
  const { rev, data } = (body ?? {}) as { rev?: unknown; data?: unknown }, my = parseMy(data), at = Number.isInteger(rev) ? rev as number : -1;
  const done = await env.DB.prepare('UPDATE users SET my = ?, rev = rev + 1 WHERE id = ? AND rev = ?').bind(JSON.stringify(my), user, at).run();
  if (!done.meta.changes) throw new Conflict(await getMy(env, user));
  return { rev: at + 1 };
}

export async function logout(env: Env, req: Request): Promise<void> {
  await requireUser(env, req);
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await hash(req.headers.get('Authorization')!.slice(7))).run();
}
/** 계정과 마이 데이터를 지운다. 모든 기기의 로그인도 함께 풀린다 */
export const removeUser = (env: Env, user: string) => env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user).run();
