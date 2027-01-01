// 시간표를 이미지로 그린다. 기기 안에서만 그려서 데이터를 쓰지 않는다
import { stageColor } from '../../shared/summary';
import { mins, type Timetable } from '../../shared/timetable';
import { shortDate } from './dates';
import { halved } from './events';
import { gaps, gapText, gridRange, NO_END_MIN, type Slot } from './time';

/** lock: 고른 공연만 담은 잠금화면, lockAll: 시간표 전체를 담은 잠금화면, full: 사진첩에서 확대해 볼 큰 그림 */
export type PictureKind = 'lock' | 'lockAll' | 'full';
export type LockPlace = 'up' | 'mid' | 'down';
const BG = '#000', TEXT = '#fff', MUTED = '#bcc6c0', HALF = '#2f3633', PICK = '#ff3ea5', ON = '#000', SLOT = '#1c211f', SOFT = '#d6ddd9';   // style.css 의 :root 와 같게
const BODY = '"IBM Plex Sans KR",system-ui,-apple-system,"Malgun Gothic",sans-serif', DISPLAY = '"Chakra Petch",' + BODY;
type Ctx = CanvasRenderingContext2D;

const mix = (c: string, k: number) => { const n = (i: number) => parseInt(c.slice(i, i + 2), 16), p = [0x14, 0x17, 0x16]; return `rgb(${p.map((b, i) => Math.round(n(1 + i * 2) * k + b * (1 - k))).join()})`; };
function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
/** 공연 한 칸. 고르지 않은 것은 무채색에 왼쪽 색 막대, 고른 것은 색으로 꽉 채우고 흰 테두리 (앱의 .slot 과 같다) */
function cell(c: Ctx, x: number, y: number, w: number, h: number, r: number, color: string, on: boolean, unit: number) {
  if (on) { box(c, x - 1.6 * unit, y - 1.6 * unit, w + 3.2 * unit, h + 3.2 * unit, r + 1.6 * unit, '#fff'); box(c, x, y, w, h, r, color); return; }
  c.save(); box(c, x, y, w, h, r, SLOT); c.clip(); c.fillStyle = color; c.fillRect(x, y, 3 * unit, h); c.restore();
}
/** 폭에 맞춰 줄을 나눈다. 낱말 사이에서 먼저 나누고, 넘치면 마지막 줄 끝을 … 로 */
export function wrap(width: (s: string) => number, text: string, max: number, lines: number): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest && out.length < lines) {
    if (width(rest) <= max) { out.push(rest); return out; }
    const last = out.length === lines - 1, chars = [...rest];
    let n = 1;
    while (n < chars.length && width(chars.slice(0, n + 1).join('') + (last ? '…' : '')) <= max) n++;
    let head = chars.slice(0, n).join('');
    if (last) { out.push(head.trimEnd() + '…'); return out; }
    const space = Math.max(head.lastIndexOf(' '), head.lastIndexOf('\u200b'));
    if (chars[n] !== ' ' && chars[n] !== '\u200b' && space > 0) head = head.slice(0, space);
    out.push(head.trimEnd()); rest = rest.slice(head.length).replace(/^[\s\u200b]+/, '');
  }
  return out;
}
const lines = (c: Ctx, text: string, max: number, n: number) => wrap(s => c.measureText(s).width, text, max, n);

/** 글을 넣을 자리. 단위는 화면 높이 844 기준. 아이폰은 시계 밑에 위젯 줄이 있고, 안드로이드는 아래쪽에 지문 표시가 있는 기종이 많다
    시계 위치는 사람마다 바꿀 수 있는데 웹에서는 알 수 없어서 위·아래로 옮길 수 있게 한다 */
export function lockArea(android: boolean, place: LockPlace): { top: number; bottom: number } {
  // 아이폰 값은 아이폰(1206×2622) 캡처에서 쟀다: 시계는 0.25, 위젯 줄은 0.36 에서 끝나고 아래 단추는 0.87 에서 시작한다. "위로"는 위젯을 쓰지 않는 사람용
  if (!android) return { top: { up: 236, mid: 326, down: 346 }[place], bottom: 728 };
  const move = { up: -40, mid: 0, down: 40 }[place];
  return { top: 270 + move, bottom: 640 + move };
}
/** 그 자리에 몇 줄을 어떻게 넣을지 */
export function lockPlan(n: number, { top, bottom }: { top: number; bottom: number }): { top: number; row: number; gap: number; shown: number } {
  const room = bottom - top, most = Math.floor(room / 23), shown = n > most ? most - 1 : n;
  const roomy = Math.min(58, (room - (n - 1) * 20) / n);
  return roomy >= 40 ? { top, row: roomy, gap: 20, shown } : { top, row: Math.min(40, room / (shown + (n > shown ? 1 : 0))), gap: 0, shown };
}

function drawLock(c: Ctx, w: number, h: number, tt: Timetable, chosen: Slot[], colors: Map<string, string>, area: { top: number; bottom: number }) {
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);   // OLED 화면은 검은 곳이 꺼진다
  const k = h / 844, left = Math.max(w * 0.07, 22 * k), right = w - left, plan = lockPlan(chosen.length, area), between = gaps(chosen);
  c.textBaseline = 'middle';
  c.fillStyle = MUTED; c.font = `500 ${13 * k}px ${BODY}`;
  c.fillText(lines(c, [tt.date && shortDate(tt.date), tt.title].filter(Boolean).join(' · '), right - left, 1)[0], left, (plan.top - 20) * k);
  let y = plan.top;
  chosen.slice(0, plan.shown).forEach((s, i) => {
    const st = tt.stages.find(x => x.id === s.stageId)!, gap = between[i], bad = gap?.kind === 'clash' || gap?.kind === 'early', r = plan.row;
    const place = [st.name, st.hall].filter(Boolean).join(' · ');
    if (gap && plan.gap) {
      const t = (bad ? '⚠\uFE0E ' : '') + gapText(gap, chosen[i - 1]);
      c.font = `${bad ? 700 : 400} ${11.5 * k}px ${BODY}`; c.fillStyle = bad ? TEXT : MUTED;
      const t1 = lines(c, t, right - left - 66 * k, 1)[0];
      if (bad) { box(c, left + 60 * k, (y + 1.5) * k, c.measureText(t1).width + 14 * k, 17 * k, 8 * k, mix(PICK, 0.35)); c.fillStyle = TEXT; }
      c.fillText(t1, left + 67 * k, (y + 10.5) * k);
      y += plan.gap;
    }
    const mid = (y + r / 2) * k;
    if (plan.gap) {
      box(c, left + 60 * k, (y + 2) * k, right - left - 60 * k, (r - 4) * k, 8 * k, mix(colors.get(s.stageId)!, 0.22));
      box(c, left + 60 * k, (y + 2) * k, 4 * k, (r - 4) * k, 2 * k, colors.get(s.stageId)!);
      c.textAlign = 'right'; c.fillStyle = TEXT; c.font = `700 ${17 * k}px ${DISPLAY}`; c.fillText(s.start, left + 50 * k, mid - (s.end ? 7 * k : 0));
      if (s.end) { c.fillStyle = MUTED; c.font = `500 ${11.5 * k}px ${DISPLAY}`; c.fillText(s.end, left + 50 * k, mid + 10 * k); }
      c.textAlign = 'left';
      const max = right - left - 84 * k;
      c.fillStyle = TEXT; c.font = `700 ${16 * k}px ${BODY}`; c.fillText(lines(c, s.name, max, 1)[0], left + 74 * k, mid - 8 * k);
      c.fillStyle = '#cdd4d0'; c.font = `500 ${12 * k}px ${BODY}`; c.fillText(lines(c, place, max, 1)[0], left + 74 * k, mid + 11 * k);
    } else {   // 많이 골랐으면 한 줄씩. 겹칠 때만 표시한다
      const f = Math.min(15, r * 0.58);
      box(c, left, (y + r * 0.16) * k, 4 * k, r * 0.68 * k, 2 * k, colors.get(s.stageId)!);
      c.fillStyle = TEXT; c.font = `700 ${f * k}px ${DISPLAY}`; c.fillText(s.start, left + 12 * k, mid + f * 0.11 * k);
      const note = gap?.kind === 'clash' ? `⚠\uFE0E ${gap.min}분 겹침` : gap?.kind === 'early' ? '⚠\uFE0E 겹침' : st.hall ?? st.name;
      c.font = `${bad ? 700 : 500} ${f * 0.8 * k}px ${BODY}`; c.fillStyle = bad ? TEXT : '#cdd4d0';
      const t = lines(c, note, 104 * k, 1)[0], tw = c.measureText(t).width;
      if (bad) { box(c, right - tw - 12 * k, mid - f * 0.68 * k, tw + 12 * k, f * 1.36 * k, f * 0.68 * k, mix(PICK, 0.35)); c.fillStyle = TEXT; }
      c.fillText(t, right - tw - (bad ? 6 * k : 0), mid);
      c.fillStyle = TEXT; c.font = `700 ${f * k}px ${BODY}`; c.fillText(lines(c, s.name, right - left - 62 * k - tw - 22 * k, 1)[0], left + 62 * k, mid);
    }
    y += r;
  });
  if (chosen.length > plan.shown) { c.fillStyle = MUTED; c.font = `500 ${12 * k}px ${BODY}`; c.fillText(`외 ${chosen.length - plan.shown}개는 앱에서 볼 수 있습니다`, left + 12 * k, (y + plan.row / 2) * k); }
}

/** 시간표 전체를 잠금화면의 빈자리에 줄여 넣는다. 시간은 쓰지 않고 왼쪽 눈금으로 읽는다 */
function drawLockAll(c: Ctx, w: number, h: number, tt: Timetable, slots: Slot[], picks: ReadonlySet<string>, colors: Map<string, string>, area: { top: number; bottom: number }) {
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle';
  const k = h / 844, axis = 26 * k, gap = 3 * k, left = 6 * k, col = (w - left * 2 - axis - gap * (tt.stages.length - 1)) / tt.stages.length;
  const start = Math.floor(Math.min(...slots.map(s => s.startMin)) / 60) * 60, end = Math.max(...slots.map(s => s.endMin ?? s.startMin + NO_END_MIN));
  // 홀이 모두 다르면 찾아갈 홀을, 아니면 스테이지 이름을 쓴다
  const byHall = tt.stages.every(o => o.hall) && new Set(tt.stages.map(o => o.hall)).size === tt.stages.length, headFont = `700 ${9 * k}px ${DISPLAY}`;
  c.font = headFont;
  const heads = tt.stages.map(st => lines(c, byHall ? st.hall! : st.name, col - 2 * k, 2)), tall = (Math.max(...heads.map(t => t.length)) - 1) * 9.5;
  const top = (area.top + 20 + tall) * k, at = (m: number) => top + (m - start) / (end - start) * (area.bottom * k - top);
  c.fillStyle = MUTED; c.font = `500 ${11 * k}px ${BODY}`; c.fillText(lines(c, [tt.date && shortDate(tt.date), tt.title].filter(Boolean).join(' · '), w - left * 2 - axis, 1)[0], left + axis, (area.top - 12) * k);
  // 30분 눈금: 잠금화면 시계를 보고 지금 줄을 찾기 쉽게
  for (let m = start + 30; m < end; m += 60) { c.fillStyle = HALF; c.fillRect(left + axis - 4 * k, at(m), 4 * k, k); for (let x = left + axis; x < w - left; x += 5 * k) c.fillRect(x, at(m), 1.6 * k, Math.max(1, k * 0.5)); }
  for (let m = start; m <= end; m += 60) {
    c.fillStyle = HALF; c.fillRect(left + axis, at(m), w - left * 2 - axis, Math.max(1, k * 0.7));
    c.textAlign = 'right'; c.fillStyle = m % 1440 ? MUTED : TEXT; c.font = `700 ${10.5 * k}px ${DISPLAY}`; c.fillText(String((m / 60) % 24).padStart(2, '0'), left + axis - 5 * k, at(m) + k); c.textAlign = 'left';
  }
  tt.stages.forEach((st, i) => {
    const x = left + axis + i * (col + gap), color = colors.get(st.id) ?? stageColor(tt, i);
    c.textAlign = 'center'; c.fillStyle = TEXT; c.font = headFont; heads[i].forEach((t, l) => c.fillText(t, x + col / 2, (area.top + 5 + tall - (heads[i].length - 1 - l) * 9.5) * k)); c.textAlign = 'left';
    box(c, x + col / 2 - 9 * k, (area.top + 12.5 + tall) * k, 18 * k, 2.5 * k, k, color);
    for (const s of slots) {
      if (s.stageId !== st.id) continue;
      const y = at(s.startMin) + 0.6 * k, sh = at(s.endMin ?? s.startMin + NO_END_MIN) - y - 0.6 * k, on = picks.has(s.id);
      cell(c, x, y, col, sh, Math.min(3 * k, sh / 3), color, on, k);
      // 이름 아래에 시작–끝. 칸이 낮으면(30분 공연) 이름 오른쪽에. 이름이 길면 글자를 줄이고, 그래도 길면 두 줄로
      const max = col - 8.5 * k, name = halved(s.name), low = sh < 14.5 * k, ts = low ? Math.min(7.4 * k, sh * 0.62) : Math.min(8.4 * k, Math.max(6.6 * k, sh * 0.38)), timeFont = `700 ${ts}px ${DISPLAY}`;
      let f = 0, t: string[] = [], when = `${s.start}–${s.end ?? ''}`;
      const set = (size: number, n: number, room = max) => { f = size; c.font = `700 ${f}px ${BODY}`; t = lines(c, name, room, n); };
      c.font = timeFont; if (c.measureText(when).width > max) when = s.start;
      c.fillStyle = on ? ON : TEXT;
      if (low) {
        // 끝 시간까지 들어가게 이름을 먼저 조금 줄이고, 그래도 안 되면 시작 시간만
        let size = Math.min(10 * k, sh * 0.78);
        c.font = timeFont; const full = c.measureText(when).width, fits = () => { set(size, 1); return c.measureText(name).width + 3 * k + full <= max; };
        while (!fits() && size > 7.6 * k) size -= 0.3 * k;
        if (!fits()) { size = Math.min(10 * k, sh * 0.78); when = s.start; }
        c.font = timeFont;
        const tw = c.measureText(when).width;
        set(size, 1, max - tw - 3 * k);
        for (; t[0]?.endsWith('…') && f > 7 * k; ) set(f - 0.3 * k, 1, max - tw - 3 * k);
        c.fillText(t[0] ?? '', x + 6 * k, y + sh / 2);
        c.font = timeFont; c.fillStyle = on ? ON : SOFT; c.textAlign = 'right'; c.fillText(when, x + col - 2.5 * k, y + sh / 2 + 0.4 * k); c.textAlign = 'left';
        continue;
      }
      const th = ts * 0.78, gap2 = Math.min(2 * k, sh * 0.09), room = sh - th - gap2 - 1.2 * k;   // 숫자는 글자 크기보다 낮아서 그만큼만 자리를 잡는다
      set(Math.min(10.5 * k, room), 1);
      for (; t[0]?.endsWith('…') && f > 7 * k; ) set(f - 0.2 * k, 1);
      if (t[0]?.endsWith('…') && room / 2 >= 6.4 * k) set(Math.min(9 * k, room / 2), 2);
      const tall2 = t.length * f + gap2 + th, y0 = y + (sh - tall2) / 2;
      t.forEach((v, l) => c.fillText(v, x + 6 * k, y0 + (l + 0.5) * f));
      c.font = timeFont; c.fillStyle = on ? ON : SOFT; c.fillText(when, x + 6 * k, y0 + t.length * f + gap2 + th / 2 + 0.3 * k);
    }
  });
}

const HEAD = 250, HOUR = 150, W = 1080;
function drawFull(c: Ctx, h: number, tt: Timetable, slots: Slot[], picks: ReadonlySet<string>, colors: Map<string, string>) {
  const { start } = gridRange(tt, slots), axis = 64, gap = 8, col = (W - axis - 20 - gap * (tt.stages.length - 1)) / tt.stages.length, at = (m: number) => HEAD + (m - start) / 60 * HOUR;
  c.fillStyle = BG; c.fillRect(0, 0, W, h); c.textBaseline = 'middle';
  c.fillStyle = TEXT; c.font = `700 40px ${BODY}`; c.fillText(lines(c, tt.title, W - 48, 1)[0], 24, 48);
  c.fillStyle = MUTED; c.font = `500 26px ${BODY}`; c.fillText(lines(c, [tt.date && shortDate(tt.date), tt.venue, picks.size && `고른 공연 ${picks.size}개`].filter(Boolean).join(' · '), W - 48, 1)[0] ?? '', 24, 92);
  for (let m = start; at(m) <= h - 20; m += 60) {
    c.fillStyle = HALF; c.fillRect(axis, at(m) - 1, W - axis - 12, 2);
    c.textAlign = 'right'; c.fillStyle = m % 1440 ? MUTED : TEXT; c.font = `700 26px ${DISPLAY}`; c.fillText(String((m / 60) % 24).padStart(2, '0'), axis - 12, at(m)); c.textAlign = 'left';
  }
  const small = Math.min(28, Math.max(17, col / 8.5));
  tt.stages.forEach((st, i) => {
    const x = axis + i * (col + gap), color = colors.get(st.id) ?? stageColor(tt, i);
    c.textAlign = 'center'; c.font = `700 ${small * 0.9}px ${DISPLAY}`; c.fillStyle = MUTED;
    const name = lines(c, st.name, col - 6, 2); name.forEach((t, n) => c.fillText(t, x + col / 2, 140 + n * small));
    if (st.hall) { c.fillStyle = TEXT; c.font = `700 ${small}px ${DISPLAY}`; c.fillText(lines(c, st.hall, col - 6, 1)[0], x + col / 2, 144 + name.length * small); }
    c.textAlign = 'left'; box(c, x + col / 2 - 30, 220, 60, 7, 3, color);
    for (const s of slots) {
      if (s.stageId !== st.id) continue;
      const y = at(s.startMin) + 2, sh = at(s.endMin ?? s.startMin + NO_END_MIN) - y - 2, on = picks.has(s.id);
      cell(c, x, y, col, sh, 10, color, on, 2.4);
      c.save(); c.beginPath(); c.rect(x, y, col, sh); c.clip();
      c.fillStyle = on ? ON : TEXT; c.font = `700 ${small}px ${BODY}`;
      const room = sh - 12, n = Math.max(1, Math.min(2, Math.floor((room - small) / (small * 1.15)))), t = lines(c, halved(s.name), col - 22, n), time = room >= (t.length + 1) * small * 1.12;
      const top = time ? y + 8 + small / 2 : y + sh / 2 - (t.length - 1) * small * 0.575;
      t.forEach((v, l) => c.fillText(v, x + 15, top + l * small * 1.15));
      if (time) { c.fillStyle = on ? ON : MUTED; c.font = `500 ${small * 0.86}px ${DISPLAY}`; c.fillText(lines(c, `${s.start}–${s.end ?? ''}`, col - 20, 1)[0], x + 15, top + t.length * small * 1.15); }
      if (on && room >= (t.length + 1.9) * small) { c.strokeStyle = ON; c.lineWidth = 3.4; c.lineCap = c.lineJoin = 'round'; c.translate(x + col - 36, y + sh - 34); c.stroke(new Path2D('M4.5 12.5L10 18L19.5 6.5')); }
      c.restore();
    }
    const tag = (time: string, label: string, line: string) => {
      const y = at(mins(time, tt.dayStartHour)); c.font = `700 ${small * 0.8}px ${DISPLAY}`; c.textAlign = 'center';
      const t = lines(c, label, col - 14, 2), th = t.length * small * 0.95 + 8;
      box(c, x + 1, y - th / 2, col - 2, th, 7, BG); c.strokeStyle = line; c.lineWidth = 2; c.stroke(); c.fillStyle = TEXT;
      t.forEach((v, l) => c.fillText(v, x + col / 2, y + (l - (t.length - 1) / 2) * small * 0.95 + 1)); c.textAlign = 'left';
    };
    if (st.doorOpen) tag(st.doorOpen, 'OPEN ' + st.doorOpen, color);
    for (const m of tt.marks) if (m.stageId === st.id) tag(m.time, m.label, PICK);
  });
}

/** 그릴 글자의 글꼴을 기다린다. 인터넷이 없으면 기기 글꼴로 그린다 */
async function fonts(text: string) {
  const all = Promise.allSettled([document.fonts.load('700 16px "IBM Plex Sans KR"', text), document.fonts.load('500 16px "IBM Plex Sans KR"', text), document.fonts.load('700 16px "Chakra Petch"', text), document.fonts.load('500 16px "Chakra Petch"', text)]);
  await Promise.race([all, new Promise(r => setTimeout(r, 4000))]);
}

/** 이 휴대폰 화면의 실제 픽셀 크기. 컴퓨터나 펼친 폴드에서 만들면 흔한 휴대폰 크기로 */
export function lockSize(width: number, height: number, ratio: number): [number, number] {
  const a = Math.min(width, height), b = Math.max(width, height), r = b / a;
  if (a > 600 || r < 1.7 || r > 2.6) return [1170, 2532];
  const k = Math.min(1600, Math.max(1080, a * ratio)) / a;   // 너무 작으면 흐리고 너무 크면 휴대폰이 그리지 못한다
  return [Math.round(a * k), Math.round(b * k)];
}

export async function makePicture(kind: PictureKind, tt: Timetable, slots: Slot[], picks: ReadonlySet<string>, colors: Map<string, string>, area = lockArea(false, 'mid')): Promise<Blob> {
  const canvas = document.createElement('canvas'), chosen = slots.filter(s => picks.has(s.id));
  await fonts([tt.title, tt.venue, ...tt.stages.flatMap(s => [s.name, s.hall]), ...(kind === 'lock' ? chosen : slots).map(s => s.name), '고른 공연 개 분 겹침 여유 스테이지 이동 앞 종료 시간 미표기'].join(''));
  if (kind !== 'full') [canvas.width, canvas.height] = lockSize(screen.width, screen.height, devicePixelRatio);
  else { const { start, end } = gridRange(tt, slots); canvas.width = W; canvas.height = HEAD + (end - start) / 60 * HOUR + 40; }
  const c = canvas.getContext('2d')!;
  if (kind === 'lock') drawLock(c, canvas.width, canvas.height, tt, chosen, colors, area);
  else if (kind === 'lockAll') drawLockAll(c, canvas.width, canvas.height, tt, slots, picks, colors, area);
  else drawFull(c, canvas.height, tt, slots, picks, colors);
  return new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('이미지를 만들지 못했습니다'))), 'image/png'));
}
