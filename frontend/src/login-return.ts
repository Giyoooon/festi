// 카카오에서 돌아온 주소(?code=…&state=…)를 router 가 읽기 전에 거둔다. main.tsx 에서 맨 먼저 불러올 것
// 코드가 주소와 방문 기록에 남지 않게 바로 마이 화면 주소로 바꾼다
export const LOGIN_STATE = 'festi-login';
const q = new URLSearchParams(location.search), state = q.get('state');
export let returned: { code: string | null; ok: boolean } | null = null;
if (state && (q.has('code') || q.has('error'))) {
  let mine: string | null = null;
  try { mine = localStorage.getItem(LOGIN_STATE); localStorage.removeItem(LOGIN_STATE); } catch { /* 저장이 막힌 브라우저 */ }
  returned = { code: q.get('code'), ok: mine === state };   // 내가 시작한 로그인이 아니면 받지 않는다
  history.replaceState(null, '', location.pathname + '?page=my');
}
