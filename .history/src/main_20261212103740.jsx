import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';

const ActiveApp =
  import.meta.env.VITE_STAGE === '5'
    ? lazy(() => import('./stages/Stage5App'))
    : import.meta.env.VITE_STAGE === '4'
      ? lazy(() => import('./stages/Stage4App'))
      : import.meta.env.VITE_STAGE === '3'
        ? lazy(() => import('./stages/Stage3App'))
        : import.meta.env.VITE_STAGE === '2'
          ? lazy(() => import('./stages/Stage2App'))
          : lazy(() => import('./stages/Stage1App'));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>}>
      <ActiveApp />
    </Suspense>
  </StrictMode>
);
