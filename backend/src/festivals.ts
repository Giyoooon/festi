// 캘린더에 보여 줄 대중음악 축제 목록 (KOPIS 오픈API). 한 달치를 D1 에 두고 반나절마다 새로 받는다
import type { Festival } from '../../shared/festival';
import { BadQuery, koreaDate } from './board';
import type { Env } from './types';

const FRESH_MS = 12 * 3600_000, ROWS = 100, MAX_PAGES = 3;

const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (all, e: string) => {
  if (e[0] !== '#') return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[e.toLowerCase()] ?? all;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
});

/** KOPIS 응답(XML) → 목록. 오류 응답이면 던진다. 포스터 주소는 쓰지 않는다 */
export function readFestivals(xml: string): Festival[] {
  if (!/<dbs[\s/>]/.test(xml) || xml.includes('<returncode>')) throw new Error('KOPIS 오류 응답 ' + (xml.match(/<returncode>(\w+)/)?.[1] ?? ''));
  return [...xml.matchAll(/<db>([\s\S]*?)<\/db>/g)].flatMap(([, db]): Festival[] => {
    const tag = (name: string) => decode((db.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? '').replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')).trim();
    const day = (name: string) => tag(name).replace(/\./g, '-'), id = tag('mt20id'), title = tag('prfnm').slice(0, 100), from = day('prfpdfrom'), to = day('prfpdto');
    return id && title && [from, to].every(d => /^\d{4}-\d{2}-\d{2}$/.test(d)) && from <= to ? [{ id, title, from, to, venue: tag('fcltynm').slice(0, 100) || null }] : [];
  });
}

async function download(env: Env, month: string): Promise<Festival[]> {
  const ym = month.replace('-', ''), last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate(), all: Festival[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const q = new URLSearchParams({ service: env.KOPIS_KEY!, stdate: ym + '01', eddate: ym + last, cpage: String(page), rows: String(ROWS), shcate: 'CCCD' });
    const res = await fetch(`${env.KOPIS_BASE ?? 'https://kopis.or.kr'}/openApi/restful/prffest?${q}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('KOPIS 응답 ' + res.status);
    const got = readFestivals(await res.text());
    all.push(...got);
    if (got.length < ROWS) break;
  }
  return all;
}

/** 그 달의 축제. 인증키가 없거나 처음부터 받지 못하면 ok: false */
export async function festivals(env: Env, month: string | null, now = Date.now()): Promise<{ items: Festival[]; ok: boolean }> {
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new BadQuery('month 는 YYYY-MM 형식이어야 합니다');
  const index = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7));
  if (Math.abs(index(month) - index(koreaDate(now))) > 12) return { items: [], ok: true };   // 먼 달까지 부르게 두지 않는다
  const saved = await env.DB.prepare('SELECT data, fetched_at FROM festival_months WHERE month = ?').bind(month).first<{ data: string; fetched_at: number }>();
  if (saved && now - saved.fetched_at < FRESH_MS) return { items: JSON.parse(saved.data), ok: true };
  if (env.KOPIS_KEY) {
    try {
      const items = await download(env, month);
      await env.DB.prepare('INSERT OR REPLACE INTO festival_months (month, data, fetched_at) VALUES (?, ?, ?)').bind(month, JSON.stringify(items), now).run();
      return { items, ok: true };
    } catch (e) { console.error('KOPIS 를 부르지 못함', e instanceof Error ? e.message : ''); }   // 주소에 인증키가 있어서 오류를 통째로 남기지 않는다
  }
  return saved ? { items: JSON.parse(saved.data), ok: true } : { items: [], ok: false };
}
