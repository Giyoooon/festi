import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { InvalidTimetable, parseTimetable } from '../../shared/timetable';
import { slidingHit } from '../src/guard';
import { issuePass } from '../src/human';
import worker from '../src/index';
import type { Env } from '../src/types';
import { fakeD1 } from './fake-d1';

const ORIGIN = 'https://giyoooon.github.io';
const sample = () => JSON.parse(readFileSync(fileURLToPath(new URL('../../frontend/public/data/countdown-2026.json', import.meta.url).href), 'utf8'));
const env = (extra: Partial<Env> = {}): Env => ({ DB: fakeD1(), ALLOWED_ORIGINS: ORIGIN, ...extra });
const call = async (e: Env, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
  const res = await worker.fetch(new Request('https://api.test' + path, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { Origin: ORIGIN, ...headers } }), e);
  return { status: res.status, headers: res.headers, body: await res.json() as any };
};
const save = async (e: Env) => (await call(e, 'POST', '/api/timetables', sample())).body as { id: string; editToken: string };

describe('저장·조회·수정·삭제', () => {
  it('저장하면 추측할 수 없는 id 와 토큰을 주고, 그대로 조회된다', async () => {
    const e = env(), { id, editToken } = await save(e);
    expect(id).toMatch(/^[\w-]{16}$/);
    const got = await call(e, 'GET', '/api/timetables/' + id);
    expect(got.status).toBe(200);
    expect(got.body.data).toEqual(sample());
    expect(JSON.stringify(got.body)).not.toContain(editToken);
  });
  it('DB 에는 토큰 원문이 없다', async () => {
    const e = env(), { editToken } = await save(e);
    const { results } = await e.DB.prepare('SELECT * FROM timetables').all();
    expect(JSON.stringify(results)).not.toContain(editToken);
  });
  it('토큰이 맞아야 고치고 지울 수 있다', async () => {
    const e = env(), { id, editToken } = await save(e), path = '/api/timetables/' + id, next = { ...sample(), title: '새 제목' };
    expect((await call(e, 'PUT', path, next)).status).toBe(403);
    expect((await call(e, 'PUT', path, next, { 'X-Edit-Token': 'wrong' })).status).toBe(403);
    expect((await call(e, 'DELETE', path)).status).toBe(403);
    expect((await call(e, 'PUT', path, next, { 'X-Edit-Token': editToken })).body.data.title).toBe('새 제목');
    expect((await call(e, 'DELETE', path, undefined, { 'X-Edit-Token': editToken })).status).toBe(200);
    expect((await call(e, 'GET', path)).status).toBe(404);
  });
});

describe('보호', () => {
  it('사람 확인을 켜면 통과증 없이는 저장할 수 없다', async () => {
    const e = env({ TURNSTILE_SECRET: 's' });
    expect((await call(e, 'POST', '/api/timetables', sample())).body.needHuman).toBe(true);
    const { pass } = await issuePass(e);
    expect((await call(e, 'POST', '/api/timetables', sample(), { 'X-Human-Pass': pass })).status).toBe(201);
    expect((await call(e, 'POST', '/api/timetables', sample(), { 'X-Human-Pass': pass + 'x' })).status).toBe(401);
  });
  it('한도를 넘으면 429', async () => {
    const GUARD = { idFromName: (n: string) => n, get: () => ({ fetch: async () => new Response(null, { status: 429 }) }) } as never;
    const res = await call(env({ GUARD }), 'POST', '/api/timetables', sample());
    expect([res.status, res.headers.get('Retry-After')]).toEqual([429, '60']);
    expect(slidingHit([1, 2, 3], 10, 3, 60).ok).toBe(false);
    expect(slidingHit([1, 2, 3], 100, 3, 60).ok).toBe(true);
  });
  it('허용한 사이트에만 CORS 를 열고, 너무 큰 본문은 거절한다', async () => {
    expect((await call(env(), 'GET', '/api/health')).headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
    expect((await call(env(), 'GET', '/api/health', undefined, { Origin: 'https://evil.example' })).headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect((await call(env(), 'POST', '/api/timetables', { x: 'a'.repeat(200_001) })).status).toBe(413);
  });
});

describe('parseTimetable', () => {
  const bad: [string, (t: any) => void][] = [
    ['빈 제목', t => { t.title = ' '; }], ['없는 날짜', t => { t.date = '2026-02-30'; }], ['스테이지 없음', t => { t.stages = []; t.items = []; t.marks = []; }],
    ['없는 스테이지를 가리키는 공연', t => { t.items[0].stageId = 'zz'; }], ['겹치는 공연 id', t => { t.items[1].id = t.items[0].id; }],
    ['잘못된 시간', t => { t.items[0].start = '25:00'; }], ['종료가 시작보다 이름', t => { t.items[0].end = '15:00'; }],
    ['색에 다른 값', t => { t.stages[0].color = 'url(https://x)'; }], ['바깥 주소의 약도', t => { t.mapUrl = 'https://evil.example/a.svg'; }],
  ];
  it.each(bad)('%s → 거절', (_, change) => {
    const t = sample(); change(t);
    expect(() => parseTimetable(t)).toThrow(InvalidTimetable);
  });
  it('자정을 넘는 공연과 종료 없는 공연을 받고, 모르는 필드와 mapImageKey 는 버린다', () => {
    const t = parseTimetable({ ...sample(), extra: 1, mapImageKey: 'someone-else.png' });
    expect(t).toEqual(sample());
  });
});
