import { useEffect, useState } from 'react';
import type { Timetable } from '../../shared/timetable';
import { isAndroid, isIos } from './offline';
import { lockArea, makePicture, type PictureKind } from './picture';
import { loadPlace, savePlace } from './storage';
import type { Slot } from './time';
import { message, say } from './toast';
import { Sheet } from './ui';

const KINDS = [['lock', '잠금 · 내 공연'], ['lockAll', '잠금 · 전체'], ['full', '확대용']] as const;

/** 시간표를 사진첩에 남긴다. 잠금화면용 둘은 시계 자리를 비우고, 확대용은 사진첩에서 크게 본다 */
export function PictureSheet({ tt, slots, picks, colors }: { tt: Timetable; slots: Slot[]; picks: ReadonlySet<string>; colors: Map<string, string> }) {
  const some = slots.some(s => picks.has(s.id)), [kind, setKind] = useState<PictureKind>(some ? 'lock' : 'lockAll');
  const [made, setMade] = useState<{ url: string; file: File } | null>(null), [error, setError] = useState<string | null>(null);
  const key = [...picks].join(), place = loadPlace();
  useEffect(() => {
    let live = true, url = '';
    setMade(null); setError(null);
    makePicture(kind, tt, slots, picks, colors, lockArea(isAndroid(), place)).then(b => {
      if (!live) return;
      url = URL.createObjectURL(b);
      setMade({ url, file: new File([b], `${tt.title.replace(/[\\/:*?"<>|]/g, ' ').slice(0, 60)} ${kind === 'full' ? '시간표' : '잠금화면'}.png`, { type: 'image/png' }) });
    }, e => { if (live) setError(message(e)); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [kind, tt, slots, key, colors, place]);   // picks 는 그릴 때마다 새 Set 이라 내용으로 비교한다
  const save = async () => {
    if (!made) return;
    // 아이폰은 내려받으면 사진첩이 아니라 파일 앱에 들어가서, 공유 창의 "이미지 저장"을 쓴다
    if (isIos() && navigator.canShare?.({ files: [made.file] })) { try { await navigator.share({ files: [made.file] }); } catch (e) { if ((e as Error).name !== 'AbortError') say('저장하지 못했습니다. 그림을 길게 눌러 저장해 주세요'); } return; }
    const a = document.createElement('a'); a.href = made.url; a.download = made.file.name; a.click();
    say('이미지를 저장했습니다');
  };
  return (
    <Sheet title="이미지로 저장">
      <div className="seg even" role="group" aria-label="이미지 종류">{KINDS.map(([k, label]) => <button key={k} type="button" aria-pressed={kind === k} disabled={k === 'lock' && !some} onClick={() => setKind(k)}>{label}</button>)}</div>
      <div className="picture">{error ? <p className="state">{error}</p> : made ? <div className="shot"><img src={made.url} alt={{ lock: '고른 공연만 담은 잠금화면 이미지', lockAll: '전체 시간표를 담은 잠금화면 이미지', full: '전체 시간표 이미지' }[kind]} />{kind !== 'full' && <span className="clock" aria-hidden="true"><b>9:41</b><i /><i /></span>}</div> : <p className="state" role="status">그리는 중…</p>}</div>
      {kind !== 'full' && <div className="seg even" role="group" aria-label="글 위치">{([['up', '위로'], ['mid', '가운데'], ['down', '아래로']] as const).map(([p, label]) => <button key={p} type="button" aria-pressed={place === p} onClick={() => savePlace(p)}>{label}</button>)}</div>}
      <button type="button" className="btn primary wide tall" disabled={!made} onClick={() => { void save(); }}>이미지 저장</button>
      <p className="hint">{kind === 'full' ? '잠금화면에 깔면 시계에 가려집니다. ' : '흐린 시계와 단추는 저장되지 않습니다. '}{!some ? '공연을 고르면 "내 공연"도 만들 수 있습니다.' : isIos() ? '다음 창에서 "이미지 저장"을 눌러 주세요.' : '저장이 안 되면 그림을 길게 눌러 주세요.'} 시간표가 바뀌면 다시 저장해야 합니다.</p>
    </Sheet>
  );
}
