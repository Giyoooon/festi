import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFestivals } from '../src/festivals';
import { issuePass } from '../src/human';
import worker from '../src/index';
import { hhmm, toDraft } from '../src/parse';
import type { Env } from '../src/types';
import { fakeD1 } from './fake-d1';

afterEach(() => vi.unstubAllGlobals());
const JPEG = btoa('\xff\xd8\xff\xe0' + 'x'.repeat(20));
const env = (over: Partial<Env> = {}): Env => ({ DB: fakeD1(), TURNSTILE_SECRET: 't', ANTHROPIC_API_KEY: 'sk-test', LLM_MODEL: 'm', LLM_PRICE: '4,20', LLM_MONTHLY_USD: '100', ...over });
const item = (name: string | null, start: string | null, end: string | null = null, uncertain = false) => ({ name, start, end, uncertain });
const read = (over: object = {}) => ({ is_timetable: true, more_days: false, title: 'T', date: '2027-05-15', venue: null, notices: [], stages: [{ name: 'A', hall: null, door_open: null, items: [item('밴드', '23:30', '00:20')] }], ...over });
const reply = (body: unknown, over: object = {}) => Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'm', content: [{ type: 'text', text: JSON.stringify(body) }], stop_reason: 'end_turn', usage: { input_tokens: 5000, output_tokens: 3000 }, ...over });
const post = async (e: Env, body: unknown = { images: [JPEG] }, pass?: string) => {
  const res = await worker.fetch(new Request('https://api.test/api/parse', { method: 'POST', body: JSON.stringify(body), headers: { 'X-Human-Pass': pass ?? (await issuePass(e)).pass } }), e);
  return { status: res.status, body: await res.json() as any };
};
const ready = async (e: Env) => (await (await worker.fetch(new Request('https://api.test/api/parse'), e)).json() as any).ready;
const spent = async (e: Env) => (await e.DB.prepare('SELECT spent FROM llm_usage').first<number>('spent')) ?? 0;

describe('사진 인식', () => {
  it('키나 사람 확인이 없으면 꺼져 있고, 켜져도 통과증이 필요하다', async () => {
    const call = vi.fn(async () => reply(read())); vi.stubGlobal('fetch', call);
    for (const e of [env({ ANTHROPIC_API_KEY: undefined }), env({ TURNSTILE_SECRET: undefined }), env({ LLM_MONTHLY_USD: undefined })]) { expect(await ready(e)).toBe(false); expect((await post(e)).status).toBe(503); }
    expect((await post(env(), undefined, 'bad')).status).toBe(401);
    expect(call).not.toHaveBeenCalled();
  });
  it('초안을 돌려주고 실제로 쓴 금액만 남긴다', async () => {
    const call = vi.fn(async (_u: unknown, init: RequestInit) => { expect(String(init.body)).toContain(JPEG); return reply(read()); }); vi.stubGlobal('fetch', call);
    const e = env(), r = await post(e);
    expect(r.status).toBe(200);
    expect(r.body.data.items).toEqual([{ id: 's1-2330', stageId: 's1', name: '밴드', start: '23:30', end: '00:20', note: null }]);
    expect(await spent(e)).toBe(5000 * 4 + 3000 * 20);
  });
  it('한 달 한도에 닿으면 부르지 않는다. 동시에 와도 넘지 않는다', async () => {
    const call = vi.fn(async () => { await new Promise(r => setTimeout(r, 50)); return reply(read()); }); vi.stubGlobal('fetch', call);
    const e = env({ LLM_MONTHLY_USD: '0.5' });   // 한 번에 최대 0.4 달러를 잡으므로 동시에는 하나만
    expect((await Promise.all([post(e), post(e), post(e)])).map(r => r.status).sort()).toEqual([200, 503, 503]);
    expect(call).toHaveBeenCalledTimes(1);
    await e.DB.prepare('UPDATE llm_usage SET spent = 500000').run();
    expect(await ready(e)).toBe(false);
  });
  it('형식이 틀리면 한 번만 다시 하고, 거절된 요청의 돈은 돌려놓는다', async () => {
    const bad = vi.fn(async () => reply({ is_timetable: true })); vi.stubGlobal('fetch', bad);
    expect((await post(env())).status).toBe(502); expect(bad).toHaveBeenCalledTimes(2);
    const down = vi.fn(async () => Response.json({ type: 'error', error: { type: 'overloaded_error', message: 'x' } }, { status: 529 })); vi.stubGlobal('fetch', down);
    const e = env(); expect((await post(e)).status).toBe(502); expect(down).toHaveBeenCalledTimes(1); expect(await spent(e)).toBe(0);
  });
  it('하루 10번까지, 사진 형식과 장수를 확인한다', async () => {
    vi.stubGlobal('fetch', async () => reply(read()));
    const e = env();
    for (const images of [[], [JPEG, JPEG, JPEG, JPEG], [btoa('<svg onload=1>xxxxxx')], ['%%%']]) expect((await post(e, { images })).status).toBe(400);
    for (let i = 0; i < 10; i++) expect((await post(e)).status).toBe(200);
    expect((await post(e)).status).toBe(429);
  });
  it('읽지 못한 것은 표시하고, 시작 시간이 없으면 빼고 알린다', () => {
    const r = toDraft(read({ title: null, date: '2027-02-31', more_days: true, stages: [{ name: null, hall: ' HALL 1 ', door_open: '9:00', items: [item(null, '13:00'), item('B', '14:00', '13:00'), item('C', null), item('D', '15:00', '15:40', true), item('E', '15:00', '15:40')] }] }));
    expect(r.data).toMatchObject({ title: '', date: null, stages: [{ name: '스테이지 1', hall: 'HALL 1', doorOpen: '09:00' }] });
    expect(r.data.items.map(i => [i.id, i.name, i.end])).toEqual([['s1-1300', '(읽지 못함)', null], ['s1-1400', 'B', null], ['s1-1500', 'D', '15:40'], ['s1-1500-2', 'E', '15:40']]);
    expect(r.uncertain).toEqual(['s1-1300', 's1-1400', 's1-1500']);
    expect(r.problems).toHaveLength(2);
    expect(() => toDraft(read({ is_timetable: false, stages: [] }))).toThrow('찾지 못했습니다');
    expect([hhmm('24:30'), hhmm('9:05'), hhmm('25:99'), hhmm('저녁')]).toEqual(['00:30', '09:05', null, null]);
  });
});

describe('축제 목록', () => {
  const XML = '<?xml version="1.0"?><dbs><db><mt20id>PF1</mt20id><prfnm>언플러그드 &amp; 우주파</prfnm><prfpdfrom>2026.12.05</prfpdfrom><prfpdto>2026.12.06</prfpdto><fcltynm>KT&amp;G 상상마당</fcltynm><poster>http://x/a.jpg</poster></db></dbs>';
  const month = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 7);
  const get = async (e: Env, m = month) => { const r = await worker.fetch(new Request('https://api.test/api/festivals?month=' + m), e); return { status: r.status, body: await r.json() as any }; };
  it('XML 을 읽고, 오류 응답은 빈 목록으로 착각하지 않는다', () => {
    expect(readFestivals(XML)).toEqual([{ id: 'PF1', title: '언플러그드 & 우주파', from: '2026-12-05', to: '2026-12-06', venue: 'KT&G 상상마당' }]);
    expect(readFestivals('<dbs/>')).toEqual([]);
    expect(() => readFestivals('<dbs><db><returncode>02</returncode></db></dbs>')).toThrow();
    expect(() => readFestivals('<html>점검 중</html>')).toThrow();
  });
  it('받은 것을 다시 쓰고, 실패하면 옛것을 보여 주고, 인증키를 내보내지 않는다', async () => {
    const e = env({ KOPIS_KEY: 'secret-key' }), log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const ok = vi.fn(async () => new Response(XML)); vi.stubGlobal('fetch', ok);
    expect((await get(e)).body).toMatchObject({ ok: true, items: [{ id: 'PF1' }] }); await get(e); expect(ok).toHaveBeenCalledTimes(1);
    await e.DB.prepare('UPDATE festival_months SET fetched_at = 0').run();
    vi.stubGlobal('fetch', async (u: string) => { throw new Error('connect failed'); });
    const old = await get(e); expect(old.body.items).toHaveLength(1);
    expect((await get(env({ KOPIS_KEY: 'secret-key' }))).body).toEqual({ items: [], ok: false });
    expect(JSON.stringify([old, log.mock.calls])).not.toContain('secret-key');
    expect((await get(e, '1999-01')).body.items).toEqual([]); expect((await get(e, 'x')).status).toBe(400);
    log.mockRestore();
  });
});
