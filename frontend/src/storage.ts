// 이 브라우저에만 저장하는 것. 저장이 막힌 브라우저에서도 보기는 되도록 실패를 삼킨다
function read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, value: string | null): boolean {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); return true; } catch { return false; }
}

export function loadPicks(id: string): string[] {
  try {
    const list: unknown = JSON.parse(read('picks:' + id) ?? '[]');
    return Array.isArray(list) ? list.filter(x => typeof x === 'string') : [];
  } catch { return []; }
}
export const savePicks = (id: string, picks: Iterable<string> | null) => write('picks:' + id, picks && JSON.stringify([...picks]));

export const loadEditToken = (id: string) => read('edit:' + id);
/** 저장에 실패하면 false → 수정용 링크를 꼭 복사하라고 안내 */
export const saveEditToken = (id: string, token: string | null) => write('edit:' + id, token);

// GitHub Pages 는 marker 와 주소(origin)를 같이 써서 이름에 festi 를 붙임
export function loadPass(): string | null {
  try {
    const p = JSON.parse(read('festi-human-pass') ?? 'null');
    return p && p.exp - 5 * 60_000 > Date.now() ? p.pass : null;
  } catch { return null; }
}
export const savePass = (p: { pass: string; exp: number } | null) => write('festi-human-pass', p && JSON.stringify(p));
