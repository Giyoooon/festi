// 봇·자동화 대비: IP 마다 기능별 요청 수 제한(Guard Durable Object), 검색 수집 금지
import type { Env } from './types';

export class TooMany extends Error {}

/** 분당 한도. 같은 와이파이를 쓰는 사람들은 한도를 같이 쓴다 */
export const LIMITS = { create: 5, write: 30, human: 10, react: 30, board: 120, parse: 3, login: 10, my: 60 };

/** 요청한 쪽 IP. Cloudflare 가 붙여 주는 헤더라 클라이언트가 바꿀 수 없음 */
export const clientIp = (req: Request) => req.headers.get('CF-Connecting-IP') ?? 'unknown';

/** 한도를 넘었으면 TooMany (→ 429). IP 는 저장하지 않고 Durable Object 이름을 정하는 데만 쓴다 */
export async function limit(env: Env, bucket: keyof typeof LIMITS, ip: string): Promise<void> {
  if (!env.GUARD) return;
  const q = new URLSearchParams({ bucket, limit: String(LIMITS[bucket]), window: '60' });
  const res = await env.GUARD.get(env.GUARD.idFromName(ip)).fetch(`https://guard/hit?${q}`);
  if (res.status === 429) throw new TooMany('요청이 너무 많습니다. 잠시 뒤 다시 해 주세요');
}

export const ROBOTS_TXT = 'User-agent: *\nDisallow: /\n';
export const NO_INDEX = { 'X-Robots-Tag': 'noindex, nofollow, noarchive, noai, noimageai' };
