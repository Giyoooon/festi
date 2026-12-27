export interface Env {
  DB: D1Database;
  /** 이 API 를 부를 수 있는 사이트 (쉼표로 구분) */
  ALLOWED_ORIGINS?: string;
  /** IP 마다 하나인 정확한 요청 수 제한 (src/guard.ts). 없으면 건너뜀 (테스트) */
  GUARD?: DurableObjectNamespace;
  /** Cloudflare Turnstile 비밀키 (wrangler secret). 없으면 사람 확인을 하지 않음 (src/human.ts) */
  TURNSTILE_SECRET?: string;
  /** Claude API 키 (wrangler secret). 없으면 사진 인식이 꺼짐 (src/parse.ts) */
  ANTHROPIC_API_KEY?: string;
  LLM_MODEL?: string;
  /** 백만 토큰당 달러 "입력,출력" */
  LLM_PRICE?: string;
  /** 사진 인식에 한 달에 쓸 수 있는 달러 (src/budget.ts) */
  LLM_MONTHLY_USD?: string;
  /** KOPIS 인증키 (wrangler secret). 없으면 캘린더에 공개된 시간표만 나옴 (src/festivals.ts) */
  KOPIS_KEY?: string;
  /** 카카오 로그인 (wrangler secret). 둘 다 있어야 로그인이 켜짐 (src/account.ts) */
  KAKAO_REST_KEY?: string;
  KAKAO_CLIENT_SECRET?: string;
  /** 로컬 검사에서 가짜 서버를 쓸 때만 */
  ANTHROPIC_BASE_URL?: string;
  KOPIS_BASE?: string;
  KAKAO_BASE?: string;
}
