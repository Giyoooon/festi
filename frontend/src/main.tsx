import './login-return';   // router 보다 먼저
import { createRoot } from 'react-dom/client';
import { startAccount } from './account';
import { App } from './App';
import { startNative } from './native';
import { startOffline } from './offline';
import './style.css';
import { Toaster } from './toast';

startAccount();
startOffline();
startNative();
createRoot(document.getElementById('root')!).render(<App />);
// 알림은 창이 떠 있을 때도 누를 수 있어야 해서 따로 그린다 (창이 뜨면 #root 는 inert)
const toasts = document.createElement('div');
document.body.append(toasts);
createRoot(toasts).render(<Toaster />);
