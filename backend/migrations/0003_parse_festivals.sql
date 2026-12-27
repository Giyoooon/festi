-- 사진 인식 비용. 달마다 한 줄, 금액은 백만분의 1 달러
CREATE TABLE llm_usage (
  month TEXT PRIMARY KEY,                 -- YYYY-MM (UTC)
  spent INTEGER NOT NULL,
  calls INTEGER NOT NULL
);

-- 사진 인식 하루 횟수. who 는 날짜와 IP 를 섞은 해시이고 지난 날짜는 지운다
CREATE TABLE parse_hits (
  day TEXT NOT NULL,
  who TEXT NOT NULL,
  n   INTEGER NOT NULL,
  PRIMARY KEY (day, who)
) WITHOUT ROWID;

-- KOPIS 축제 목록을 달마다 받아 둔 것
CREATE TABLE festival_months (
  month      TEXT PRIMARY KEY,
  data       TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);
