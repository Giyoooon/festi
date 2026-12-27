import { Fragment, useState, type CSSProperties } from 'react';
import type { Timetable } from '../../shared/timetable';
import { gaps, type Gap, type Slot } from './time';

function gapText(gap: Gap, prev: Slot): string {
  switch (gap.kind) {
    case 'clash': return `⚠ ${gap.with === prev ? '' : gap.with.name + ' 공연과 '}${gap.min}분 겹침`;
    case 'early': return `⚠ ${gap.with.name} 공연이 끝나기 전에 시작합니다`;
    case 'unknown': return '앞 공연 종료 시간이 원본에 없습니다';
    case 'free': return `여유 ${gap.min}분${gap.moved ? ' · 스테이지 이동' : ''}`;
  }
}

interface Props {
  tt: Timetable; chosen: Slot[]; colors: Map<string, string>;
  /** 공유받은 선택을 보는 중이면 읽기 전용 */
  readOnly: boolean;
  onRemove: (id: string) => void; onClear: () => void; onCopyLink: () => void;
}

/** 넓은 화면은 오른쪽 패널, 휴대폰은 하단 막대(누르면 펼침) */
export function MyPicks({ tt, chosen, colors, readOnly, onRemove, onClear, onCopyLink }: Props) {
  const [open, setOpen] = useState(false);
  const between = gaps(chosen), clashes = between.filter(g => g?.kind === 'clash').length;
  const title = readOnly ? '공유받은 선택' : '내 타임테이블';
  return (
    <aside className={'side' + (open ? ' open' : '')} aria-label={title}>
      <div className="side-top">
        <button type="button" className="side-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          {title} <span className="count">{chosen.length}개{clashes > 0 && ` · 겹침 ${clashes}`}</span><span className="caret" aria-hidden="true">▲</span>
        </button>
        {!readOnly && chosen.length > 0 && <button type="button" className="btn clear" onClick={onClear}>모두 지우기</button>}
      </div>
      <div className="side-body" aria-live="polite">
        {chosen.length === 0 && <p className="empty">{readOnly ? '이 링크에는 고른 공연이 없습니다.' : '시간표에서 가수를 누르면 여기에 시간순으로 담깁니다. 시간이 겹치면 표시해 드립니다.'}</p>}
        <ul className="picks">
          {chosen.map((s, n) => {
            const st = tt.stages.find(x => x.id === s.stageId)!, gap = between[n];
            return (
              <Fragment key={s.id}>
                {gap && <li className={'gap ' + gap.kind}>{gapText(gap, chosen[n - 1])}</li>}
                <li className="pick" style={{ '--c': colors.get(s.stageId) } as CSSProperties}>
                  <span className="bar" />
                  <div>
                    <div className="tm">{s.start}–{s.end ?? ' (종료 미표기)'}</div>
                    <div className="nm">{s.name}</div>
                    <div className="st">{[st.name, st.hall].filter(Boolean).join(' · ')}</div>
                  </div>
                  {!readOnly && <button type="button" aria-label={s.name + ' 빼기'} onClick={() => onRemove(s.id)}>×</button>}
                </li>
              </Fragment>
            );
          })}
        </ul>
        {!readOnly && chosen.length > 0 && <button type="button" className="btn copy-picks" onClick={onCopyLink}>내 선택 링크 복사</button>}
      </div>
    </aside>
  );
}
