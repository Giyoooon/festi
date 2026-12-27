export interface Env {
  DB: D1Database;
  /** 이 API 를 부를 수 있는 사이트 (쉼표로 구분) */
  ALLOWED_ORIGINS?: string;
  /** IP 마다 하나인 정확한 요청 수 제한 (src/guard.ts). 없으면 건너뜀 (테스트) */
  GUARD?: DurableObjectNamespace;
  /** Cloudflare Turnstile 비밀키 (wrangler secret). 없으면 사람 확인을 하지 않음 (src/human.ts) */
  TURNSTILE_SECRET?: string;
}
