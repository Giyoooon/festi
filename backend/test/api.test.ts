import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { InvalidTimetable, parseTimetable } from '../../shared/timetable';
import { slidingHit } from '../src/guard';
import { issuePass } from '../src/human';
import worker from '../src/index';
import type { Env } from '../src/types';
import { fakeD1 } from './fake-d1';

const ORIGIN = 'https://giyoooon.github.io';
const sample = () => JSON.parse(readFileSync(fileURLToPath(new URL('../../shared/samples/countdown-2026.json', import.meta.url).href), 'utf8'));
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

describe('공개 목록', () => {
  const DEV = (n: number) => ({ device: 'device-number-' + String(n).padStart(4, '0') });
  const add = async (e: Env, over: object) => (await call(e, 'POST', '/api/timetables', { ...sample(), date: '2099-05-15', listed: true, ...over })).body as { id: string; editToken: string };
  const titles = async (e: Env, q: string) => (await call(e, 'GET', '/api/board?' + q)).body.items.map((x: any) => x.title);

  it('공개한 것만 나오고, 저장한 사람 수·최근 순으로 정렬하고, 지난 행사는 뒤로 간다', async () => {
    const e = env();
    const a = await add(e, { title: 'A' }); await add(e, { title: 'B' }); await add(e, { title: '비공개', listed: false }); const old = await add(e, { title: '지난 것', date: '2020-01-01' });
    await call(e, 'POST', `/api/timetables/${a.id}/save`, DEV(1));
    for (const n of [1, 2]) await call(e, 'POST', `/api/timetables/${old.id}/save`, DEV(n));
    expect(await titles(e, 'sort=popular')).toEqual(['A', 'B', '지난 것']);
    expect(await titles(e, 'month=2099-05')).toEqual(['A', 'B']);
    expect((await call(e, 'GET', '/api/board?month=2099-13')).status).toBe(400);
    const row = (await call(e, 'GET', '/api/board')).body.items[0];
    expect(row).toMatchObject({ saves: 1, stages: 4, items: 39 });
    expect(row.thumb).toHaveLength(4);
  });
  it('달력용 목록에는 공연 이름이 있고, 1분 동안 DB 를 다시 읽지 않지만 바뀌면 바로 보인다', async () => {
    const e = env(), a = await add(e, { title: 'A' }), month = async () => (await call(e, 'GET', '/api/board?month=2099-05')).body.items;
    expect((await month())[0].names).toContain('혁오');
    expect((await call(e, 'GET', '/api/board')).body.items[0].names).toBeUndefined();
    const spy = vi.spyOn(e.DB, 'prepare'); await month(); expect(spy).not.toHaveBeenCalled(); spy.mockRestore();
    await add(e, { title: 'B' }); expect(await month()).toHaveLength(2);
    await call(e, 'POST', `/api/timetables/${a.id}/save`, DEV(1)); expect((await month())[0].saves).toBe(1);
    await call(e, 'DELETE', '/api/timetables/' + a.id, undefined, { 'X-Edit-Token': a.editToken }); expect(await month()).toHaveLength(1);
  });
  it('같은 기기는 한 번만 세고, 빼면 줄어든다', async () => {
    const e = env(), { id } = await add(e, {}), path = `/api/timetables/${id}/save`, saves = async () => (await call(e, 'GET', '/api/timetables/' + id)).body.saves;
    await call(e, 'POST', path, DEV(1)); await call(e, 'POST', path, DEV(1)); await call(e, 'POST', path, DEV(2));
    expect(await saves()).toBe(2);
    await call(e, 'DELETE', path, DEV(1));
    expect(await saves()).toBe(1);
    expect((await call(e, 'POST', path, {})).status).toBe(400);
    expect((await call(e, 'POST', '/api/timetables/none/save', DEV(1))).status).toBe(404);
    const { results } = await e.DB.prepare('SELECT who FROM reactions').all();
    expect(JSON.stringify(results)).not.toContain('device-number');
  });
  it('신고가 쌓이면 목록에서 내려가고, 작성자가 다시 공개할 수 없다', async () => {
    const e = env(), { id, editToken } = await add(e, { title: 'X' });
    for (let n = 1; n <= 4; n++) await call(e, 'POST', `/api/timetables/${id}/report`, DEV(n));
    expect(await titles(e, '')).toEqual(['X']);
    await call(e, 'POST', `/api/timetables/${id}/report`, DEV(5));
    expect(await titles(e, '')).toEqual([]);
    await call(e, 'PUT', '/api/timetables/' + id, { ...sample(), listed: true }, { 'X-Edit-Token': editToken });
    expect(await titles(e, '')).toEqual([]);
    expect((await call(e, 'GET', '/api/timetables/' + id)).status).toBe(200);
  });
  it('listed 를 안 보내면 공개 여부가 그대로고, 신고는 사람 확인이 필요하다', async () => {
    const e = env(), { id, editToken } = await add(e, { title: 'Y' });
    await call(e, 'PUT', '/api/timetables/' + id, { ...sample(), title: 'Y2' }, { 'X-Edit-Token': editToken });
    expect(await titles(e, '')).toEqual(['Y2']);
    expect((await call({ ...e, TURNSTILE_SECRET: 's' }, 'POST', `/api/timetables/${id}/report`, DEV(1))).status).toBe(401);
    expect((await call(e, 'DELETE', '/api/timetables/' + id, undefined, { 'X-Edit-Token': editToken })).status).toBe(200);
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
