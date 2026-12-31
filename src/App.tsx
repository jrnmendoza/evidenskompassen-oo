import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, ChartNoAxesColumn, Layers, Volume2, VolumeX } from 'lucide-react';
import { PlayView } from './components/PlayView';
import { APP_META } from './config';
import { REVIEW } from './review';
import { isSoundEnabled, playTap, setSoundEnabled } from './lib/sound';
import { useResponses } from './lib/useResponses';
import type { AppTab } from './types';

const AdminView = lazy(() => import('./components/AdminView'));
const InsightsView = lazy(() => import('./components/InsightsView'));
const ArchiveView = lazy(() => import('./components/ArchiveView'));
const pages = [
  { id: 'play', label: 'Spela', Icon: Layers },
  { id: 'insights', label: 'Insikter', Icon: ChartNoAxesColumn },
  { id: 'archive', label: 'Artiklar', Icon: BookOpen },
] as const;

export default function App({ onPlay }: { onPlay?: () => void }) {
  const [tab, setTab] = useState<AppTab>(() => (location.hash === '#admin' ? 'admin' : 'play'));
  const [archive, setArchive] = useState<{
    initialTopicId: string;
    initialPmid?: string;
    fromReport?: boolean;
  }>({
    initialTopicId: 'all',
  });
  const [sound, setSound] = useState(isSoundEnabled);
  const main = useRef<HTMLElement>(null);
  const playPosition = useRef(0);
  const { submit, ...insights } = useResponses();

  function go(next: AppTab, initialTopicId = 'all', initialPmid?: string) {
    if (tab === 'admin' && next !== 'admin' && location.hash === '#admin')
      history.replaceState(null, '', location.pathname + location.search);
    if (next === 'play' && onPlay) {
      onPlay();
      return;
    }
    if (tab === 'play') playPosition.current = window.scrollY;
    if (next === 'archive') setArchive({ initialTopicId, initialPmid, fromReport: tab === 'insights' });
    if (next !== tab) setTab(next);
    else main.current?.focus();
  }

  useEffect(() => {
    function navigate() {
      if (location.hash === '#admin') setTab('admin');
      else if (location.hash !== '#content')
        setTab((current) => (current === 'admin' ? 'insights' : current));
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.tab = tab;
    if (tab !== 'play' || document.activeElement !== document.body) {
      main.current?.focus({ preventScroll: true });
    }
    window.scrollTo(0, tab === 'play' ? playPosition.current : 0);
  }, [tab]);

  function toggleSound() {
    setSoundEnabled(!sound);
    setSound(!sound);
    if (!sound) playTap();
  }

  const openArticles = (topicId: string, pmid?: string) => go('archive', topicId, pmid);
  return (
    <>
      <a className="skip" href="#content">
        Hoppa till innehållet
      </a>
      {REVIEW && <p className="review-note">Förhandsvisning · inga svar skickas eller sparas</p>}
      <header className="top">
        <div className="wrap">
          <div className="brand">
            <img src="./compass.svg" width="46" height="46" alt="" />
            <div>
              {APP_META.name}
              <small>{APP_META.unit}</small>
            </div>
          </div>
          <nav aria-label="Huvudmeny">
            {pages.map(({ id, label, Icon }) => (
              <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
                <Icon size={19} aria-hidden />
                {label}
              </button>
            ))}
          </nav>
          <button
            className="sound"
            onClick={toggleSound}
            aria-label="Ljud"
            aria-pressed={sound}
            title={sound ? 'Stäng av ljud' : 'Slå på ljud'}
          >
            {sound ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
          </button>
        </div>
      </header>
      <main
        className="wrap"
        id="content"
        tabIndex={-1}
        ref={main}
        aria-label={tab === 'admin' ? 'Administratör' : pages.find((p) => p.id === tab)?.label}
      >
        {!onPlay && (
          <div hidden={tab !== 'play'}>
            <Suspense fallback={<p role="status">Hämtar nästa steg…</p>}>
              <PlayView submit={submit} onInsights={() => go('insights')} onArticles={openArticles} />
            </Suspense>
          </div>
        )}
        <Suspense fallback={<p role="status">Hämtar innehållet…</p>}>
          {tab === 'insights' && (
            <InsightsView {...insights} onArticles={openArticles} onPlay={() => go('play')} />
          )}
          {tab === 'admin' && <AdminView onExit={() => go('insights')} />}
          {tab === 'archive' && <ArchiveView {...archive} />}
        </Suspense>
      </main>
    </>
  );
}
