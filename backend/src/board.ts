// 공개 목록과 저장·신고 수. 작성자가 공개한 것(is_listed = 1)만 나온다
import { summarize, type Listed } from '../../shared/summary';
import { hash, NotFound, REPORT_LIMIT } from './timetables';

export class BadQuery extends Error {}
export const PAGE = 20;

interface Row { id: string; data: string; save_count: number }
const toListed = (r: Row): Listed => ({ ...summarize(r.id, JSON.parse(r.data)), saves: r.save_count });
/** 한국 날짜 YYYY-MM-DD */
export const koreaDate = (now: number) => new Date(now + 9 * 3600_000).toISOString().slice(0, 10);

export async function list(db: D1Database, q: URLSearchParams, now = Date.now()): Promise<{ items: Listed[]; more: boolean }> {
  const month = q.get('month');
  if (month !== null) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new BadQuery('month 는 YYYY-MM 형식이어야 합니다');
    const { results } = await db.prepare('SELECT id, data, save_count FROM timetables WHERE is_listed = 1 AND event_date BETWEEN ? AND ? ORDER BY event_date, save_count DESC LIMIT 200')
      .bind(month + '-01', month + '-31').all<Row>();
    return { items: results.map(toListed), more: false };
  }
  const page = Number(q.get('page') ?? 0);
  if (!Number.isInteger(page) || page < 0 || page > 500) throw new BadQuery('page 가 잘못됐습니다');
  // 지난 행사는 뒤로
  const order = q.get('sort') === 'recent' ? 'created_at DESC' : 'save_count DESC, created_at DESC';
  const { results } = await db.prepare(`SELECT id, data, save_count FROM timetables WHERE is_listed = 1 ORDER BY (event_date IS NOT NULL AND event_date < ?), ${order}, id LIMIT ? OFFSET ?`)
    .bind(koreaDate(now), PAGE + 1, page * PAGE).all<Row>();
  return { items: results.slice(0, PAGE).map(toListed), more: results.length > PAGE };
}

async function who(id: string, body: unknown): Promise<string> {
  const device = typeof body === 'object' && body && 'device' in body ? (body as { device: unknown }).device : null;
  if (typeof device !== 'string' || !/^[\w-]{16,64}$/.test(device)) throw new BadQuery('기기 번호가 필요합니다');
  return hash(id + ':' + device);
}

/** 저장·신고를 켜거나(on) 끈다. 같은 기기가 여러 번 불러도 한 번만 센다 */
export async function react(db: D1Database, id: string, kind: 'save' | 'report', on: boolean, body: unknown): Promise<void> {
  const w = await who(id, body);
  if (!await db.prepare('SELECT 1 AS ok FROM timetables WHERE id = ?').bind(id).first()) throw new NotFound('없거나 삭제된 타임테이블입니다');
  const count = '(SELECT COUNT(*) FROM reactions WHERE timetable_id = timetables.id AND kind = ?)';
  await db.batch([
    on ? db.prepare('INSERT OR IGNORE INTO reactions (timetable_id, kind, who) VALUES (?, ?, ?)').bind(id, kind, w)
      : db.prepare('DELETE FROM reactions WHERE timetable_id = ? AND kind = ? AND who = ?').bind(id, kind, w),
    db.prepare(`UPDATE timetables SET ${kind === 'save' ? 'save_count' : 'report_count'} = ${count} WHERE id = ?`).bind(kind, id),
    db.prepare('UPDATE timetables SET is_listed = 0 WHERE id = ? AND report_count >= ?').bind(id, REPORT_LIMIT),
  ]);
}
