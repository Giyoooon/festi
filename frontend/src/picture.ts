// 시간표를 이미지로 그린다. 기기 안에서만 그려서 데이터를 쓰지 않는다
import { stageColor } from '../../shared/summary';
import { mins, type Timetable } from '../../shared/timetable';
import { shortDate } from './dates';
import { gaps, gapText, gridRange, NO_END_MIN, type Slot } from './time';

export type PictureKind = 'lock' | 'full';
const BG = '#0b0d0c', TEXT = '#f4f7f5', MUTED = '#aab4ae', HALF = '#222725', PICK = '#ff3ea5', ON = '#04100a';
const BODY = '"IBM Plex Sans KR",system-ui,-apple-system,"Malgun Gothic",sans-serif', DISPLAY = '"Chakra Petch",' + BODY;
type Ctx = CanvasRenderingContext2D;

const mix = (c: string, k: number) => { const n = (i: number) => parseInt(c.slice(i, i + 2), 16), p = [0x14, 0x17, 0x16]; return `rgb(${p.map((b, i) => Math.round(n(1 + i * 2) * k + b * (1 - k))).join()})`; };
function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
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
    const space = head.lastIndexOf(' ');
    if (chars[n] !== ' ' && space > 0) head = head.slice(0, space);
    out.push(head.trimEnd()); rest = rest.slice(head.length).trim();
  }
  return out;
}
const lines = (c: Ctx, text: string, max: number, n: number) => wrap(s => c.measureText(s).width, text, max, n);

/** 잠금화면에서 시계(위)와 단추(아래)를 피한 자리에 몇 줄을 어떻게 넣을지. 단위는 화면 높이 844 기준 */
export function lockPlan(n: number): { top: number; row: number; gap: number; shown: number } {
  const top = 318, room = 420, shown = Math.min(n, n > 18 ? 17 : 18);
  const roomy = Math.min(58, (room - (n - 1) * 20) / n);
  return roomy >= 40 ? { top, row: roomy, gap: 20, shown } : { top, row: Math.min(40, room / (shown + (n > shown ? 1 : 0))), gap: 0, shown };
}

function drawLock(c: Ctx, w: number, h: number, tt: Timetable, chosen: Slot[], colors: Map<string, string>) {
  c.fillStyle = '#000'; c.fillRect(0, 0, w, h);   // OLED 화면은 검은 곳이 꺼진다
  const k = h / 844, left = Math.max(w * 0.07, 22 * k), right = w - left, plan = lockPlan(chosen.length), between = gaps(chosen);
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
      c.save();
      box(c, x, y, col, sh, 10, on ? color : mix(color, 0.22)); c.clip();
      c.fillStyle = on ? ON : TEXT; c.font = `700 ${small}px ${BODY}`;
      const room = sh - 12, n = Math.max(1, Math.min(2, Math.floor((room - small) / (small * 1.15)))), t = lines(c, s.name, col - 16, n), time = room >= (t.length + 1) * small * 1.12;
      const top = time ? y + 8 + small / 2 : y + sh / 2 - (t.length - 1) * small * 0.575;
      t.forEach((v, l) => c.fillText(v, x + 9, top + l * small * 1.15));
      if (time) { c.fillStyle = on ? ON : MUTED; c.font = `500 ${small * 0.86}px ${DISPLAY}`; c.fillText(lines(c, `${s.start}–${s.end ?? ''}`, col - 14, 1)[0], x + 9, top + t.length * small * 1.15); }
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

export async function makePicture(kind: PictureKind, tt: Timetable, slots: Slot[], picks: ReadonlySet<string>, colors: Map<string, string>): Promise<Blob> {
  const canvas = document.createElement('canvas'), chosen = slots.filter(s => picks.has(s.id));
  await fonts([tt.title, tt.venue, ...tt.stages.flatMap(s => [s.name, s.hall]), ...(kind === 'lock' ? chosen : slots).map(s => s.name), '고른 공연 개 분 겹침 여유 스테이지 이동 앞 종료 시간 미표기'].join(''));
  if (kind === 'lock') {   // 이 휴대폰 화면과 같은 비율. 컴퓨터에서 만들면 흔한 휴대폰 비율로
    const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), ratio = b / a, r = ratio >= 1.7 && ratio <= 2.4 && a <= 600 ? ratio : 844 / 390;
    canvas.width = 1170; canvas.height = Math.round(1170 * r);
  } else { const { start, end } = gridRange(tt, slots); canvas.width = W; canvas.height = HEAD + (end - start) / 60 * HOUR + 40; }
  const c = canvas.getContext('2d')!;
  if (kind === 'lock') drawLock(c, canvas.width, canvas.height, tt, chosen, colors); else drawFull(c, canvas.height, tt, slots, picks, colors);
  return new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('이미지를 만들지 못했습니다'))), 'image/png'));
}
