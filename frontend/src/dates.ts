// 날짜 표시 (순수 함수). 날짜는 모두 'YYYY-MM-DD' 문자열
const DAYS = '일월화수목금토';
const utc = (d: string) => Date.parse(d + 'T00:00:00Z');
const pad = (n: number) => String(n).padStart(2, '0');

export const today = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const weekday = (d: string) => DAYS[new Date(utc(d)).getUTCDay()];
/** 2026.12.31 목 */
export const longDate = (d: string) => `${d.replaceAll('-', '.')} ${weekday(d)}`;
/** 12.31 목 */
export const shortDate = (d: string) => longDate(d).slice(5);
export function dday(d: string, from: string): string {
  const n = Math.round((utc(d) - utc(from)) / 86400_000);
  return n === 0 ? 'D-DAY' : n > 0 ? 'D-' + n : 'D+' + -n;
}
/** 지난 날짜인가. 자정을 넘기는 행사가 많아 다음 날까지는 지난 것으로 보지 않는다 */
export const isPast = (d: string | null, from: string) => d !== null && utc(from) - utc(d) > 86400_000;
export function addMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number), i = y * 12 + m - 1 + n;
  return `${Math.floor(i / 12)}-${pad(i % 12 + 1)}`;
}
/** 달력에 그릴 날짜들 (일요일부터, 앞뒤 달 포함) */
export function monthDays(month: string): string[] {
  const first = utc(month + '-01'), last = utc(addMonth(month, 1) + '-01') - 86400_000;
  const from = first - new Date(first).getUTCDay() * 86400_000, to = last + (6 - new Date(last).getUTCDay()) * 86400_000;
  return Array.from({ length: Math.round((to - from) / 86400_000) + 1 }, (_, i) => new Date(from + i * 86400_000).toISOString().slice(0, 10));
}
