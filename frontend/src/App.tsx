import { useEffect } from 'react';
import { Calendar } from './Calendar';
import { Editor } from './Editor';
import { Home } from './Home';
import { My } from './My';
import { Past } from './Past';
import { go, useLocation } from './router';
import { saveEditToken, useStorage } from './storage';
import { TimetablePage } from './TimetablePage';

const TITLES = { home: 'FESTI', calendar: '페스티벌 캘린더', my: '마이', past: '지난 공연', add: '시간표 추가' };

export function App() {
  const { page, id, editToken, picks } = useLocation();
  useStorage();
  // 수정용 링크로 열면 권한을 이 브라우저에 기억하고, 주소에서는 바로 지운다 (주소를 그대로 공유하는 실수를 막으려고)
  useEffect(() => { if (id && editToken) { saveEditToken(id, editToken); go({ id, picks }, { replace: true }); } }, [id, editToken, picks]);
  useEffect(() => { if (!id) document.title = TITLES[page]; }, [id, page]);

  if (id) return <TimetablePage key={id} id={id} />;
  switch (page) {
    case 'calendar': return <Calendar />;
    case 'my': return <My />;
    case 'past': return <Past />;
    case 'add': return <Editor />;
    default: return <Home />;
  }
}
