-- 공개 목록: 저장한 사람 수와 신고. 기기마다 한 번만 세려고 기기 번호의 해시를 둔다 (IP 는 저장하지 않음)
ALTER TABLE timetables ADD COLUMN save_count INTEGER NOT NULL DEFAULT 0;

CREATE TABLE reactions (
  timetable_id TEXT NOT NULL REFERENCES timetables(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL CHECK (kind IN ('save', 'report')),
  who          TEXT NOT NULL,                          -- SHA-256(타임테이블 id + 기기 번호)
  PRIMARY KEY (timetable_id, kind, who)
) WITHOUT ROWID;

CREATE INDEX timetables_listed ON timetables (is_listed, event_date);
