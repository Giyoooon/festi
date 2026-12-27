-- 카카오 로그인. 이름·이메일·카카오 토큰은 받지도 두지도 않고, 앱마다 다른 회원번호만 둔다
CREATE TABLE users (
  id         TEXT PRIMARY KEY,                -- 우리가 만든 랜덤 번호
  kakao_id   TEXT NOT NULL UNIQUE,
  my         TEXT,                            -- 마이 데이터 JSON (shared/my.ts). 아직 없으면 NULL
  rev        INTEGER NOT NULL DEFAULT 0,      -- 저장할 때마다 1 늘어남. 두 기기가 서로 덮어쓰지 않게
  created_at TEXT NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,                -- 로그인 토큰의 SHA-256
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL                 -- ms
);
CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_expires ON sessions (expires_at);
