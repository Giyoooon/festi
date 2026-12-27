import { afterEach, describe, expect, it, vi } from 'vitest';
import { mergeMy, type MyData } from '../../shared/my';
import { login, requireUser, SESSION_MS } from '../src/account';
import worker from '../src/index';
import type { Env } from '../src/types';
import { fakeD1 } from './fake-d1';

const ORIGIN = 'https://giyoooon.github.io', redirect = ORIGIN + '/festi/';
const env = (): Env => ({ DB: fakeD1(), ALLOWED_ORIGINS: ORIGIN, KAKAO_REST_KEY: 'rest', KAKAO_CLIENT_SECRET: 'secret-value' });
const call = async (e: Env, method: string, path: string, token?: string | null, body?: unknown) => {
  const res = await worker.fetch(new Request('https://api.test' + path, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { Origin: ORIGIN, ...(token ? { Authorization: 'Bearer ' + token } : {}) } }), e);
  return { status: res.status, body: await res.json() as any };
};
/** 가짜 카카오. 코드 "u1" 이면 회원번호 1 */
const kakao = () => {
  const sent: string[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.endsWith('/oauth/token')) {
      sent.push(String(init.body));
      const n = new URLSearchParams(String(init.body)).get('code')!.match(/^u(\d+)$/)?.[1];
      return n ? Response.json({ access_token: 'kakao-token-' + n }) : Response.json({ error: 'invalid_grant', error_code: 'KOE320' }, { status: 400 });
    }
    return Response.json({ id: Number(new Headers(init.headers).get('Authorization')!.split('-').pop()) });
  });
  return sent;
};
const enter = async (e: Env, n: number) => (await call(e, 'POST', '/api/login', null, { code: 'u' + n, redirect })).body as { token: string; user: string };
const my = (...artists: string[]): MyData => ({ artists, library: null, picks: {} });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('로그인', () => {
  it('키가 둘 다 있어야 켜지고, 비밀키는 화면에 알려 주지 않는다', async () => {
    expect((await call({ ...env(), KAKAO_CLIENT_SECRET: undefined }, 'GET', '/api/login')).body.url).toBeNull();
    const { url } = (await call(env(), 'GET', '/api/login')).body;
    expect(url).toContain('https://kauth.kakao.com/oauth/authorize?');
    expect(url).not.toContain('secret-value');
  });
  it('같은 사람은 같은 계정이고, DB 에 로그인 토큰과 카카오 토큰 원문이 없다', async () => {
    const e = env(), sent = kakao(), a = await enter(e, 1), b = await enter(e, 1), c = await enter(e, 2);
    expect(a.user).toBe(b.user); expect(a.token).not.toBe(b.token); expect(c.user).not.toBe(a.user);
    expect(new URLSearchParams(sent[0]).get('client_secret')).toBe('secret-value');
    const all = JSON.stringify([(await e.DB.prepare('SELECT * FROM users').all()).results, (await e.DB.prepare('SELECT * FROM sessions').all()).results]);
    for (const t of [a.token, b.token, 'kakao-token']) expect(all).not.toContain(t);
  });
  it('잘못된 코드와 다른 사이트로 돌아가는 요청은 거절하고, 코드를 로그에 남기지 않는다', async () => {
    const e = env(), log = vi.spyOn(console, 'error').mockImplementation(() => {}); kakao();
    expect((await call(e, 'POST', '/api/login', null, { code: 'wrong-code', redirect })).status).toBe(400);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/wrong-code|secret-value/);
    for (const r of ['https://evil.test/', ORIGIN + '.evil.test/', undefined]) expect((await call(e, 'POST', '/api/login', null, { code: 'u1', redirect: r })).status).toBe(400);
    expect((await e.DB.prepare('SELECT * FROM users').all()).results).toHaveLength(0);
  });
});

describe('마이 인가', () => {
  it('로그인하지 않았거나 토큰이 틀리면 아무것도 할 수 없다', async () => {
    const e = env(); kakao(); await enter(e, 1);
    for (const t of [null, 'x'.repeat(43), 'kakao-token-1']) for (const m of ['GET', 'PUT', 'DELETE'])
      expect((await call(e, m, '/api/my', t, m === 'PUT' ? { rev: 0, data: my('A') } : undefined)).status).toBe(401);
  });
  it('자기 데이터만 보고 고치고 지운다. 다른 사람 번호를 끼워 보내도 소용없다', async () => {
    const e = env(); kakao(); const a = await enter(e, 1), b = await enter(e, 2);
    await call(e, 'PUT', '/api/my', a.token, { rev: 0, data: my('혁오') });
    expect((await call(e, 'GET', '/api/my?user=' + a.user, b.token)).body).toEqual({ rev: 0, data: null });
    await call(e, 'PUT', '/api/my?user=' + a.user, b.token, { rev: 0, user: a.user, id: a.user, data: my('B의 가수') });
    expect((await call(e, 'GET', '/api/my', a.token)).body).toEqual({ rev: 1, data: my('혁오') });
    await call(e, 'DELETE', '/api/my', b.token);
    expect((await call(e, 'GET', '/api/my', b.token)).status).toBe(401);
    expect((await call(e, 'GET', '/api/my', a.token)).body.data).toEqual(my('혁오'));
  });
  it('로그아웃한 토큰만 못 쓰게 되고, 삭제하면 모든 기기가 풀린다', async () => {
    const e = env(); kakao(); const p = await enter(e, 1), q = await enter(e, 1), r = await enter(e, 1);
    await call(e, 'POST', '/api/logout', p.token);
    expect((await call(e, 'GET', '/api/my', p.token)).status).toBe(401);
    expect((await call(e, 'GET', '/api/my', q.token)).status).toBe(200);
    await call(e, 'DELETE', '/api/my', q.token);
    expect((await call(e, 'GET', '/api/my', r.token)).status).toBe(401);
  });
  it('90일 동안 안 쓰면 풀리고, 쓰면 늘어난다', async () => {
    const e = env(); kakao();
    const t0 = 1_800_000_000_000, { token } = await login(e, { code: 'u1', redirect }, t0), req = new Request('https://api.test/', { headers: { Authorization: 'Bearer ' + token } });
    await requireUser(e, req, t0 + SESSION_MS - 1000);
    await requireUser(e, req, t0 + SESSION_MS + 1000);
    await expect(requireUser(e, req, t0 + 3 * SESSION_MS)).rejects.toThrow('로그인이 필요합니다');
  });
});

describe('마이 저장', () => {
  it('다른 기기가 먼저 저장했으면 덮어쓰지 않고 지금 것을 알려 준다', async () => {
    const e = env(); kakao(); const { token } = await enter(e, 1);
    expect((await call(e, 'PUT', '/api/my', token, { rev: 0, data: my('A') })).body).toEqual({ rev: 1 });
    const late = await call(e, 'PUT', '/api/my', token, { rev: 0, data: my('B') });
    expect(late.status).toBe(409);
    expect(late.body.current).toEqual({ rev: 1, data: my('A') });
  });
  it('이상한 내용은 받지 않고, 모르는 필드는 버린다', async () => {
    const e = env(); kakao(); const { token } = await enter(e, 1), put = (data: unknown) => call(e, 'PUT', '/api/my', token, { rev: 0, data });
    const row = { id: 'abc', title: 'T', date: null, venue: null, stages: 1, items: 1, thumb: [{ color: '#19d9f5', bars: [[0, 10]] }] };
    for (const d of [null, { artists: [1], library: null, picks: {} }, { ...my(), picks: { 'a/b': [] } }, { ...my(), library: [{ ...row, thumb: [{ color: 'url(x)', bars: [] }] }] }, my(...Array(501).fill('a'))]) expect((await put(d)).status).toBe(400);
    expect((await put({ ...my('A'), library: [{ ...row, x: 1 }], editToken: 'z' })).status).toBe(200);
    expect((await call(e, 'GET', '/api/my', token)).body.data).toEqual({ artists: ['A'], library: [row], picks: {} });
  });
  it('합칠 때 어느 쪽 것도 버리지 않는다', () => {
    const lib = (id: string) => ({ id, title: id, date: null, venue: null, stages: 1, items: 0, thumb: [] });
    expect(mergeMy({ artists: ['Dragon Pony'], library: [lib('a')], picks: { a: ['1'] } }, { artists: ['dragonpony', '혁오'], library: [lib('a'), lib('b')], picks: { a: ['1', '2'], b: ['3'] } }))
      .toEqual({ artists: ['Dragon Pony', '혁오'], library: [lib('a'), lib('b')], picks: { a: ['1', '2'], b: ['3'] } });
    expect(mergeMy({ ...my(), library: [] }, my()).library).toEqual([]);   // 카운트다운 판타지를 뺀 사람에게 다시 넣지 않는다
  });
});
