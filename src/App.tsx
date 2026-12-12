import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { BookOpen, ChartNoAxesColumn, Layers, Volume2, VolumeX } from 'lucide-react';
import { PlayView } from './components/PlayView';
import { APP_META } from './config';
import { isSoundEnabled, playTap, setSoundEnabled } from './lib/sound';
import { useResponses } from './lib/useResponses';
import type { AppTab } from './types';

const InsightsView = lazy(() => import('./components/InsightsView'));
const ArchiveView = lazy(() => import('./components/ArchiveView'));
const pages = [
  { id: 'play', label: 'Spela', Icon: Layers },
  { id: 'insights', label: 'Insikter', Icon: ChartNoAxesColumn },
  { id: 'archive', label: 'Artiklar', Icon: BookOpen },
] as const;

export default function App() {
  const [tab, setTab] = useState<AppTab>('play');
  const [topic, setTopic] = useState('all');
  const [sound, setSound] = useState(isSoundEnabled);
  const main = useRef<HTMLElement>(null);
  const playPosition = useRef(0);
  const { submit, ...insights } = useResponses();

  function go(next: AppTab, topicId = 'all') {
    if (tab === 'play') playPosition.current = window.scrollY;
    if (next === 'archive') setTopic(topicId);
    if (next !== tab) setTab(next);
    else main.current?.focus();
  }

  useLayoutEffect(() => {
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

  const openArticles = (id: string) => go('archive', id);
  return (
    <>
      <a className="skip" href="#content">
        Hoppa till innehållet
      </a>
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
        aria-label={pages.find((p) => p.id === tab)?.label}
      >
        <div hidden={tab !== 'play'}>
          <Suspense fallback={<p role="status">Hämtar nästa steg…</p>}>
            <PlayView
              submit={submit}
              responses={insights.responses}
              onInsights={() => go('insights')}
              onArticles={openArticles}
            />
          </Suspense>
        </div>
        <Suspense fallback={<p role="status">Hämtar innehållet…</p>}>
          {tab === 'insights' && (
            <InsightsView {...insights} onArticles={openArticles} onPlay={() => go('play')} />
          )}
          {tab === 'archive' && <ArchiveView initialTopicId={topic} />}
        </Suspense>
      </main>
    </>
  );
}
