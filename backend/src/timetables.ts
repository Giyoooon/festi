// 타임테이블 저장소 (D1). 로그인 없이 수정 토큰으로만 고치고 지운다: 토큰은 저장할 때 한 번만 알려 주고 DB 에는 해시만 둔다
import { parseTimetable, type Timetable } from '../../shared/timetable';

/** 서로 다른 기기에서 이만큼 신고하면 목록에서 자동으로 내린다 (링크로는 계속 열림) */
export const REPORT_LIMIT = 5;

export class NotFound extends Error {}
export class Forbidden extends Error {}

export interface Saved { id: string; data: Timetable; listed: boolean; saves: number; createdAt: string; updatedAt: string }

/** 본문의 listed: 목록에 공개할지. 없으면 null (그대로 둠) */
const readListed = (body: unknown) => { const v = (body as { listed?: unknown } | null)?.listed; return typeof v === 'boolean' ? Number(v) : null; };

export const random = (bytes: number) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function hash(token: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function create(db: D1Database, body: unknown): Promise<{ id: string; editToken: string }> {
  const data = parseTimetable(body);
  const id = random(12), editToken = random(32), now = new Date().toISOString();
  await db.prepare('INSERT INTO timetables (id, edit_token_hash, title, event_date, is_listed, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, await hash(editToken), data.title, data.date, readListed(body) ?? 0, JSON.stringify(data), now, now).run();
  return { id, editToken };
}

export async function get(db: D1Database, id: string): Promise<Saved> {
  const row = await db.prepare('SELECT data, is_listed, save_count, created_at, updated_at FROM timetables WHERE id = ?').bind(id)
    .first<{ data: string; is_listed: number; save_count: number; created_at: string; updated_at: string }>();
  if (!row) throw new NotFound('없거나 삭제된 타임테이블입니다');
  return { id, data: JSON.parse(row.data), listed: !!row.is_listed, saves: row.save_count, createdAt: row.created_at, updatedAt: row.updated_at };
}

async function checkToken(db: D1Database, id: string, token: string | null): Promise<void> {
  const row = await db.prepare('SELECT edit_token_hash FROM timetables WHERE id = ?').bind(id).first<{ edit_token_hash: string }>();
  if (!row) throw new NotFound('없거나 삭제된 타임테이블입니다');
  if (!token || row.edit_token_hash !== await hash(token)) throw new Forbidden('수정 권한이 없습니다. 수정용 링크로 열어 주세요');
}

export async function update(db: D1Database, id: string, token: string | null, body: unknown): Promise<Saved> {
  await checkToken(db, id, token);
  const data = parseTimetable(body);
  // 신고로 내려간 것은 작성자가 다시 공개할 수 없다
  await db.prepare('UPDATE timetables SET title = ?, event_date = ?, is_listed = CASE WHEN report_count >= ? THEN 0 ELSE COALESCE(?, is_listed) END, data = ?, updated_at = ? WHERE id = ?')
    .bind(data.title, data.date, REPORT_LIMIT, readListed(body), JSON.stringify(data), new Date().toISOString(), id).run();
  return get(db, id);
}

export async function remove(db: D1Database, id: string, token: string | null): Promise<void> {
  await checkToken(db, id, token);
  await db.prepare('DELETE FROM timetables WHERE id = ?').bind(id).run();
}
