import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import Game from './map/Game';

const Reports = lazy(() => import('./App'));

function Site() {
  const [reports, setReports] = useState(location.hash === '#admin');
  useEffect(() => {
    const navigate = () => {
      if (location.hash === '#admin') setReports(true);
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  if (!reports) return <Game />;
  return (
    <Suspense fallback={<p role="status">Hämtar rapportvyn…</p>}>
      <Reports onPlay={() => setReports(false)} />
    </Suspense>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Site />
  </StrictMode>,
);
