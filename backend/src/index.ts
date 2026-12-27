// festi-api — 페스티벌 타임테이블 API (Cloudflare Worker)
//   GET    /api/health
//   POST   /api/human             사람 확인(Turnstile) → 24시간 통과증 (src/human.ts)
//   POST   /api/timetables        저장 → { id, editToken }        X-Human-Pass
//   GET    /api/timetables/:id    조회 → { id, data, createdAt, updatedAt }
//   PUT    /api/timetables/:id    수정                            X-Edit-Token
//   DELETE /api/timetables/:id    삭제                            X-Edit-Token
//   POST·DELETE /api/timetables/:id/save    저장한 사람 수에 더하기·빼기 { device }
//   POST   /api/timetables/:id/report       신고 { device }        X-Human-Pass
//   GET    /api/board?sort=popular|recent&page=0   공개 목록
//   GET    /api/board?month=2026-12                그 달의 공개 목록 (캘린더)
//   GET    /api/festivals?month=2026-12            그 달의 대중음악 축제 (KOPIS)
//   GET    /api/parse            사진 인식을 쓸 수 있는지 { ready }
//   POST   /api/parse            시간표 사진 → 초안 { images: [base64] }   X-Human-Pass
//   GET    /api/login            카카오 로그인 주소 { url }. 꺼져 있으면 null
//   POST   /api/login            { code, redirect } → { token, user } (src/account.ts)
//   POST   /api/logout                                             Authorization: Bearer <token>
//   GET·PUT·DELETE /api/my       토큰 주인의 마이 데이터               Authorization: Bearer <token>
// 저장·수정 본문에 listed: true 를 넣으면 공개 목록에 나온다
import { InvalidMy } from '../../shared/my';
import { InvalidTimetable } from '../../shared/timetable';
import * as account from './account';
import * as board from './board';
import { BudgetSpent } from './budget';
import { festivals } from './festivals';
import { NeedHuman, requireHuman, verifyHuman } from './human';
import { BadPhoto, MAX_PHOTO_CHARS, MAX_PHOTOS, ParseFailed, parsePhotos, parseReady } from './parse';
import { clientIp, limit, NO_INDEX, ROBOTS_TXT, TooMany } from './security';
import * as timetables from './timetables';
import type { Env } from './types';
export { Guard } from './guard';

class BadRequest extends Error {}
class TooLarge extends Error {}
const MAX_BODY = 200_000;   // 공연 500개도 넉넉히 들어가는 크기
const MAX_MY = 1_000_000;

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });

function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('Origin');
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Human-Pass, X-Edit-Token, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

async function readJson(req: Request, max = MAX_BODY): Promise<unknown> {
  if (Number(req.headers.get('Content-Length')) > max) throw new TooLarge('내용이 너무 큽니다');
  const text = await req.text();
  if (text.length > max) throw new TooLarge('내용이 너무 큽니다');
  try { return JSON.parse(text); } catch { throw new BadRequest('JSON 본문이 필요합니다'); }
}

async function handle(req: Request, env: Env): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, ''), m = req.method, ip = clientIp(req);
  if (path === '/robots.txt') return new Response(ROBOTS_TXT, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (path === '/api/health') return json({ ok: true });

  if (path === '/api/human' && m === 'POST') {
    await limit(env, 'human', ip);
    return json(await verifyHuman(env, await readJson(req), ip));
  }
  if (path === '/api/timetables' && m === 'POST') {
    await requireHuman(env, req.headers.get('X-Human-Pass'));
    await limit(env, 'create', ip);
    const made = await timetables.create(env.DB, await readJson(req));
    board.forgetMonths(env.DB);
    return json(made, 201);
  }
  if (path === '/api/board' && m === 'GET') {
    await limit(env, 'board', ip);
    return json(await board.list(env.DB, new URL(req.url).searchParams));
  }
  if (path === '/api/festivals' && m === 'GET') {
    await limit(env, 'board', ip);
    return json(await festivals(env, new URL(req.url).searchParams.get('month')));
  }
  if (path === '/api/parse' && m === 'GET') return json({ ready: await parseReady(env) });
  if (path === '/api/parse' && m === 'POST') {
    if (!await parseReady(env)) return json({ error: '지금은 사진 인식을 쓸 수 없습니다. 공연을 직접 입력해 주세요' }, 503);
    await requireHuman(env, req.headers.get('X-Human-Pass'));
    await limit(env, 'parse', ip);
    return json(await parsePhotos(env, await readJson(req, MAX_PHOTOS * MAX_PHOTO_CHARS + 1000), ip));
  }
  if (path === '/api/login' && m === 'GET') return json({ url: account.loginUrl(env) });
  if (path === '/api/login' && m === 'POST') {
    await limit(env, 'login', ip);
    return json(await account.login(env, await readJson(req)));
  }
  if (path === '/api/logout' && m === 'POST') {
    await limit(env, 'login', ip);
    await account.logout(env, req);
    return json({ ok: true });
  }
  if (path === '/api/my' && ['GET', 'PUT', 'DELETE'].includes(m)) {
    await limit(env, 'my', ip);
    const user = await account.requireUser(env, req);
    if (m === 'GET') return json(await account.getMy(env, user));
    if (m === 'PUT') return json(await account.putMy(env, user, await readJson(req, MAX_MY)));
    await account.removeUser(env, user);
    return json({ ok: true });
  }
  const r = path.match(/^\/api\/timetables\/([A-Za-z0-9_-]{1,64})\/(save|report)$/);
  if (r && (m === 'POST' || (m === 'DELETE' && r[2] === 'save'))) {
    const kind = r[2] as 'save' | 'report';
    if (kind === 'report') await requireHuman(env, req.headers.get('X-Human-Pass'));   // 목록에서 내리는 기능이라 자동화를 막는다
    await limit(env, 'react', ip);
    await board.react(env.DB, r[1], kind, m === 'POST', await readJson(req));
    return json({ ok: true });
  }
  const id = path.match(/^\/api\/timetables\/([A-Za-z0-9_-]{1,64})$/)?.[1];
  if (id) {
    const token = req.headers.get('X-Edit-Token');
    if (m === 'GET') return json(await timetables.get(env.DB, id));
    if (m === 'PUT' || m === 'DELETE') await limit(env, 'write', ip);
    if (m === 'PUT') { const saved = await timetables.update(env.DB, id, token, await readJson(req)); board.forgetMonths(env.DB); return json(saved); }
    if (m === 'DELETE') { await timetables.remove(env.DB, id, token); board.forgetMonths(env.DB); return json({ ok: true }); }
  }
  return json({ error: 'not found' }, 404);
}

function errorResponse(e: unknown): Response {
  if (e instanceof NeedHuman) return json({ error: e.message, needHuman: true }, 401);
  if (e instanceof account.NeedLogin) return json({ error: e.message, needLogin: true }, 401);
  if (e instanceof account.LoginFailed) return json({ error: e.message }, 400);
  if (e instanceof account.Conflict) return json({ error: e.message, current: e.current }, 409);
  if (e instanceof TooMany) return json({ error: e.message }, 429, { 'Retry-After': '60' });
  if (e instanceof TooLarge) return json({ error: e.message }, 413);
  if (e instanceof BadRequest || e instanceof BadPhoto || e instanceof board.BadQuery || e instanceof InvalidTimetable || e instanceof InvalidMy) return json({ error: e.message }, 400);
  if (e instanceof BudgetSpent) return json({ error: e.message }, 503);
  if (e instanceof ParseFailed) return json({ error: e.message }, 502);
  if (e instanceof timetables.NotFound) return json({ error: e.message }, 404);
  if (e instanceof timetables.Forbidden) return json({ error: e.message }, 403);
  console.error(e);
  return json({ error: '서버 오류가 났습니다. 잠시 뒤 다시 해 주세요' }, 500);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const res = await handle(req, env).catch(errorResponse);
    for (const [k, v] of Object.entries({ ...cors, ...NO_INDEX })) res.headers.set(k, v);
    return res;
  },
} satisfies ExportedHandler<Env>;
