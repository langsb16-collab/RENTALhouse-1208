import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {installLocalBackend} from './api/localBackend';

// 앱 렌더링 전에 브라우저 내장 백엔드(fetch 인터셉트)를 설치한다.
// 이로써 /api/* 요청이 전부 실제 동작(localStorage 영구 저장 CRUD)으로 처리되어
// "서버 연결 실패" + 버튼 먹통 현상이 완전히 해소된다.
installLocalBackend();

createRoot(document.getElementById('root')!).render(<App />);
