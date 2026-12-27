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
let step = '시작', V = {}, TS = {}, N = {}, byId = {};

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
  if (Object.keys(N.Event.componentPropertyDefinitions).some(k => k.startsWith('Show Liked'))) return;
  const show = N.Event.addComponentProperty('Show Liked', 'BOOLEAN', false), words = N.Event.addComponentProperty('Liked', 'TEXT', '좋아하는 혁오가 나와요');
  for (const c of variants(N.Event)) {
    const info = c.findOne(n => n.name === 'Info'), b = box(info, 'Liked', 'HORIZONTAL', { gap: 5, cross: 'CENTER' });
    info.insertChild(1, b);
    icon(b, 'Heart', 'color/pick', 13, true);
    const t = await text(b, 'Liked', '좋아하는 혁오가 나와요', 'Body/Gap Bold', 'color/text');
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
    c.itemSpacing = 2; c.counterAxisAlignItems = 'CENTER'; c.clipsContent = true;
    pad(c, 7, 4, 5, 4); fixed(c, 53, 55); round(c, 'lg');
    if (state === 'Selected') { c.fills = [paint('color/panel')]; c.strokes = [paint('color/pick')]; c.strokeWeight = 1.5; }
    if (state === 'Popular') { c.strokes = [paint('color/action')]; c.strokeWeight = 1; }
    if (state === 'Outside') c.opacity = 0.35;
    const day = await text(c, 'Day', '16', 'Display/Day', 'color/text');
    if (state === 'Today') { const u = figma.createRectangle(); u.name = '오늘 밑줄'; u.fills = [paint('color/action')]; c.appendChild(u); u.layoutPositioning = 'ABSOLUTE'; u.resize(16, 1.5); u.x = 18.5; u.y = 22.5; }
    const name = await text(c, 'Name', '히어로 락', has === 'Yes' ? 'Body/Day Name Bold' : 'Body/Day Name', has === 'Yes' ? 'color/text' : 'color/text-muted', { fill: true, center: true, lines: 2 });
    const more = await text(c, 'More', '+1', 'Body/Day Name', 'color/text-muted');
    more.layoutPositioning = 'ABSOLUTE'; more.x = 37; more.y = 9;
    const heart = icon(c, 'Heart', 'color/pick', 11, true);
    heart.name = '하트'; heart.layoutPositioning = 'ABSOLUTE'; heart.x = 4; heart.y = 10;
    day.componentPropertyReferences = { characters: c.addComponentProperty('Day', 'TEXT', '16') };
    name.componentPropertyReferences = { visible: c.addComponentProperty('Show Name', 'BOOLEAN', false), characters: c.addComponentProperty('Name', 'TEXT', '히어로 락') };
    more.componentPropertyReferences = { visible: c.addComponentProperty('Show More', 'BOOLEAN', false), characters: c.addComponentProperty('More', 'TEXT', '+1') };
    heart.componentPropertyReferences = { visible: c.addComponentProperty('Liked', 'BOOLEAN', false) };
    list.push(c);
  }
  const right = Math.max(...page.children.filter(n => !list.includes(n)).map(n => n.x + n.width));
  const set = figma.combineAsVariants(list, page);
  set.name = 'Calendar Cell'; set.setPluginData(TAG, '1');
  set.description = '달력 한 칸 (Calendar.tsx .day). 짧게 줄인 이름 두 줄까지, 나머지는 +n. 굵은 흰 글자는 시간표가 있는 공연, 회색은 없는 공연. 하트는 좋아하는 가수, 초록 테두리는 많이 저장한 공연';
  list.forEach((c, i) => { c.x = 24 + (i % 2) * 77; c.y = 24 + Math.floor(i / 2) * 79; });
  set.resizeWithoutConstraints(178, 24 + 5 * 79);
  set.fills = [paint('color/bg')]; set.x = right + 120; set.y = 100;
  return set;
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

async function myScreen(page) {
  const [f, c] = screen(page, '마이 (지난 공연 3개)');
  await titleBar(c, '마이', false);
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
const DAYS = { 1: ['부산원먼스', 1], 2: ['진주 국제\n재즈'], 4: ['진주국제\n재즈'], 5: ['로드페스\n트7', 1], 6: ['민트페스타'], 11: ['부산원먼스', 3], 12: ['WeSA'], 13: ['행복은\n페스타', 1], 18: ['히어로 락'], 19: ['NIGHT\nHIKE TOURS', 1], 20: ['히어로 락', 1], 25: ['팬텀싱어', 1], 26: ['인제 송년\n트롯', 3], 27: ['썸띵 뉴'], 29: ['STREET\nFORCE'], 30: ['부산원먼스'], 31: ['COUNT\nDOWN', 0, true] };
async function calendarScreen(page, name, selected, events) {
  const [f, c] = screen(page, name);
  await titleBar(c, '페스티벌 캘린더', true);
  const m = box(c, '달 이동', 'HORIZONTAL', { main: 'SPACE_BETWEEN', cross: 'CENTER', pad: [0, 16, 4, 16], fill: true });
  touch(m, '이전 달', 'Back'); await text(m, '달', '2026.12', 'Display/Title Mobile', 'color/text'); touch(m, '다음 달', 'Next');
  const w = box(c, '요일', 'HORIZONTAL', { pad: [0, 9, 4, 9], fill: true });
  for (const d of '일월화수목금토') await text(w, d, d, 'Body/Tab', 'color/text-muted', { fill: true, center: true });
  const g = box(c, '날짜', 'VERTICAL', { gap: 2, pad: [0, 9, 6, 9], fill: true });
  const cells = [29, 30]; for (let d = 1; d <= 31; d++) cells.push(d); cells.push(1, 2);
  for (let r = 0; r < 5; r++) {
    const line = box(g, r + 1 + '주', 'HORIZONTAL', { fill: true });
    for (let k = 0; k < 7; k++) {
      const i = r * 7 + k, d = cells[i], out = i < 2 || i > 32, e = out ? undefined : DAYS[d];
      const state = out ? 'Outside' : d === selected ? 'Selected' : d === 27 ? 'Today' : 'Default';
      put(line, 'Cell', `State=${state}, Timetable=${e && e[2] ? 'Yes' : 'No'}`, { Day: String(d), 'Show Name': !!e, Name: e ? e[0] : ' ', 'Show More': !!(e && e[1]), More: '+' + (e && e[1] || 0), Liked: !!(e && e[2]) }, true);
    }
  }
  const s = body(c, '고른 날짜의 공연', 8, 4);
  const h = box(s, '날짜와 표시', 'HORIZONTAL', { cross: 'CENTER', gap: 10, pad: [6, 0, 6, 0], fill: true });
  await text(h, '날짜', `12월 ${selected}일 ${'일월화수목금토'[(selected + 1) % 7]}요일`, 'Body/Section Title', 'color/text', { fill: true });
  const l = box(h, '좋아하는 가수 표시', 'HORIZONTAL', { cross: 'CENTER', gap: 4 });
  icon(l, 'Heart', 'color/pick', 13, true); await text(l, '글자', '좋아하는 가수', 'Body/Gap', 'color/text');
  for (const [has, props] of events) put(s, 'Event', 'Timetable=' + has, props, true);
  finish(f, c, '캘린더');
  const src = await text(f, '출처', '공연 정보 출처: (재)예술경영지원센터 공연예술통합전산망(www.kopis.or.kr)', 'Body/Day Name', 'color/text-muted', { center: true });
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
    const s = figma.createTextStyle(); s.name = n; s.fontName = { family: K, style }; s.fontSize = 10; s.lineHeight = { unit: 'PERCENT', value: 115 }; s.letterSpacing = { unit: 'PERCENT', value: -4 }; TS[n] = s;
  }
  step = '전에 만든 것 지우기';
  for (const p of [screens, parts]) for (const n of [...p.children]) if (n.getPluginData(TAG)) n.remove();
  step = '글자색'; calmVariables(); let changed = calm(parts); changed += calm(screens);
  step = '여백'; spacing(); await likedLine();
  step = '캘린더 칸'; N.Cell = await calendarCell(parts);
  Y = Math.max(0, ...screens.children.map(n => n.y + n.height)) + 280;
  const label = figma.createText(); await label.setTextStyleIdAsync(TS['Body/Section Title'].id);
  label.characters = '지금 앱 (390px)'; label.fills = [paint('color/text')]; screens.appendChild(label); label.x = X; label.y = Y - 80; label.setPluginData(TAG, '1');
  step = '마이 화면'; await myScreen(screens);
  step = '지난 공연 화면'; await pastScreen(screens);
  step = '캘린더 화면'; await calendarScreen(screens, '캘린더', 31, [['있음', { Title: 'COUNTDOWN FANTASY 2026–2027', Meta: '킨텍스', Status: '시간표 1개', 'Show Liked': true, Liked: '좋아하는 혁오, LUCY가 나와요' }]]);
  step = '공연 창 화면'; await sheetScreen(screens);
  const made = screens.children.filter(n => n.type === 'FRAME' && n.getPluginData(TAG));
  figma.currentPage.selection = made; figma.viewport.scrollAndZoomIntoView(made);
  return `끝났습니다. 새 화면 ${made.length}개를 그리고 글자색 ${changed}곳을 바꿨습니다.`;
}
main().then(m => figma.closePlugin(m), e => { console.error(step, e); figma.closePlugin(`멈춘 곳: ${step} — ${e && e.message || e}`); });
