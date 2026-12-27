// 타임테이블 데이터 모양과 검증. 화면(frontend)과 서버(backend)가 같이 쓴다 (브라우저·Workers 전용 기능을 쓰지 않을 것)

export interface Stage { id: string; name: string; hall: string | null; color: string | null; doorOpen: string | null }
export interface Item { id: string; stageId: string; name: string; start: string; end: string | null; note: string | null }
/** 격자에 그리는 표시 (예: 카운트다운) */
export interface Mark { stageId: string; time: string; label: string }
export interface Timetable {
  title: string;
  /** 행사 시작일 YYYY-MM-DD */
  date: string | null;
  venue: string | null;
  /** 이 시각보다 이른 시간은 다음날로 본다 */
  dayStartHour: number;
  stages: Stage[];
  items: Item[];
  marks: Mark[];
  notices: string[];
  /** R2 키 (M5). 서버만 정한다 */
  mapImageKey: string | null;
  /** 사이트에 같이 배포된 약도 파일 */
  mapUrl: string | null;
}

export class InvalidTimetable extends Error {}

/** "HH:MM" → 행사일 0시 기준 분. dayStartHour 보다 이른 시각은 다음날로 본다 */
export function mins(hm: string, dayStartHour: number): number {
  const [h, m] = hm.split(':').map(Number);
  return (h < dayStartHour ? h + 24 : h) * 60 + m;
}

function fail(msg: string): never { throw new InvalidTimetable(msg); }
function obj(v: unknown, field: string): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) fail(`${field}: 객체가 필요합니다`);
  return v as Record<string, unknown>;
}
function list(v: unknown, field: string, max: number): unknown[] {
  if (!Array.isArray(v)) fail(`${field}: 배열이 필요합니다`);
  if (v.length > max) fail(`${field}: 최대 ${max}개까지 넣을 수 있습니다`);
  return v;
}
function text(v: unknown, field: string, max: number): string {
  if (typeof v !== 'string' || !v.trim()) fail(`${field}: 내용을 입력해 주세요`);
  if (v.trim().length > max) fail(`${field}: ${max}자까지 쓸 수 있습니다`);
  return v.trim();
}
const optional = <T>(v: unknown, read: (v: unknown) => T): T | null => (v == null || v === '' ? null : read(v));
function match(v: unknown, field: string, re: RegExp, hint: string): string {
  if (typeof v !== 'string' || !re.test(v)) fail(`${field}: ${hint}`);
  return v;
}
const time = (v: unknown, field: string) => match(v, field, /^([01]\d|2[0-3]):[0-5]\d$/, '시간은 HH:MM 형식이어야 합니다');
// 고른 공연 링크(?picks=a,b)에 그대로 들어가므로 글자를 제한한다
const id = (v: unknown, field: string) => match(v, field, /^[A-Za-z0-9_-]{1,40}$/, 'id 는 영문·숫자·-·_ 40자까지입니다');
function date(v: unknown): string {
  const s = match(v, 'date', /^\d{4}-\d{2}-\d{2}$/, '날짜는 YYYY-MM-DD 형식이어야 합니다');
  const d = new Date(s + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) fail('date: 없는 날짜입니다');
  return s;
}
function unique(ids: string[], field: string) {
  if (new Set(ids).size !== ids.length) fail(`${field}: id 가 겹칩니다`);
}

/** 바깥에서 온 값을 검증하고, 아는 필드만 남겨 돌려준다. 잘못되면 InvalidTimetable */
export function parseTimetable(input: unknown): Timetable {
  const t = obj(input, '타임테이블');
  const dayStartHour = t.dayStartHour;
  if (typeof dayStartHour !== 'number' || !Number.isInteger(dayStartHour) || dayStartHour < 0 || dayStartHour > 23) fail('dayStartHour: 0~23 사이 정수여야 합니다');

  const stages = list(t.stages, 'stages', 20).map((v, i): Stage => {
    const f = `stages[${i}]`, s = obj(v, f);
    return {
      id: id(s.id, f + '.id'), name: text(s.name, f + '.name', 60), hall: optional(s.hall, x => text(x, f + '.hall', 60)),
      color: optional(s.color, x => match(x, f + '.color', /^#[0-9a-fA-F]{6}$/, '색은 #rrggbb 형식이어야 합니다')),
      doorOpen: optional(s.doorOpen, x => time(x, f + '.doorOpen')),
    };
  });
  if (!stages.length) fail('stages: 스테이지가 하나 이상 필요합니다');
  unique(stages.map(s => s.id), 'stages');
  const stageIds = new Set(stages.map(s => s.id));
  const stageId = (v: unknown, field: string) => {
    const s = id(v, field);
    if (!stageIds.has(s)) fail(`${field}: 없는 스테이지입니다`);
    return s;
  };

  const items = list(t.items, 'items', 500).map((v, i): Item => {
    const f = `items[${i}]`, it = obj(v, f);
    const start = time(it.start, f + '.start'), end = optional(it.end, x => time(x, f + '.end'));
    if (end && mins(end, dayStartHour) <= mins(start, dayStartHour)) fail(`${f}: 종료 시간이 시작 시간보다 늦어야 합니다`);
    return { id: id(it.id, f + '.id'), stageId: stageId(it.stageId, f + '.stageId'), name: text(it.name, f + '.name', 100), start, end, note: optional(it.note, x => text(x, f + '.note', 200)) };
  });
  unique(items.map(i => i.id), 'items');

  return {
    title: text(t.title, '제목', 100), date: optional(t.date, date), venue: optional(t.venue, x => text(x, '장소', 100)), dayStartHour, stages, items,
    marks: list(t.marks ?? [], 'marks', 50).map((v, i): Mark => {
      const f = `marks[${i}]`, m = obj(v, f);
      return { stageId: stageId(m.stageId, f + '.stageId'), time: time(m.time, f + '.time'), label: text(m.label, f + '.label', 40) };
    }),
    notices: list(t.notices ?? [], 'notices', 30).map((v, i) => text(v, `notices[${i}]`, 300)),
    mapImageKey: null,
    mapUrl: optional(t.mapUrl, x => match(x, 'mapUrl', /^data\/[a-z0-9-]+\.svg$/, '사이트에 있는 약도만 쓸 수 있습니다')),
  };
}
