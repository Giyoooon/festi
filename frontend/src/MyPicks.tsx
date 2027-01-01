import { Fragment } from 'react';
import type { Timetable } from '../../shared/timetable';
import { useNow } from './Grid';
import { gaps, gapText, minutesInto, NO_END_MIN, type Slot } from './time';
import { Icon, IconButton, vars } from './ui';

/** "3개 · 겹침 1" */
export function countText(chosen: Slot[]): string {
  const clashes = gaps(chosen).filter(g => g?.kind === 'clash').length;
  return `${chosen.length}개${clashes ? ` · 겹침 ${clashes}` : ''}`;
}

interface Props {
  tt: Timetable; chosen: Slot[]; colors: Map<string, string>;
  /** 공유받은 선택을 보는 중이면 읽기 전용 */
  readOnly: boolean;
  onRemove: (s: Slot) => void; onClear: () => void; onCopyLink: () => void; onPicture: () => void;
}

/** 고른 공연을 시간순으로. 휴대폰은 아래 창, 넓은 화면은 오른쪽 패널 안에 들어간다 */
export function MyPicks({ tt, chosen, colors, readOnly, onRemove, onClear, onCopyLink, onPicture }: Props) {
  const between = gaps(chosen), clock = useNow(), now = tt.date ? minutesInto(tt.date, clock) : -1;
  // 행사가 통째로 끝난 뒤에는 어둡게 하지 않는다
  const over = chosen.every(s => now >= (s.endMin ?? s.startMin + NO_END_MIN));
  const state = (s: Slot) => (over || now < s.startMin ? '' : now < (s.endMin ?? s.startMin + NO_END_MIN) ? ' live' : ' past');
  if (!chosen.length) return <p className="state">{readOnly ? '이 링크에는 고른 공연이 없습니다.' : '시간표에서 가수를 누르면 여기에 시간순으로 담깁니다. 시간이 겹치면 표시해 드립니다.'}</p>;
  return (
    <>
      <ul className="picks">
        {chosen.map((s, n) => {
          const st = tt.stages.find(x => x.id === s.stageId)!, gap = between[n], bad = gap?.kind === 'clash' || gap?.kind === 'early';
          return (
            <Fragment key={s.id}>
              {gap && <li className={'gap' + (bad ? ' bad' : '')}><i /><span>{bad && <Icon name="warning" size={14} />}{gapText(gap, chosen[n - 1])}</span></li>}
              <li className={'pick' + state(s)} style={vars({ '--c': colors.get(s.stageId)! })}>
                <div className="when"><b>{s.start}</b><small>{s.end ?? '미표기'}</small></div>
                <div className="card"><div><strong>{state(s) === ' live' && <span className="sr">지금 </span>}{s.name}</strong><small>{[st.name, st.hall].filter(Boolean).join(' · ')}</small></div>
                  {!readOnly && <IconButton name="close" size={16} label={s.name + ' 빼기'} onClick={() => onRemove(s)} />}</div>
              </li>
            </Fragment>
          );
        })}
      </ul>
      <div className="picks-actions"><button type="button" className="btn wide" onClick={onPicture}>이미지로 저장 (잠금화면용)</button></div>
      {!readOnly && <div className="row picks-actions"><button type="button" className="btn grow" onClick={onCopyLink}>내 선택 링크 복사</button><button type="button" className="btn clear" onClick={onClear}>모두 지우기</button></div>}
    </>
  );
}
