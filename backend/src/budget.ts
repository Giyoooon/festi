// 사진 인식에 쓰는 돈을 막는 장치. 부르기 전에 가장 비싼 경우만큼 미리 잡아 두고, 끝나면 실제 금액으로 바꾼다.
// 그래서 여러 요청이 한꺼번에 와도 한 달 합계가 LLM_MONTHLY_USD 를 넘지 않는다
import { koreaDate } from './board';
import { TooMany } from './security';
import { hash } from './timetables';
import type { Env } from './types';

export class BudgetSpent extends Error {}
export const DAILY_PER_IP = 10;

const monthOf = (now: number) => new Date(now).toISOString().slice(0, 7);
/** 백만 토큰당 달러 = 토큰당 백만분의 1 달러 */
export function price(env: Env): { input: number; output: number } {
  const [input, output] = (env.LLM_PRICE ?? '').split(',').map(Number);
  if (!(input > 0) || !(output > 0)) throw new Error('LLM_PRICE 설정이 잘못됐습니다');
  return { input, output };
}
const cap = (env: Env) => Math.max(0, Number(env.LLM_MONTHLY_USD) || 0) * 1_000_000;

export async function hasBudget(env: Env, now = Date.now()): Promise<boolean> {
  const row = await env.DB.prepare('SELECT spent FROM llm_usage WHERE month = ?').bind(monthOf(now)).first<{ spent: number }>();
  return (row?.spent ?? 0) < cap(env);
}

/** 돈을 미리 잡는다. 돌려준 함수에 실제 금액을 넣으면 차액을 돌려놓는다 */
export async function reserve(env: Env, most: number, now = Date.now()): Promise<(actual: number) => Promise<void>> {
  const month = monthOf(now), amount = Math.ceil(most);
  await env.DB.prepare('INSERT OR IGNORE INTO llm_usage (month, spent, calls) VALUES (?, 0, 0)').bind(month).run();
  const r = await env.DB.prepare('UPDATE llm_usage SET spent = spent + ?, calls = calls + 1 WHERE month = ? AND spent + ? <= ?').bind(amount, month, amount, cap(env)).run();
  if (!r.meta.changes) throw new BudgetSpent('이번 달 사진 인식을 모두 썼습니다. 공연을 직접 입력해 주세요');
  return async actual => { await env.DB.prepare('UPDATE llm_usage SET spent = spent + ? WHERE month = ?').bind(Math.ceil(actual) - amount, month).run(); };
}

/** 같은 IP 는 하루에 DAILY_PER_IP 번까지 */
export async function countToday(env: Env, ip: string, now = Date.now()): Promise<void> {
  const day = koreaDate(now), who = await hash(`${day}:${ip}:${env.TURNSTILE_SECRET}`);
  const [, r] = await env.DB.batch<{ n: number }>([
    env.DB.prepare('DELETE FROM parse_hits WHERE day < ?').bind(day),
    env.DB.prepare('INSERT INTO parse_hits (day, who, n) VALUES (?, ?, 1) ON CONFLICT (day, who) DO UPDATE SET n = n + 1 WHERE n < ?').bind(day, who, DAILY_PER_IP),
  ]);
  if (!r.meta.changes) throw new TooMany(`사진 인식은 하루 ${DAILY_PER_IP}번까지입니다. 내일 다시 하거나 직접 입력해 주세요`);
}
