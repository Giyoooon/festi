import { useState } from 'react';

interface Props {
  saved: boolean; canEdit: boolean; title: string;
  /** 방금 저장했을 때의 안내. tokenKept 가 false 면 이 브라우저에 권한을 기억하지 못한 것 */
  notice: { tokenKept: boolean } | null;
  onSave: () => Promise<void>; onRename: (title: string) => Promise<boolean>; onDelete: () => Promise<void>;
  onCopyLink: () => void; onCopyEditLink: () => void;
}

/** 저장·공유·수정 버튼 줄 */
export function ShareBar(p: Props) {
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);   // 제목 수정 중이면 입력값
  const run = async <T,>(work: () => Promise<T>): Promise<T> => { setBusy(true); try { return await work(); } finally { setBusy(false); } };

  return (
    <div className="share">
      {p.notice && (
        <div className="notice" role="status">
          <strong>공유 링크를 만들었습니다.</strong>{' '}
          {p.notice.tokenKept ? '수정과 삭제는 이 브라우저에서만 됩니다.' : '이 브라우저는 수정 권한을 기억하지 못합니다.'}
          {' '}브라우저 기록을 지우면 다시 고칠 수 없으니 <b>수정용 링크</b>를 따로 보관해 주세요.
        </div>
      )}
      {draft === null ? (
        <div className="row">
          {p.saved
            ? <button type="button" className="btn primary" onClick={p.onCopyLink}>공유 링크 복사</button>
            : <button type="button" className="btn primary" disabled={busy} onClick={() => run(p.onSave)}>{busy ? '만드는 중…' : '공유 링크 만들기'}</button>}
          {p.canEdit && <>
            <button type="button" className="btn" onClick={p.onCopyEditLink}>수정용 링크 복사</button>
            <button type="button" className="btn" onClick={() => setDraft(p.title)}>제목 수정</button>
            <button type="button" className="btn danger" disabled={busy} onClick={() => run(p.onDelete)}>삭제</button>
          </>}
        </div>
      ) : (
        <form className="row" onSubmit={async e => { e.preventDefault(); if (await run(() => p.onRename(draft))) setDraft(null); }}>
          <input aria-label="제목" value={draft} maxLength={100} required autoFocus onChange={e => setDraft(e.target.value)} />
          <button className="btn primary" disabled={busy || !draft.trim()}>{busy ? '저장 중…' : '저장'}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => setDraft(null)}>취소</button>
        </form>
      )}
    </div>
  );
}
