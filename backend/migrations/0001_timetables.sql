-- 저장한 타임테이블. 시각은 UTC ISO 8601 (예: 2026-12-27T12:34:56.789Z)
-- is_listed, report_count 는 M6(게시판)에서 쓴다
CREATE TABLE timetables (
  id              TEXT PRIMARY KEY,                    -- 추측할 수 없는 랜덤 16자
  edit_token_hash TEXT NOT NULL,                       -- 수정·삭제용 토큰의 SHA-256
  title           TEXT NOT NULL,
  event_date      TEXT,
  is_listed       INTEGER NOT NULL DEFAULT 0 CHECK (is_listed IN (0, 1)),
  data            TEXT NOT NULL,                       -- 타임테이블 JSON (shared/timetable.ts)
  report_count    INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);
