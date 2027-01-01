// 앱(코드)에서 바뀐 디자인을 Figma 파일에 옮긴다. 인터넷에 연결하지 않고, 원래 있던 화면은 지우지 않는다.
// 다시 실행하면 이 플러그인이 만든 화면(TAG 가 붙은 것)만 지우고 새로 그린다. 시작할 때 버전 기록을 남긴다.
const TAG = 'festi-sync', W = 390, H = 844;
const C = 'Chakra Petch', K = 'IBM Plex Sans KR';
const FONTS = [[C, 'Bold'], [C, 'Medium'], [K, 'Regular'], [K, 'Medium'], [K, 'Bold']];
// 처음 만들 때의 id. 못 찾으면 이름으로 찾는다
const PARTS = {
  Button: ['3:18', 'Button'], Tab: ['6:93', 'Tab Bar'], Sec: ['6:102', 'Section Header'], Card: ['6:189', 'My Timetable Card'], Row: ['6:298', 'Timetable Row'],
  Field: ['7:109', 'Field'], Event: ['7:142', 'Event Row'], Artist: ['7:151', 'Artist Chip'], Sheet: ['12:417', 'Sheet Header'],
  Plus: ['6:29', 'Icon/Plus'], Back: ['6:35', 'Icon/Back'], Next: ['6:38', 'Icon/Next'], Heart: ['6:32', 'Icon/Heart'],
};
// 카카오가 배포한 로그인 버튼 이미지 (frontend/src/assets/kakao-login.png 그대로). 색과 모양을 바꾸지 않는다
const KAKAO = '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';
let CO = null, step = '시작', V = {}, TS = {}, N = {}, byId = {};

const pageNamed = s => figma.root.children.find(p => p.name.includes(s));
/** 변수에 연결한 색. 연결이 안 먹는 곳에서도 맞는 색이 나오게 실제 값도 넣는다 */
const paint = name => {
  const c = Object.values(V[name].valuesByMode)[0], color = c && 'r' in c ? { r: c.r, g: c.g, b: c.b } : { r: 0, g: 0, b: 0 };
  return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color }, 'color', V[name]);
};
const pad = (n, t, r, b, l) => {
  for (const [k, v] of [['paddingTop', t], ['paddingRight', r], ['paddingBottom', b], ['paddingLeft', l]]) {
    if (n.boundVariables && n.boundVariables[k]) n.setBoundVariable(k, null);
    n[k] = v;
  }
};
const round = (n, k, only) => { for (const c of only || ['topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius']) n.setBoundVariable(c, V['radius/' + k]); };
const auto = (n, dir) => { n.layoutMode = dir; n.primaryAxisSizingMode = 'AUTO'; n.counterAxisSizingMode = 'AUTO'; n.fills = []; };
/** 자동 레이아웃 상자. o.pad = [위, 오른쪽, 아래, 왼쪽], o.fill = 부모 폭에 맞춤 */
function box(parent, name, dir, o = {}) {
  const f = figma.createFrame();
  f.name = name; auto(f, dir); f.clipsContent = false;
  if (o.gap) f.itemSpacing = o.gap;
  if (o.pad) pad(f, ...o.pad);
  if (o.main) f.primaryAxisAlignItems = o.main;
  if (o.cross) f.counterAxisAlignItems = o.cross;
  parent.appendChild(f);
  if (o.fill) f.layoutSizingHorizontal = 'FILL';
  return f;
}
const fixed = (n, w, h) => { n.resize(w, h); n.primaryAxisSizingMode = 'FIXED'; n.counterAxisSizingMode = 'FIXED'; };
/** 폭은 고정, 높이는 내용에 맞춤 (세로 상자) */
const column = (n, w) => { n.resize(w, n.height); n.counterAxisSizingMode = 'FIXED'; n.primaryAxisSizingMode = 'AUTO'; };
async function text(parent, name, s, style, color, o = {}) {
  const t = figma.createText();
  t.name = name;
  await t.setTextStyleIdAsync(TS[style].id);
  t.characters = s; t.fills = [paint(color)];
  parent.appendChild(t);
  if (o.fill) { t.textAutoResize = 'HEIGHT'; t.layoutSizingHorizontal = 'FILL'; }
  if (o.center) t.textAlignHorizontal = 'CENTER';
  if (o.lines) { t.textTruncation = 'ENDING'; t.maxLines = o.lines; }
  return t;
}
const setProps = (i, props) => {
  const o = {};
  for (const key of Object.keys(i.componentProperties)) { const b = key.split('#')[0]; if (key.includes('#') && b in props) o[key] = props[b]; }
  if (Object.keys(o).length) i.setProperties(o);
  return i;
};
function put(parent, part, variant, props = {}, fill = false) {
  const n = N[part], m = variant ? n.children.find(c => c.name === variant) : n;
  if (!m) throw new Error(`컴포넌트를 찾지 못했습니다: ${part} ${variant || ''}`);
  const i = m.createInstance();
  parent.appendChild(i); setProps(i, props);
  if (fill) i.layoutSizingHorizontal = 'FILL';
  return i;
}
function icon(parent, part, color, size = 24, filled = false) {
  const i = N[part].createInstance();
  parent.appendChild(i);
  if (size !== 24) i.rescale(size / 24);
  if (color !== 'color/text' || filled) for (const v of i.findAllWithCriteria({ types: ['VECTOR'] })) { v.strokes = [paint(color)]; if (filled) v.fills = [paint(color)]; }
  return i;
}
function touch(parent, name, part, size = 40) {
  const b = box(parent, name, 'HORIZONTAL', { main: 'CENTER', cross: 'CENTER' });
  fixed(b, size, size); icon(b, part, 'color/text');
  return b;
}

// ── 1. 글자에서 형광색 빼기 ──
const variants = n => (n.type === 'COMPONENT_SET' ? n.children : [n]);
const inside = (n, re) => { for (let p = n; p && p.type !== 'PAGE'; p = p.parent) if (re.test(p.name)) return true; return false; };
/** 형광색(초록·분홍·스테이지 색)이 묶인 글자를 흰색이나 회색으로. 고친 개수를 돌려준다 */
function calm(root) {
  let n = 0;
  for (const t of root.findAllWithCriteria({ types: ['TEXT'] })) {
    if (!Array.isArray(t.fills) || !t.fills.length || inside(t, /^이전/)) continue;
    const f = t.fills[0], id = f.boundVariables && f.boundVariables.color && f.boundVariables.color.id, name = id && byId[id];
    if (!name || !(name === 'color/action' || name === 'color/pick' || name.startsWith('stage/'))) continue;
    t.fills = [paint(name.startsWith('stage/') && !inside(t, /^Mark/) ? 'color/text-muted' : 'color/text')];
    n++;
  }
  return n;
}
/** 나중에 더한 글자색: 공휴일·일요일 빨강, 토요일 파랑, 밝은 회색 (style.css --red --blue --soft) */
function dayColors() {
  for (const [name, hex, code, about] of [['color/holiday', [255, 144, 137], '--red', '일요일과 공휴일 날짜'], ['color/saturday', [143, 184, 255], '--blue', '토요일 날짜'], ['color/text-soft', [205, 212, 208], '--soft', '"좋아하는 …가 나와요" 문구']]) {
    if (!V[name]) {
      const v = figma.variables.createVariable(name, CO, 'COLOR');
      v.setValueForMode(CO.modes[0].modeId, { r: hex[0] / 255, g: hex[1] / 255, b: hex[2] / 255 });
      v.scopes = ['TEXT_FILL']; v.setVariableCodeSyntax('WEB', `var(${code})`); v.description = about; V[name] = v; byId[v.id] = name;
    }
  }
}
/** 햇빛 아래와 어두운 실내에서 읽히게 대비를 올린 값 (style.css :root 와 같게). 고르지 않은 공연 칸은 스테이지 색을 섞지 않은 무채색 */
function contrast() {
  const values = { 'color/bg': '000000', 'color/line': '4a534f', 'color/line-half': '2f3633', 'color/text': 'ffffff', 'color/text-muted': 'bcc6c0', 'color/text-soft': 'd6ddd9' };
  for (const name of Object.keys(V)) if (name.startsWith('stage-tint/')) values[name] = '1c211f';
  for (const [name, hex] of Object.entries(values)) if (V[name]) V[name].setValueForMode(CO.modes[0].modeId, { r: parseInt(hex.slice(0, 2), 16) / 255, g: parseInt(hex.slice(2, 4), 16) / 255, b: parseInt(hex.slice(4), 16) / 255 });
}
function calmVariables() {
  for (const name of Object.keys(V)) {
    if (!(name === 'color/action' || name === 'color/pick' || name.startsWith('stage/'))) continue;
    V[name].scopes = ['FRAME_FILL', 'SHAPE_FILL', 'STROKE_COLOR'];   // 글자색 고르기에 나오지 않게
  }
  V['color/action'].description = '주 버튼, 켜진 아이콘, 테두리. 글자에는 쓰지 않는다';
  V['color/pick'].description = '선택 테두리, 하트, 겹침·자정 선. 글자에는 쓰지 않는다';
}

// ── 2. 여백과 창 제목 ──
function spacing() {
  for (const c of variants(N.Button)) { if (c.layoutMode !== 'NONE') pad(c, c.paddingTop, 16, c.paddingBottom, 16); }
  for (const c of variants(N.Card)) { pad(c, 18, 18, 18, 18); c.itemSpacing = 14; }
  for (const c of variants(N.Event)) pad(c, 14, 14, 14, 18);
  for (const c of variants(N.Artist)) pad(c, 6, 16, 6, 12);
  for (const c of variants(N.Field)) { const b = c.findOne(n => n.name === 'Box'); if (b) pad(b, 6, 16, 6, 16); }
  const title = N.Sheet.findOne(n => n.type === 'TEXT' && n.name === 'Title');
  if (title) { title.maxWidth = 225; title.textTruncation = 'ENDING'; title.maxLines = 1; }   // 창 제목은 한 줄
}

/** 공연 줄에 "좋아하는 누구가 나와요" 한 줄을 더한다 (처음 한 번) */
async function likedLine() {
  if (Object.keys(N.Event.componentPropertyDefinitions).some(k => k.startsWith('Show Liked'))) {   // 이미 있으면 색만 맞춘다
    for (const t of N.Event.findAllWithCriteria({ types: ['TEXT'] })) if (t.name === 'Liked') t.fills = [paint('color/text-soft')];
    return;
  }
  const show = N.Event.addComponentProperty('Show Liked', 'BOOLEAN', false), words = N.Event.addComponentProperty('Liked', 'TEXT', '좋아하는 혁오가 나와요');
  for (const c of variants(N.Event)) {
    const info = c.findOne(n => n.name === 'Info'), b = box(info, 'Liked', 'HORIZONTAL', { gap: 5, cross: 'CENTER' });
    info.insertChild(1, b);
    icon(b, 'Heart', 'color/pick', 13, true);
    const t = await text(b, 'Liked', '좋아하는 혁오가 나와요', 'Body/Gap Bold', 'color/text-soft');
    b.componentPropertyReferences = { visible: show }; t.componentPropertyReferences = { characters: words };
  }
}

// ── 3. 새 캘린더 칸 ──
async function calendarCell(page) {
  const list = [];
  for (const state of ['Default', 'Today', 'Selected', 'Popular', 'Outside']) for (const has of ['No', 'Yes']) {
    const c = figma.createComponent();
    c.name = `State=${state}, Timetable=${has}`;
    page.appendChild(c); auto(c, 'VERTICAL');
    c.itemSpacing = 3; c.counterAxisAlignItems = 'CENTER'; c.clipsContent = true;
    pad(c, 7, 3, 4, 3); fixed(c, 54, 76); round(c, 'lg');
    if (state === 'Selected') { c.fills = [paint('color/panel')]; c.strokes = [paint('color/pick')]; c.strokeWeight = 1.5; }
    if (state === 'Popular') { c.strokes = [paint('color/action')]; c.strokeWeight = 1; }
    if (state === 'Outside') c.opacity = 0.35;
    const day = await text(c, 'Day', '16', 'Display/Day Number', 'color/text');
    if (state === 'Today') { const u = figma.createRectangle(); u.name = '오늘 밑줄'; u.fills = [paint('color/action')]; c.appendChild(u); u.layoutPositioning = 'ABSOLUTE'; u.resize(16, 1.5); u.x = 19; u.y = 21; }
    const name = await text(c, 'Name', '히어로 락', has === 'Yes' ? 'Body/Day Name Bold' : 'Body/Day Name', has === 'Yes' ? 'color/text' : 'color/text-muted', { fill: true, center: true, lines: 3 });
    const more = await text(c, 'More', '+1', 'Body/Source', 'color/text-muted');
    more.layoutPositioning = 'ABSOLUTE'; more.x = 36; more.y = 7;
    const heart = icon(c, 'Heart', 'color/pick', 11, true);
    heart.name = '하트'; heart.layoutPositioning = 'ABSOLUTE'; heart.x = 3; heart.y = 8;
    day.componentPropertyReferences = { characters: c.addComponentProperty('Day', 'TEXT', '16') };
    name.componentPropertyReferences = { visible: c.addComponentProperty('Show Name', 'BOOLEAN', false), characters: c.addComponentProperty('Name', 'TEXT', '히어로 락') };
    more.componentPropertyReferences = { visible: c.addComponentProperty('Show More', 'BOOLEAN', false), characters: c.addComponentProperty('More', 'TEXT', '+1') };
    heart.componentPropertyReferences = { visible: c.addComponentProperty('Liked', 'BOOLEAN', false) };
    list.push(c);
  }
  const right = Math.max(...page.children.filter(n => !list.includes(n)).map(n => n.x + n.width));
  const set = figma.combineAsVariants(list, page);
  set.name = 'Calendar Cell'; set.setPluginData(TAG, '1');
  set.description = '달력 한 칸 (Calendar.tsx .day). 짧게 줄인 이름 세 줄까지, 나머지는 +n. 굵은 흰 글자는 시간표가 있는 공연, 회색은 없는 공연. 하트는 좋아하는 가수, 초록 테두리는 많이 저장한 공연';
  list.forEach((c, i) => { c.x = 24 + (i % 2) * 77; c.y = 24 + Math.floor(i / 2) * 100; });
  set.resizeWithoutConstraints(178, 24 + 5 * 100);
  set.fills = [paint('color/bg')]; set.x = right + 120; set.y = 100;
  return set;
}

// ── 로고와 로그인 안내 ──
/** design/logo/festi-icon.svg 와 같은 그림. 색은 변수에 연결한다 */
const BLOCKS = [[128, 104, 88, 88, 'color/action'], [232, 104, 152, 88, 'stage/1'], [128, 208, 88, 88, 'color/action'], [232, 208, 104, 88, 'color/pick'], [128, 312, 88, 96, 'color/action']];
function blocks(parent, scale, dx, dy) {
  for (const [x, y, w, h, color] of BLOCKS) {
    const b = figma.createRectangle(); b.name = '칸'; b.resize(w * scale, h * scale); b.cornerRadius = 18 * scale; b.fills = [paint(color)];
    parent.appendChild(b); b.x = (x - dx) * scale; b.y = (y - dy) * scale;
  }
}
function component(page, name, description, x, y) {
  const c = figma.createComponent(); c.name = name; c.description = description; c.setPluginData(TAG, '1');
  page.appendChild(c); c.x = x; c.y = y;
  return c;
}
function logos(page, x, y) {
  const a = component(page, 'Logo/Icon', '앱 아이콘 (design/logo/festi-icon.svg). 시간표 칸을 쌓은 F', x, y);
  a.resize(128, 128); a.fills = [paint('color/bg')]; a.clipsContent = true; blocks(a, 0.25, 0, 0);
  const w = component(page, 'Logo/Wordmark', '가로 로고 (design/logo/festi-wordmark.png)', x + 168, y);
  auto(w, 'HORIZONTAL'); w.itemSpacing = 13; w.counterAxisAlignItems = 'CENTER'; pad(w, 24, 32, 24, 32); w.fills = [paint('color/bg')];
  const m = figma.createFrame(); m.name = '그림'; m.fills = []; m.resize(64, 76); w.appendChild(m); blocks(m, 0.25, 128, 104);
  const t = figma.createText(); t.name = '이름'; t.fontName = { family: C, style: 'Bold' }; t.fontSize = 84; t.lineHeight = { unit: 'PERCENT', value: 100 }; t.characters = 'FESTI'; t.fills = [paint('color/text')]; w.appendChild(t);
}
async function loginNote(page, x, y) {
  const c = component(page, 'Login Note', '로그인 전에만 마이의 "좋아하는 가수" 위에 둔다 (My.tsx LoginNote). 버튼은 카카오가 배포한 이미지라 바꾸지 않는다', x, y);
  auto(c, 'VERTICAL'); c.itemSpacing = 10; pad(c, 18, 18, 18, 18); column(c, 358); round(c, 'lg'); c.fills = [paint('color/panel')]; c.strokes = [paint('color/line')];
  const q = box(c, '글', 'VERTICAL', { fill: true });
  await text(q, 'Title', '로그인해야 계속 남아요', 'Body/Pick Name', 'color/text', { fill: true });
  await text(q, 'Help', '지금은 이 브라우저에만 저장됩니다.', 'Body/Gap', 'color/text-muted', { fill: true });
  const b = figma.createRectangle(); b.name = '카카오 로그인 (공식 이미지)'; b.resize(183, 45); round(b, 'sm');
  b.fills = [{ type: 'IMAGE', scaleMode: 'FILL', imageHash: figma.createImage(figma.base64Decode(KAKAO)).hash }]; c.appendChild(b);
  await text(c, 'Privacy', '이름과 이메일은 받지 않고, 카카오 회원번호만 받습니다.', 'Body/Gap', 'color/text-muted', { fill: true });
  return c;
}

// ── 4. 390px 화면 ──
let X = 100, Y = 0;
function screen(page, name) {
  const f = figma.createFrame();
  f.name = '390 / ' + name; f.resize(W, H); f.fills = [paint('color/bg')]; f.clipsContent = true; f.setPluginData(TAG, '1');
  page.appendChild(f); f.x = X; f.y = Y; X += W + 80;
  const c = box(f, '내용', 'VERTICAL'); column(c, W);
  return [f, c];
}
/** 내용이 길면 화면을 늘리고, 하단 메뉴를 맨 아래에 붙인다 */
function finish(f, c, active) {
  const bar = active && put(f, 'Tab', 'Active=' + active), h = Math.max(H, Math.ceil(c.height) + (bar ? bar.height + 16 : 24));
  f.resize(W, h);
  if (bar) { bar.resize(W, bar.height); bar.x = 0; bar.y = h - bar.height; }
}
const body = (c, name, gap = 0, top = 0) => box(c, name, 'VERTICAL', { gap, pad: [top, 16, 0, 16], fill: true });
async function titleBar(c, title, buttons) {
  const h = box(c, '머리', 'HORIZONTAL', { cross: 'CENTER', gap: 4, pad: [12, 10, 8, 16], fill: true });
  await text(h, '제목', title, 'Body/Section Title', 'color/text', { fill: true });
  if (buttons) { put(h, 'Button', 'Style=Muted, State=Default', { Label: '오늘' }); touch(h, '추가', 'Plus'); }
}
const PAST = [
  ['C', '가을숲 뮤직 페스티벌', '2026.10.17 토 · 자라섬', '고른 공연 5개'], ['B', '한강 여름 라이브', '2026.08.22 토 · 난지한강공원', '고른 공연 4개'], ['A', '봄 소풍 페스티벌', '2026.05.23 토 · 올림픽공원', '고른 공연 7개'],
  ['B', '노을 페스티벌', '2025.10.18 토 · 난지한강공원', '고른 공연 3개'], ['C', '초록 들판 페스티벌', '2025.05.31 토 · 자라섬', '고른 공연 6개'],
];
const row = (parent, [k, Title, Meta, Count]) => put(parent, 'Row', `Saved=Yes, Pattern=${k}`, { Title, Meta, Count }, true);

async function myScreen(page, name, signedIn) {
  const [f, c] = screen(page, name);
  await titleBar(c, '마이', false);
  if (!signedIn) { const n = body(c, '로그인 안내'); n.paddingBottom = 20; put(n, 'Login', null, {}, true); }
  const a = body(c, '좋아하는 가수', 6);
  put(a, 'Sec', null, { Title: '좋아하는 가수', Action: '추가', 'Show Action': true }, true);
  const w = box(a, '가수 목록', 'HORIZONTAL', { gap: 8, fill: true });
  w.layoutWrap = 'WRAP'; w.counterAxisSpacing = 8;
  for (const n of ['혁오', 'LUCY', '실리카겔', '터치드']) put(w, 'Artist', 'Liked=Yes', { Name: n });
  const s = body(c, '다가오는 공연', 4, 20);
  put(s, 'Sec', null, { Title: '다가오는 공연', 'Show Action': false }, true);
  row(s, ['A', 'COUNTDOWN FANTASY', '2026.12.31 목 · 킨텍스', '고른 공연 3개']);
  const p = body(c, '지난 공연', 4, 20);
  put(p, 'Sec', null, { Title: '지난 공연', Action: '자세히 보기', 'Show Action': true }, true);
  PAST.slice(0, 3).forEach(r => row(p, r));
  finish(f, c, '마이');
}
async function pastScreen(page) {
  const [f, c] = screen(page, '지난 공연');
  const h = box(c, '머리', 'HORIZONTAL', { cross: 'CENTER', gap: 4, pad: [8, 16, 8, 8], fill: true });
  touch(h, '뒤로', 'Back');
  const t = box(h, '제목', 'VERTICAL', { fill: true });
  await text(t, '제목', '지난 공연', 'Body/Pick Name', 'color/text', { fill: true });
  await text(t, '개수', `모두 ${PAST.length}개`, 'Body/Gap', 'color/text-muted', { fill: true });
  for (const y of ['2026', '2025']) {
    const s = body(c, y + '년', 4, y === '2026' ? 0 : 20);
    put(s, 'Sec', null, { Title: y + '년', 'Show Action': false }, true);
    PAST.filter(r => r[2].startsWith(y)).forEach(r => row(s, r));
  }
  finish(f, c, null);
}
// 이름과 개수는 2026년 12월 KOPIS 목록. Figma 는 한글을 아무 데서나 끊어서 줄을 직접 나눈다
const DAYS = { 1: ['부산\n원먼스', 1], 2: ['진주 국제\n재즈'], 4: ['진주국제\n재즈'], 5: ['로드\n페스트7', 1], 6: ['민트\n페스타'], 11: ['부산\n원먼스', 3], 12: ['WeSA'], 13: ['행복은\n페스타', 1], 18: ['히어로 락'], 19: ['NIGHT\nHIKE\nTOURS', 1], 20: ['히어로 락', 1], 25: ['팬텀싱어', 1], 26: ['인제 송년\n트롯', 3], 27: ['썸띵 뉴'], 29: ['STREET\nFORCE'], 30: ['부산\n원먼스'], 31: ['COUNT\nDOWN\nFANTASY', 0, true] };
async function calendarScreen(page, name, selected, events) {
  const [f, c] = screen(page, name);
  await titleBar(c, '페스티벌 캘린더', true);
  const m = box(c, '달 이동', 'HORIZONTAL', { main: 'SPACE_BETWEEN', cross: 'CENTER', pad: [0, 16, 4, 16], fill: true });
  touch(m, '이전 달', 'Back'); await text(m, '달', '2026.12', 'Display/Title Mobile', 'color/text'); touch(m, '다음 달', 'Next');
  const w = box(c, '요일', 'HORIZONTAL', { pad: [0, 4, 4, 4], fill: true });
  for (const d of '일월화수목금토') await text(w, d, d, 'Body/Tab', d === '일' ? 'color/holiday' : d === '토' ? 'color/saturday' : 'color/text-muted', { fill: true, center: true });
  const g = box(c, '날짜', 'VERTICAL', { gap: 2, pad: [0, 4, 4, 4], fill: true });
  const cells = [29, 30]; for (let d = 1; d <= 31; d++) cells.push(d); cells.push(1, 2);
  for (let r = 0; r < 5; r++) {
    const line = box(g, r + 1 + '주', 'HORIZONTAL', { fill: true });
    for (let k = 0; k < 7; k++) {
      const i = r * 7 + k, d = cells[i], out = i < 2 || i > 32, e = out ? undefined : DAYS[d];
      const state = out ? 'Outside' : d === selected ? 'Selected' : d === 27 ? 'Today' : 'Default';
      const cell = put(line, 'Cell', `State=${state}, Timetable=${e && e[2] ? 'Yes' : 'No'}`, { Day: String(d), 'Show Name': !!e, Name: e ? e[0] : ' ', 'Show More': !!(e && e[1]), More: '+' + (e && e[1] || 0), Liked: !!(e && e[2]) }, true);
      const red = k === 0 || (!out && d === 25), day = cell.findOne(n => n.type === 'TEXT' && n.name === 'Day');   // 12월 25일은 성탄절
      if (red || k === 6) day.fills = [paint(red ? 'color/holiday' : 'color/saturday')];
    }
  }
  const s = body(c, '고른 날짜의 공연', 8, 4);
  const h = box(s, '날짜와 표시', 'HORIZONTAL', { cross: 'CENTER', gap: 10, pad: [6, 0, 6, 0], fill: true });
  await text(h, '날짜', `12월 ${selected}일 ${'일월화수목금토'[(selected + 1) % 7]}요일`, 'Body/Section Title', 'color/text', { fill: true });
  const l = box(h, '좋아하는 가수 표시', 'HORIZONTAL', { cross: 'CENTER', gap: 4 });
  icon(l, 'Heart', 'color/pick', 13, true); await text(l, '글자', '좋아하는 가수', 'Body/Gap', 'color/text');
  for (const [has, props] of events) put(s, 'Event', 'Timetable=' + has, props, true);
  finish(f, c, '캘린더');
  const src = await text(f, '출처', '공연 정보 출처: (재)예술경영지원센터 공연예술통합전산망(www.kopis.or.kr)', 'Body/Source', 'color/text-muted', { center: true });
  src.textAutoResize = 'HEIGHT'; src.resize(W, src.height); src.x = 0; src.y = f.height - 64 - src.height - 6;
  return f;
}
async function sheetScreen(page) {
  const f = await calendarScreen(page, '캘린더 / 공연 누름 (제목 한 줄)', 11, [['없음', { Title: 'YOUTH CANVAS FESTIVAL', Meta: '홀', Status: '아직 시간표 없음' }]]);
  const d = figma.createRectangle(); d.name = '어둡게'; d.resize(W, f.height); d.fills = [paint('color/bg')]; d.opacity = 0.7; f.appendChild(d);
  const s = box(f, '공연 창', 'VERTICAL', { gap: 6, pad: [0, 16, 20, 16] }); column(s, W);
  s.fills = [paint('color/panel')]; round(s, 'xl', ['topLeftRadius', 'topRightRadius']);
  const e = (await figma.getLocalEffectStylesAsync()).find(x => x.name === 'Elevation/Bottom Bar'); if (e) await s.setEffectStyleIdAsync(e.id);
  const h = put(s, 'Sheet', null, { Title: '부산원먼스페스티벌: 우리동네문화살롱페스타 9th, Letters in Melody', Sub: '12.11 금' }, true); h.paddingLeft = 0; h.paddingRight = 0;
  await text(s, '설명', '아직 시간표가 없습니다. 처음으로 만들어 보세요.', 'Body/Small', 'color/text-muted', { fill: true });
  put(s, 'Button', 'Style=Primary, State=Default', { Label: '이 일정으로 시간표 만들기' }, true).minHeight = 48;
  s.x = 0; s.y = f.height - s.height;
}

// ── 위젯 (ios/Shared/Views.swift 와 같은 크기와 색. 실제 기기 글꼴은 SF Pro·Apple SD Gothic Neo) ──
// <widgets>
const PHONE = [402, 874], WSTAGES = [['STATION STARDUST', '19d9f5'], ['VIVID PLANET 27', 'ff6a2f'], ['WHITEMOON LOUNGE', 'eef1ef'], ['CONTENTS & EVENT', '2ff551']];
/** [스테이지, 이름, 시작 분, 끝 분, 종료 미표기면 1] 카운트다운 판타지 */
const WSHOWS = [[0,"Tokai",930,970],[0,"까치산",990,1030],[0,"나상현씨밴드",1050,1090],[0,"지소쿠리클럽",1110,1150],[0,"Dragon Pony",1170,1220],[0,"극동아시아타이거즈",1240,1290],[0,"터치드",1320,1370],[0,"혁오",1400,1460],[0,"실리카겔",1490,1540],[0,"Lacuna",1560,1600,1],[1,"58D",840,870],[1,"컨파인드 화이트",890,930],[1,"AxMxP",950,990],[1,"캔트비블루",1010,1050],[1,"오월오일",1070,1120],[1,"ONEWE",1140,1190],[1,"Redoor",1220,1270],[1,"FTISLAND",1300,1350],[1,"CNBLUE",1380,1430],[1,"LUCY",1460,1500,1],[2,"FuturePeerClub",1050,1090],[2,"산보",1110,1150],[2,"OYSTERS",1170,1210],[2,"포져군단",1230,1270],[2,"LOW HIGH LOW",1290,1330],[2,"초록불꽃소년단",1350,1400],[2,"THE SOLUTIONS",1430,1480],[2,"KARDI",1500,1550],[2,"LIFERADIO",1570,1610],[2,"IDIOTAPE",1630,1680],[2,"DJ Funkin Cat (Closing Party)",1680,1740],[3,"새·복·받",890,920],[3,"밴드판 컬링 선수권 대회",950,1000],[3,"새·복·받",1050,1080],[3,"헌 신 줄게 새 신 다오",1110,1160],[3,"베개 싸움 챔피언십 (PFC)",1190,1240],[3,"양말의 온도",1260,1300],[3,"새·복·받",1330,1360],[3,"새·복·받",1510,1540]];
const WPICKS = ['Dragon Pony', '터치드', '혁오', '실리카겔'], WNOW = 1445;
const mark = n => { if (n.setPluginData && typeof TAG !== 'undefined') n.setPluginData(TAG, '1'); return n; };
/** 데이터의 색과 가장 가까운 스테이지 변수 */
function stageVar(hex) {
  const want = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), far = n => { const c = Object.values(V[n].valuesByMode)[0]; return c && 'r' in c ? Math.abs(c.r - want[0]) + Math.abs(c.g - want[1]) + Math.abs(c.b - want[2]) : 9; };
  return Object.keys(V).filter(n => /^stage\/\d/.test(n)).sort((a, b) => far(a) - far(b))[0];
}
/** 위젯 글자는 아주 작아서(8~17) 앱의 글자 스타일 대신 크기를 직접 쓴다. w 를 주면 그 폭에서 …로 자른다 */
function wtext(parent, name, s, size, o = {}) {
  const t = figma.createText(); t.name = name; t.fontName = { family: o.font || K, style: o.weight || 'Bold' }; t.fontSize = size; t.characters = s;
  t.lineHeight = { unit: 'PERCENT', value: o.lead || 118 }; t.letterSpacing = { unit: 'PERCENT', value: o.track || -2 }; t.fills = [paint(o.color || 'color/text')];
  parent.appendChild(t);
  if (o.w) { t.textAutoResize = 'NONE'; t.resize(o.w, o.h || size * 1.3); t.textTruncation = 'ENDING'; t.maxLines = o.lines || 1; t.textAlignVertical = 'CENTER'; }
  if (o.align) t.textAlignHorizontal = o.align;
  t.x = o.x || 0; t.y = o.y || 0;
  return t;
}
function wrect(parent, name, x, y, w, h, color, r = 0, alpha = 1) {
  const b = figma.createRectangle(); b.name = name; b.resize(w, h); b.cornerRadius = r; b.fills = [paint(color)]; b.opacity = alpha;   // 변수에 묶은 색은 색의 투명도가 먹지 않아 도형에 준다
  parent.appendChild(b); b.x = x; b.y = y; return b;
}
function wcomponent(page, name, about, w, h) {
  const c = mark(figma.createComponent()); c.name = name; c.description = about; c.resize(w, h); c.fills = []; c.clipsContent = true; page.appendChild(c); return c;
}
/** 잠금화면 네모 위젯 172×76. 상태 네 가지 */
function lockWidget(page, x, y) {
  const make = (state, draw) => { const c = wcomponent(page, 'State=' + state, '', 172, 76); draw(c); return c; };
  const all = [
    make('Now', c => { wtext(c, 'Name', '혁오', 16, { w: 116, h: 21, y: 9 }); wtext(c, 'Until', '~00:20', 13, { w: 52, h: 21, x: 120, y: 9, align: 'RIGHT' }); wrect(c, 'Bar', 0, 33, 172, 5, 'color/text', 3, 0.3); wrect(c, 'Done', 0, 33, 129, 5, 'color/text', 3); wtext(c, 'Next', '다음 00:50 실리카겔', 13, { w: 172, h: 18, y: 43, weight: 'Medium' }); }),
    make('Next', c => { wtext(c, 'When', '다음 19:30', 13, { w: 172, h: 18, y: 8, weight: 'Medium' }); wtext(c, 'Name', 'Dragon Pony', 17, { w: 172, h: 23, y: 27 }); wtext(c, 'Stage', 'HALL 9', 13, { w: 172, h: 18, y: 51, weight: 'Regular' }); }),
    make('Before', c => { wtext(c, 'Title', 'COUNTDOWN FANTASY 2026–2027', 13, { w: 172, h: 18, y: 8, weight: 'Medium' }); wtext(c, 'Name', 'Dragon Pony', 17, { w: 172, h: 23, y: 27 }); wtext(c, 'When', '12. 31. 19:30', 13, { w: 172, h: 18, y: 51, weight: 'Regular' }); }),
    make('Empty', c => { wtext(c, 'Title', 'COUNTDOWN FANTASY 2026–2027', 14, { w: 172, h: 36, y: 10, lines: 2 }); wtext(c, 'Help', '볼 공연을 골라 주세요', 12, { w: 172, h: 17, y: 49, weight: 'Regular' }); })];
  const set = mark(figma.combineAsVariants(all, page)); set.name = 'Widget/Lock'; set.description = '잠금화면 네모 위젯. Now: 지금 공연과 진행 막대, Next: 다음 공연, Before: 행사 전, Empty: 고른 공연 없음. 실제 잠금화면에서는 iOS 가 한 가지 색으로 바꾼다';
  all.forEach((c, i) => { c.x = 20 + i * 192; c.y = 20; }); set.resize(20 + 4 * 192, 116); set.fills = [paint('color/bg')]; set.x = x; set.y = y;
  return set;
}
const whm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/** 칸 안의 이름과 시간. 낮은 칸(30분 공연)은 한 줄에 나란히 */
function slotText(f, name, s, e, open, col, sh, color) {
  const time = whm(s) + '–' + (open ? '' : whm(e)), fit = name.length > 20 ? 5.2 : name.length > 14 ? 6.2 : name.length > 11 ? 7.4 : /^[가-힣]{9,}$/.test(name) ? 7.8 : 9;
  if (sh < 13) { wtext(f, '이름', name, 8, { w: col - 42, h: sh, x: 4, track: -4, color }); wtext(f, '시간', time, 6.2, { font: C, w: 36, h: sh, x: col - 38, align: 'RIGHT', track: -2, color }); return; }
  const big = Math.min(fit, sh * 0.5), small = Math.min(7.2, Math.max(6, sh * 0.4)), y = (sh - big * 1.05 - small) / 2;
  wtext(f, '이름', name, big, { w: col - 6, h: big * 1.15, x: 4, y, lead: 105, track: -4, color }); wtext(f, '시간', time, small, { font: C, w: col - 6, h: small, x: 4, y: y + big * 1.05, lead: 100, track: -2, color });
}
/** 잠금화면 네모 위젯: 지금 막대를 왼쪽에 고정하고 앞으로 85분 (ios/Shared/Strip.swift) */
function stagesWidget(page, x, y) {
  const W = 172, H = 76, rail = 12, x0 = 15, span = 85, gap = 2, h = (H - gap * 2) / 3, em = s => [...s].reduce((n, ch) => n + (/[가-힣]/.test(ch) ? 0.92 : ch === ' ' ? 0.25 : /[()·]/.test(ch) ? 0.4 : 0.66), 0);
  const all = [['Now', 1445], ['Evening', 1205], ['Start', 1405], ['Late', 1590]].map(([state, m]) => {
    const c = wcomponent(page, 'State=' + state, '', W, H), at = v => x0 + (v - m) / span * (W - x0);
    // 고른 공연, 진행 중, 곧 시작하는 순서로 세 스테이지
    const rows = WSTAGES.map(([name], i) => { const mine = WSHOWS.filter(s => s[0] === i), live = mine.filter(s => s[2] <= m && m < s[3]).pop(), s = live || mine.find(v => v[2] > m); return { i, name, s, live: !!live, rank: s ? (WPICKS.includes(s[1]) ? 0 : 20000) + (live ? 0 : 10000) + s[2] : 99999 }; });
    const keep = [...rows].sort((a, b) => a.rank - b.rank).slice(0, 3), list = rows.filter(r => keep.includes(r));
    list.forEach((r, n) => {
      const top = n * (h + gap), near = WSHOWS.filter(s => s[0] === r.i && s[3] > m && s[2] < m + span - 4);
      wtext(c, '스테이지', r.name[0], 9.5, { w: rail, h, x: 0, y: top, align: 'CENTER' }).opacity = r.live ? 1 : 0.7;
      near.forEach(([, name, s, e, open], j) => {
        const live = s <= m, on = WPICKS.includes(name), cut = e > m + span, left = live ? x0 : at(s), w = Math.max(3, Math.min(W, at(e)) - left - 1), limit = live ? (near[j + 1] ? at(near[j + 1][2]) - 2 : W) - left : w, room = Math.max(w, limit);
        const time = live ? (open ? whm(s) + '–' : '~' + whm(e)) : w < 62 ? whm(s) : whm(s) + '–' + (open ? '' : whm(e)), tick = on ? 11 : 0, tw = room - 7, size = Math.max(8, Math.min(11.5, (tw - tick) / em(name))), need = Math.min(room, Math.max(tick + em(name) * size, time.length * 5.2) + 8);
        const f = figma.createFrame(); f.name = name; f.resize(room, h); f.fills = []; f.clipsContent = true; c.appendChild(f); f.x = left; f.y = top;
        const plate = (label, pw, alpha) => { const b = wrect(f, label, 0, 0, pw, h, 'color/text', 0, alpha); b.topLeftRadius = b.bottomLeftRadius = live ? 0 : 5; b.topRightRadius = b.bottomRightRadius = cut || (on && label === '남은 시간' && need > w) ? 0 : 5; };
        if (on && need > w) plate('글자 자리', need, 0.66);
        plate('남은 시간', w, on ? 1 : live ? 0.3 : 0.17);
        const ink = on ? 'color/on-color' : 'color/text', soft = on || live ? 1 : 0.85;
        if (room < 36) { wtext(f, '시간', time, 9, { w: room - 4, h, x: 4, color: ink }).opacity = soft; return; }
        if (on) checkIcon(f, 4, 3.5, 9, ink);
        wtext(f, '이름', name, size, { w: tw - tick + 2, h: 14, x: 4 + tick, y: 1, lead: 110, track: -4, color: ink }).opacity = soft;
        wtext(f, '시간', time, 9, { w: tw, h: 10, x: 4, y: 14, lead: 105, weight: 'Medium', color: ink }).opacity = soft;
      });
      if (!near.length) wtext(c, '다음', r.s ? whm(r.s[2]) + ' ' + r.s[1] : '끝', 10.5, { w: W - x0 - 4, h, x: x0 + 4, y: top, weight: 'Medium' }).opacity = 0.6;
    });
    wrect(c, '지금 막대', rail, 0, 2.4, H, 'color/text', 1.2);
    return c;
  });
  const set = mark(figma.combineAsVariants(all, page)); set.name = 'Widget/Lock Strip'; set.description = '잠금화면 네모 위젯. 왼쪽 막대가 지금, 오른쪽으로 85분. 스테이지는 고른 공연, 진행 중, 곧 시작하는 순서로 세 개. 진행 중이면 ~끝 시간, 아니면 시작 시간. 옅은 바탕은 글자 자리이고 진한 바탕이 실제로 남은 시간. 실제 잠금화면에서는 iOS 가 한 가지 색으로 바꾼다';
  all.forEach((c, i) => { c.x = 20 + i * 192; c.y = 20; }); set.resize(20 + 4 * 192, 116); set.fills = [paint('color/bg')]; set.x = x; set.y = y;
  return set;
}
/** 홈 화면 큰 위젯 364×382: 전체 시간표와 지금 시각 */
function boardWidget(page, x, y) {
  const w = 364, h = 382, edge = 12, axis = 24, head = 16, gap = 2, a = 14 * 60, b = 29 * 60, iw = w - edge * 2, col = (iw - axis - gap * 3) / 4, tall = h - edge * 2 - head - 4, at = m => edge + head + (m - a) / (b - a) * tall, left = i => edge + axis + i * (col + gap);
  const c = wcomponent(page, 'Widget/Board', '홈 화면 큰 위젯. 고른 공연은 스테이지 색 + 흰 테두리, 끝난 공연은 어둡게, 분홍 막대는 지금 시각(5분마다)', w, h); c.fills = [paint('color/bg')]; c.cornerRadius = 24; c.x = x; c.y = y;
  for (let m = a; m <= b; m += 60) { wrect(c, '시간 선', edge + axis, at(m), iw - axis, 0.5, 'color/line-half'); wtext(c, '시각', String(m / 60 % 24).padStart(2, '0'), 9, { font: C, w: axis - 4, h: 10, x: edge, y: at(m) - 5, align: 'RIGHT', color: m === 1440 ? 'color/text' : 'color/text-muted', track: 0 }); }
  WSTAGES.forEach(([name, hex], i) => { wtext(c, '스테이지', name, 7.5, { font: C, w: col, h: 9, x: left(i), y: edge - 1, align: 'CENTER', track: -1 }); wrect(c, '스테이지 색', left(i) + col / 2 - 8, edge + 9, 16, 2, stageVar(hex), 1); });
  wrect(c, '지금 선', edge, at(WNOW) - 0.75, iw, 1.5, 'color/pick', 0, 0.75);
  for (const [i, name, s, e, open] of WSHOWS) {
    const on = WPICKS.includes(name), past = WNOW >= e, sh = Math.max(6, at(e) - at(s) - 1), color = stageVar(WSTAGES[i][1]), f = figma.createFrame();
    f.name = name; f.resize(col, sh); f.cornerRadius = 2.5; f.clipsContent = true; c.appendChild(f); f.x = left(i); f.y = at(s) + 0.5;
    f.fills = [paint('color/bg')]; wrect(f, '바탕', 0, 0, col, sh, on ? color : V['stage-tint/1'] ? 'stage-tint/1' : 'color/panel', 0, past ? (on ? 0.22 : 0.6) : 1);
    if (on) { f.strokes = [paint(past ? color : 'color/text')]; f.strokeWeight = past ? 0.6 : 1; f.strokeAlign = 'OUTSIDE'; } else wrect(f, '스테이지 색', 0, 0, 2, sh, color, 0, past ? 0.5 : 1);
    if (WNOW >= s && !past) wrect(f, '지금 선', 0, at(WNOW) - at(s) - 1.25, col, 1.5, 'color/pick', 0, 0.75);   // 막대가 글자를 덮지 않게 칸 바탕과 글자 사이에
    slotText(f, name, s, e, open, col, sh, past ? 'color/text-muted' : on ? 'color/on-color' : 'color/text');
  }
  wrect(c, '지금 바탕', edge, at(WNOW) - 6, axis - 1, 12, 'color/pick', 2); wtext(c, '지금', '00:05', 7.5, { font: C, w: axis - 1, h: 12, x: edge, y: at(WNOW) - 6, align: 'CENTER', color: 'color/on-color', track: -2 });
  return c;
}
function phone(page, name, x, y) { const f = mark(figma.createFrame()); f.name = '402 / ' + name; f.resize(PHONE[0], PHONE[1]); f.fills = [paint('color/bg')]; f.cornerRadius = 48; f.clipsContent = true; page.appendChild(f); f.x = x; f.y = y; return f; }
const WHALLS = ['HALL 9', 'HALL 8', 'HALL 7', 'HALL 7'];
/** 보조 단추·칩의 면 색. 없으면 만든다 (코드의 --raise) */
async function raiseVar() {
  if (V['color/raise']) return;
  const set = await figma.variables.getVariableCollectionByIdAsync(V['color/panel'].variableCollectionId), v = figma.variables.createVariable('color/raise', set, 'COLOR');
  v.scopes = ['FRAME_FILL', 'SHAPE_FILL']; v.setVariableCodeSyntax('WEB', 'var(--raise)');
  for (const m of set.modes) v.setValueForMode(m.modeId, { r: 0x23 / 255, g: 0x2a / 255, b: 0x27 / 255 });
  V['color/raise'] = v;
}
function checkIcon(parent, x, y, size, color) {
  const v = figma.createNodeFromSvg('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 13l5 5L20 6" stroke="#fff" stroke-width="4.5"/></svg>');
  v.name = '고름'; v.resize(size, size); v.fills = []; parent.appendChild(v); v.x = x; v.y = y;
  for (const p of v.findAllWithCriteria({ types: ['VECTOR'] })) p.strokes = [paint(color)];
}
/** 공연 한 칸. o: on 고름, past 끝남, live 지금 막대 자리(0~1), across 가로줄, cutA·cutB 시간이 잘린 쪽 */
function piece(parent, name, time, stage, w, h, o = {}) {
  const f = figma.createFrame(), ink = o.past ? 'color/text-muted' : o.on ? 'color/on-color' : 'color/text', slot = V['stage-tint/1'] ? 'stage-tint/1' : 'color/panel';
  f.name = name; f.resize(w, h); f.clipsContent = true; f.fills = [paint('color/bg')]; parent.appendChild(f);
  const a = o.cutA ? 0 : 5, b = o.cutB ? 0 : 5; f.topLeftRadius = a; f.bottomRightRadius = b; f.topRightRadius = o.across ? b : a; f.bottomLeftRadius = o.across ? a : b;
  wrect(f, '바탕', 0, 0, w, h, o.on ? stage : slot, 0, o.past ? (o.on ? 0.24 : 0.55) : 1);
  if (o.on) { f.strokes = [paint(o.past ? stage : 'color/text')]; f.strokeWeight = 1.5; f.strokeAlign = 'INSIDE'; } else wrect(f, '스테이지 색', 0, 0, 3, h, stage, 0, o.past ? 0.5 : 1);
  const full = o.across ? w : h, cut = o.live ? o.live * full : 0, after = full - cut > cut, from = o.live && after ? cut + 1 : 0, room = o.live ? Math.max(cut, full - cut) - 1 : full;
  if (o.live) { if (o.across) wrect(f, '지금 선', cut - 1, 0, 2, h, 'color/pick'); else wrect(f, '지금 선', 0, cut - 1, w, 2, 'color/pick'); }
  const tw = (o.across ? room : w) - 8, th = o.across ? h : room, x0 = (o.across ? from : 0) + (o.on ? 5 : 7), y0 = o.across ? 0 : from, tick = o.on ? 12 : 0;
  if (th < 12 || tw < 22) return f;
  const em = [...name].reduce((n, ch) => n + (/[가-힣]/.test(ch) ? 0.92 : ch === ' ' ? 0.25 : 0.64), 0), fit = name.length > 11 ? 11.5 : 13, size = !o.across && th >= 50 ? fit : Math.max(9.5, Math.min(fit, (tw - tick) / em)), units = em * size, two = !o.across && th >= 50 && units > tw - tick, line = Math.round(size * 1.2), nh = two ? line * 2 : line, hasTime = th >= 27 && tw >= 52, all = nh + (hasTime ? 13 : 0), y = o.across || th < 20 ? y0 + (th - all) / 2 : y0 + 4;
  if (o.on) checkIcon(f, x0, y + line / 2 - 5, 10, ink);
  wtext(f, '이름', name, size, { w: tw - tick, h: nh, x: x0 + tick, y, lines: two ? 2 : 1, lead: 120, track: -4, color: ink });
  if (hasTime) wtext(f, '시간', time, 11, { font: C, w: tw, h: 13, x: x0, y: y + nh, lead: 110, track: -5, color: ink });
  return f;
}
function nowChip(parent, x, y) { wrect(parent, '지금 바탕', x, y, 32, 15, 'color/pick', 4); wtext(parent, '지금', '00:05', 11, { font: C, w: 32, h: 15, x, y, align: 'CENTER', color: 'color/on-color', track: -4 }); }
const seenIn = (s, e, a, b) => (Math.max(s, a) < Math.min(e, b) ? [Math.max(s, a), Math.min(e, b)] : null);
/** 지금 시간대, 큰 크기: 3시간을 세로로 (ios/Shared/Window.swift columns) */
function windowWidget(page, x, y) {
  const w = 364, h = 382, edge = 12, axis = 34, head = 33, gap = 3, a = 1410, b = 1590, col = (w - edge * 2 - axis - gap * 3) / 4, tall = h - edge * 2 - head, at = m => edge + head + (m - a) / (b - a) * tall, left = i => edge + axis + i * (col + gap);
  const c = wcomponent(page, 'Widget/Window', '홈 화면 큰 위젯. 지금 앞뒤 3시간만 크게. 30분 단위로 넘어간다. 시간이 잘린 쪽은 모서리를 세운다', w, h); c.fills = [paint('color/bg')]; c.cornerRadius = 24; c.x = x; c.y = y;
  WSTAGES.forEach(([name, hex], i) => { wtext(c, '스테이지', name, 7.6, { font: C, w: col + 1, h: 12, x: left(i), y: edge, track: -5 }); wtext(c, '홀', WHALLS[i], 11, { font: C, w: col, h: 13, x: left(i), y: edge + 12, track: -3, color: 'color/text-muted' }); wrect(c, '스테이지 색', left(i), edge + 27, col, 2, stageVar(hex), 1); });
  for (let m = a; m < b; m += 30) { wrect(c, '시간 선', edge + axis, at(m), w - edge * 2 - axis, 1, 'color/line-half', 0, m % 60 ? 0.55 : 1); if (m % 60 === 0 && Math.abs(m - WNOW) > 7) wtext(c, '시각', whm(m), 11, { font: C, w: axis - 4, h: 14, x: edge, y: at(m) - 7, track: -4, color: 'color/text-muted' }); }
  wrect(c, '지금 선', edge + axis - 4, at(WNOW) - 1, w - edge * 2 - axis + 4, 2, 'color/pick');
  for (const [i, name, s, e, open] of WSHOWS) { const r = seenIn(s, e, a, b); if (!r) continue; const f = piece(c, name, whm(s) + '–' + (open ? '' : whm(e)), stageVar(WSTAGES[i][1]), col, Math.max(6, at(r[1]) - at(r[0]) - 2), { on: WPICKS.includes(name), past: WNOW >= e, live: WNOW > s && WNOW < e ? (WNOW - r[0]) / (r[1] - r[0]) : 0, cutA: s < a, cutB: e > b }); f.x = left(i); f.y = at(r[0]) + 1; }
  nowChip(c, edge, at(WNOW) - 7.5);
  return c;
}
/** 지금 시간대, 중간 크기: 스테이지가 가로줄, 2시간 (rows) */
function stripWidget(page, x, y) {
  const w = 364, h = 170, edge = 12, side = 50, head = 17, gap = 3, a = 1410, b = 1530, high = (h - edge * 2 - head - gap * 3) / 4, wide = w - edge * 2 - side, at = m => edge + side + (m - a) / (b - a) * wide, top = i => edge + head + i * (high + gap);
  const c = wcomponent(page, 'Widget/Strip', '홈 화면 중간 위젯. 지금 앞뒤 2시간. 스테이지가 가로줄, 시간이 왼쪽에서 오른쪽', w, h); c.fills = [paint('color/bg')]; c.cornerRadius = 24; c.x = x; c.y = y;
  for (let m = a; m < b; m += 30) { wrect(c, '시간 선', at(m), edge + head, 1, h - edge * 2 - head, 'color/line-half', 0, m % 60 ? 0.55 : 1); if (Math.abs(m - WNOW) > 13) wtext(c, '시각', whm(m), 11, { font: C, w: 34, h: 14, x: at(m), y: edge, track: -4, color: 'color/text-muted' }); }
  wrect(c, '지금 선', at(WNOW) - 1, edge + head - 3, 2, h - edge * 2 - head + 3, 'color/pick');
  WSTAGES.forEach(([name], i) => wtext(c, '스테이지', name.split(' ')[0], 8, { font: C, w: side - 2, h: high, x: edge, y: top(i), track: -5 }));
  for (const [i, name, s, e, open] of WSHOWS) { const r = seenIn(s, e, a, b); if (!r) continue; const f = piece(c, name, whm(s) + '–' + (open ? '' : whm(e)), stageVar(WSTAGES[i][1]), Math.max(6, at(r[1]) - at(r[0]) - 2), high, { across: true, on: WPICKS.includes(name), past: WNOW >= e, live: WNOW > s && WNOW < e ? (WNOW - r[0]) / (r[1] - r[0]) : 0, cutA: s < a, cutB: e > b }); f.x = at(r[0]) + 1; f.y = top(i); }
  nowChip(c, at(WNOW) - 16, edge);
  return c;
}
/** 앱 컴포넌트의 상태표: 공연 칸, 내 타임테이블 카드, 보조 단추와 칩 */
function stateSheets(page, x, y) {
  const blue = stageVar(WSTAGES[0][1]), set = (name, about, all, cols, gw, gh) => { const s = mark(figma.combineAsVariants(all, page)); s.name = name; s.description = about; all.forEach((c, i) => { c.x = 20 + (i % cols) * gw; c.y = 20 + Math.floor(i / cols) * gh; }); s.resize(20 + cols * gw, 20 + Math.ceil(all.length / cols) * gh); s.fills = [paint('color/bg')]; return s; };
  const slot = set('State/Slot', '시간표의 공연 칸. 무채색 + 왼쪽 스테이지 색 = 안 고름, 스테이지 색 + 흰 테두리 + ✓ = 고름. 끝난 공연은 어둡게. 지금 막대는 글자를 지나지 않는다 (Grid.tsx .slot .live .past)',
    [['Default', {}], ['Picked', { on: true }], ['Live', { live: 0.3 }], ['Live Picked', { on: true, live: 0.3 }], ['Past', { past: true }], ['Past Picked', { on: true, past: true }]].map(([k, o]) => { const c = wcomponent(page, 'State=' + k, '', 88, 72); piece(c, '터치드', '22:00–22:50', blue, 88, 72, o); return c; }), 6, 108, 92);
  slot.x = x; slot.y = y;
  const cards = ['Default', 'Live', 'Past'].map((k, n) => {
    const c = wcomponent(page, 'State=' + k, '', 358, 60), live = n === 1, past = n === 2, ink = past ? 'color/text-muted' : live ? 'color/on-color' : 'color/text', soft = live ? 'color/on-color' : 'color/text-muted';
    wtext(c, 'Start', '23:20', 18, { font: C, w: 52, h: 20, x: 0, y: 11, align: 'RIGHT', color: past ? 'color/text-muted' : 'color/text', track: 0 }); wtext(c, 'End', '00:20', 12, { font: C, w: 52, h: 15, x: 0, y: 32, align: 'RIGHT', color: 'color/text-muted', track: 0 });
    const f = figma.createFrame(); f.name = '카드'; f.resize(292, 60); f.cornerRadius = 10; f.clipsContent = true; f.fills = [paint(live ? blue : past ? (V['stage-tint/1'] ? 'stage-tint/1' : 'color/panel') : 'color/raise')]; c.appendChild(f); f.x = 66; f.y = 0;
    if (live) { f.strokes = [paint('color/text')]; f.strokeWeight = 1.5; f.strokeAlign = 'INSIDE'; } else wrect(f, '스테이지 색', 0, 0, 5, 60, blue, 0, past ? 0.5 : 1);
    wtext(f, 'Name', '혁오', 16, { w: 220, h: 21, x: 18, y: 10, color: ink, track: 0 }); wtext(f, 'Stage', 'STATION STARDUST · HALL 9', 12, { w: 220, h: 17, x: 18, y: 32, weight: 'Medium', color: soft, track: 0 });
    return c;
  });
  const card = set('State/Pick Card', '내 타임테이블의 카드. 지금 공연만 스테이지 색으로 채운다 (MyPicks.tsx .pick .live .past)', cards, 1, 378, 76); card.x = x; card.y = y + 152;
  const ctl = [['Button', 0], ['Button Pressed', 0], ['Chip', 1], ['Chip On', 1]].map(([k, chip], i) => {
    const c = wcomponent(page, 'State=' + k, '', 120, 40), down = i === 1, on = i === 3, f = figma.createFrame(), s = down ? 0.96 : 1;
    f.name = '면'; f.resize(120 * s, 40 * s); f.cornerRadius = chip ? 20 : 6; f.fills = [paint(on ? 'color/text' : 'color/raise')]; c.appendChild(f); f.x = (120 - 120 * s) / 2; f.y = (40 - 40 * s) / 2;
    wtext(f, 'Label', chip ? (on ? '많이 공유된' : '최근 추가') : '링크 복사', 14 * s, { w: 120 * s, h: 40 * s, align: 'CENTER', weight: on ? 'Bold' : 'Medium', color: on ? 'color/on-color' : 'color/text', track: 0 }); return c;
  });
  const controls = set('State/Control', '보조 단추와 칩. 테두리 대신 면(--raise). 누르면 0.12초 동안 96%로 작아진다 (style.css .btn .chip)', ctl, 4, 140, 60); controls.x = x + 418; controls.y = y + 152;
  return [slot, card, controls];
}
/** 새 위젯이 놓인 모습과 내 타임테이블 화면 */
function newScreens(screens, big, strip, card, sx, sy) {
  const h = phone(screens, '위젯 · 지금 시간대', sx, sy); h.fills = [paint('color/line-half')]; wtext(h, '시각', '00:05', 17, { w: 60, h: 24, x: 48, y: 20 });
  for (const [c, y] of [[big, 74], [strip, 492]]) { const i = c.createInstance(); h.appendChild(i); i.x = 19; i.y = y; wtext(h, '위젯 이름', 'FESTI', 12, { w: 364, h: 16, x: 19, y: y + c.height + 6, align: 'CENTER', weight: 'Medium' }); }
  wrect(h, '독', 12, 762, 378, 96, 'color/line', 32, 0.6);
  const p = mark(figma.createFrame()); p.name = '390 / 내 타임테이블 · 지금'; p.resize(390, 440); p.fills = [paint('color/panel')]; p.topLeftRadius = p.topRightRadius = 14; p.clipsContent = true; screens.appendChild(p); p.x = sx + PHONE[0] + 80; p.y = sy;
  wrect(p, '손잡이', 177, 8, 36, 4, 'color/line', 2); wtext(p, '제목', '내 타임테이블', 18, { w: 120, h: 24, x: 16, y: 22, track: 0 }); wtext(p, '개수', '4개', 14, { w: 80, h: 20, x: 142, y: 25, weight: 'Regular', color: 'color/text-muted', track: 0 });
  [['19:30', '20:20', 'Dragon Pony', 'Past', '여유 100분'], ['22:00', '22:50', '터치드', 'Past', '여유 30분'], ['23:20', '00:20', '혁오', 'Live', '여유 30분'], ['00:50', '01:40', '실리카겔', 'Default', '']].forEach(([s, e, name, k, gap], n) => {
    const i = card.children.find(c => c.name === 'State=' + k).createInstance(); p.appendChild(i); i.x = 16; i.y = 62 + n * 94;
    const put = (q, v) => { const t = i.findAllWithCriteria({ types: ['TEXT'] }).find(t => t.name === q); if (t) t.characters = v; }; put('Start', s); put('End', e); put('Name', name);
    if (gap) { wrect(p, '사이', 41, 62 + n * 94 + 67, 2, 20, 'color/line'); wtext(p, '여유', gap, 13, { w: 200, h: 18, x: 82, y: 62 + n * 94 + 68, weight: 'Regular', color: 'color/text-muted', track: 0 }); }
  });
  return [h, p];
}
/** 위젯 부품과 상태표, 놓인 모습을 그린다 */
function widgets(parts, screens, px, py, sx, sy) {
  const lock = lockWidget(parts, px, py), board = boardWidget(parts, px, py + 156), stages = stagesWidget(parts, px + 868, py);
  const l = phone(screens, '위젯 · 잠금화면', sx, sy);
  wtext(l, '한 줄 위젯', '00:50 실리카겔', 17, { w: 300, h: 24, x: 51, y: 72, align: 'CENTER', weight: 'Medium' });
  wtext(l, '시계', '00:05', 96, { w: 340, h: 112, x: 31, y: 96, align: 'CENTER', track: -2 });
  const li = lock.children.find(n => n.name === 'State=Now').createInstance(); l.appendChild(li); li.x = 209; li.y = 232;   // 네모 위젯은 나란히 두 개까지 들어간다
  const si = stages.children.find(n => n.name === 'State=Now').createInstance(); l.appendChild(si); si.x = 21; si.y = 232;
  for (const x of [46, 306]) wrect(l, '아래 단추', x, 774, 50, 50, 'color/line-half', 25);
  wrect(l, '홈 막대', 132, 860, 138, 5, 'color/text', 3);
  const h = phone(screens, '위젯 · 홈 화면', sx + PHONE[0] + 80, sy); h.fills = [paint('color/line-half')];
  wtext(h, '시각', '00:05', 17, { w: 60, h: 24, x: 48, y: 20 });
  const bi = board.createInstance(); h.appendChild(bi); bi.x = 19; bi.y = 74;
  wtext(h, '위젯 이름', 'FESTI', 12, { w: 364, h: 16, x: 19, y: 462, align: 'CENTER', weight: 'Medium' });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) wrect(h, '앱 자리', 31 + i * 93, 498 + r * 98, 62, 62, 'color/line', 15);
  wrect(h, '독', 12, 762, 378, 96, 'color/line', 32, 0.6);
  const big = windowWidget(parts, px + 404, py + 156), strip = stripWidget(parts, px + 808, py + 156), states = stateSheets(parts, px, py + 598);
  return [lock, board, l, h, stages, big, strip, ...states, ...newScreens(screens, big, strip, states[1], sx + (PHONE[0] + 80) * 2, sy)];
}
// </widgets>

async function main() {
  step = '파일 확인';
  const parts = pageNamed('컴포넌트'), screens = pageNamed('화면'), vars = await figma.variables.getLocalVariablesAsync();
  for (const v of vars) { V[v.name] = v; byId[v.id] = v.name; }
  if (!parts || !screens || !V['color/action'] || !V['color/text-muted'] || !V['radius/lg']) throw new Error('FESTI 디자인 파일에서 실행해 주세요. (페이지 "2 컴포넌트", "3 화면" 이 있는 파일)');
  await figma.saveVersionHistoryAsync('FESTI 디자인 맞추기 실행 전');
  step = '글꼴 불러오기'; await Promise.all(FONTS.map(([family, style]) => figma.loadFontAsync({ family, style })));
  step = '페이지 불러오기'; await parts.loadAsync(); await figma.setCurrentPageAsync(screens);
  for (const k of Object.keys(PARTS)) {
    const [id, name] = PARTS[k], n = await figma.getNodeByIdAsync(id);
    N[k] = n && n.name === name ? n : parts.children.find(c => c.name === name);
    if (!N[k]) throw new Error('컴포넌트를 찾지 못했습니다: ' + name);
  }
  step = '글자 스타일';
  for (const s of await figma.getLocalTextStylesAsync()) TS[s.name] = s;
  for (const [n, style] of [['Body/Day Name', 'Medium'], ['Body/Day Name Bold', 'Bold']]) if (!TS[n]) {
    const s = figma.createTextStyle(); s.name = n; s.fontName = { family: K, style }; TS[n] = s;
  }
  for (const [n, size] of [['Body/Day Name', 12], ['Body/Day Name Bold', 12], ['Body/Source', 10.5], ['Display/Day Number', 12]]) {
    if (!TS[n]) { TS[n] = figma.createTextStyle(); TS[n].name = n; TS[n].fontName = n.startsWith('Display') ? { family: C, style: 'Bold' } : { family: K, style: 'Regular' }; }
    TS[n].fontSize = size; TS[n].lineHeight = { unit: 'PERCENT', value: 118 }; TS[n].letterSpacing = { unit: 'PERCENT', value: n.startsWith('Display') ? 0 : n === 'Body/Source' ? -3 : -5 };
  }
  step = '전에 만든 것 지우기';
  for (const p of [screens, parts]) for (const n of [...p.children]) if (n.getPluginData(TAG) || /^(Widget|State)\/|^402 \/ 위젯|내 타임테이블 · 지금$/.test(n.name)) n.remove();   // 위젯은 직접 연결로도 그려서 이름으로도 찾는다
  step = '글자색'; CO = await figma.variables.getVariableCollectionByIdAsync(V['color/text'].variableCollectionId); dayColors(); contrast(); calmVariables(); let changed = calm(parts); changed += calm(screens);
  step = '여백'; spacing(); await likedLine();
  step = '캘린더 칸'; N.Cell = await calendarCell(parts);
  step = '로고'; logos(parts, N.Cell.x, N.Cell.y + N.Cell.height + 60);
  step = '로그인 안내'; N.Login = await loginNote(parts, N.Cell.x, N.Cell.y + N.Cell.height + 260);
  Y = Math.max(0, ...screens.children.map(n => n.y + n.height)) + 280;
  const label = figma.createText(); await label.setTextStyleIdAsync(TS['Body/Section Title'].id);
  label.characters = '지금 앱 (390px)'; label.fills = [paint('color/text')]; screens.appendChild(label); label.x = X; label.y = Y - 80; label.setPluginData(TAG, '1');
  step = '마이 화면'; await myScreen(screens, '마이 (로그인 전)', false); await myScreen(screens, '마이 (지난 공연 3개)', true);
  step = '지난 공연 화면'; await pastScreen(screens);
  step = '캘린더 화면'; await calendarScreen(screens, '캘린더', 31, [['있음', { Title: 'COUNTDOWN FANTASY 2026–2027', Meta: '킨텍스', Status: '시간표 1개', 'Show Liked': true, Liked: '좋아하는 혁오, LUCY가 나와요' }]]);
  step = '공연 창 화면'; await sheetScreen(screens);
  step = '위젯'; await raiseVar(); widgets(parts, screens, N.Cell.x, Math.max(0, ...parts.children.map(n => n.y + n.height)) + 80, X, Y);
  const made = screens.children.filter(n => n.type === 'FRAME' && n.getPluginData(TAG));
  figma.currentPage.selection = made; figma.viewport.scrollAndZoomIntoView(made);
  return `끝났습니다. 새 화면 ${made.length}개를 그리고 글자색 ${changed}곳을 바꿨습니다.`;
}
main().then(m => figma.closePlugin(m), e => { console.error(step, e); figma.closePlugin(`멈춘 곳: ${step} — ${e && e.message || e}`); });
