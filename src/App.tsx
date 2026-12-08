import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, BookOpen, Compass, Layers, SlidersHorizontal } from 'lucide-react';
import { ArchiveView, type ArchiveMode } from './components/ArchiveView';
import { InsightsView } from './components/InsightsView';
import { PlayView } from './components/PlayView';
import { ToolsView } from './components/ToolsView';
import { APP_META } from './config';
import { SAMPLE_SUBMISSIONS } from './data/sampleResponses';
import { DEFAULT_TOPICS } from './data/topics';
import {
  clearLocalSubmissions,
  loadCustomTopics,
  loadLocalSubmissions,
  loadSyncConfig,
  saveCustomTopics,
  saveLocalSubmission,
  saveSyncConfig,
} from './lib/storage';
import {
  fetchRemoteSubmissions,
  mergeSubmissions,
  pushSubmissionRemote,
} from './lib/sync';
import type {
  AppTab,
  GameSubmission,
  RoleId,
  SyncConfig,
  TopicCard,
  VoteChoice,
} from './types';

export function App() {
  const [tab, setTab] = useState<AppTab>('play');
  const [archiveMode, setArchiveMode] = useState<ArchiveMode>('candidates');
  const [archiveTopicId, setArchiveTopicId] = useState<string>('all');
  const [localSubmissions, setLocalSubmissions] = useState<GameSubmission[]>(() =>
    loadLocalSubmissions(),
  );
  const [remoteSubmissions, setRemoteSubmissions] = useState<GameSubmission[]>([]);
  const [customTopics, setCustomTopics] = useState<TopicCard[]>(() => loadCustomTopics());
  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => loadSyncConfig());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Default to showing sample data alongside real responses until >= 3 real responses exist
  const [includeSampleData, setIncludeSampleData] = useState<boolean>(
    () => loadLocalSubmissions().length < 3,
  );

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const topics = useMemo(
    () => [...DEFAULT_TOPICS, ...customTopics],
    [customTopics],
  );

  const realSubmissions = useMemo(
    () => mergeSubmissions(localSubmissions, remoteSubmissions),
    [localSubmissions, remoteSubmissions],
  );

  const displayedSubmissions = useMemo(() => {
    if (includeSampleData) {
      return [...realSubmissions, ...SAMPLE_SUBMISSIONS];
    }
    return realSubmissions;
  }, [realSubmissions, includeSampleData]);

  const refreshRemote = useCallback(
    async (cfg: SyncConfig = syncConfig, showFeedback = false) => {
      if (cfg.provider === 'local') {
        if (showFeedback) notify('Lokalt läge aktivt — visar svar sparade på denna enhet.');
        return;
      }
      setIsRefreshing(true);
      const { submissions, error } = await fetchRemoteSubmissions(cfg);
      setIsRefreshing(false);
      if (error) {
        notify(error);
      } else {
        setRemoteSubmissions(submissions);
        if (submissions.length >= 3) {
          setIncludeSampleData(false);
        }
        if (showFeedback) {
          notify(`Hämtade ${submissions.length} synkade svar.`);
        }
      }
    },
    [syncConfig, notify],
  );

  useEffect(() => {
    if (syncConfig.provider !== 'local') {
      void refreshRemote(syncConfig, false);
    }
  }, [syncConfig, refreshRemote]);

  const handleCompleteSubmission = async (
    role: RoleId,
    votes: Record<string, VoteChoice>,
    scenarios: Record<string, string>,
  ): Promise<{ submission: GameSubmission; syncNote: string }> => {
    const submission: GameSubmission = {
      id:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      role,
      votes,
      scenarios,
      createdAt: new Date().toISOString(),
      source: 'local',
    };

    const nextLocal = saveLocalSubmission(submission);
    setLocalSubmissions(nextLocal);

    const pushResult = await pushSubmissionRemote(submission, syncConfig);
    if (syncConfig.provider !== 'local' && pushResult.ok) {
      void refreshRemote(syncConfig, false);
    }

    return { submission, syncNote: pushResult.message };
  };

  const handleAddCustomTopic = (topic: TopicCard) => {
    const next = [...customTopics, topic];
    setCustomTopics(next);
    saveCustomTopics(next);
  };

  const handleRemoveCustomTopic = (id: string) => {
    const next = customTopics.filter((t) => t.id !== id);
    setCustomTopics(next);
    saveCustomTopics(next);
    notify('Eget kort borttaget.');
  };

  const handleSaveSyncConfig = (next: SyncConfig) => {
    setSyncConfig(next);
    saveSyncConfig(next);
  };

  const handleClearLocalData = () => {
    clearLocalSubmissions();
    setLocalSubmissions([]);
    notify('Lokala svar rensade.');
  };

  const handleOpenCandidatesForTopic = useCallback((topicId: string) => {
    setArchiveMode('candidates');
    setArchiveTopicId(topicId);
    setTab('archive');
  }, []);

  const syncProviderLabel =
    syncConfig.provider === 'sheets'
      ? 'Synka Sheets'
      : syncConfig.provider === 'supabase'
        ? 'Synka Supabase'
        : 'Lokalt läge';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-mark">
            <div className="brand-emblem" aria-hidden="true">
              <Compass size={19} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="brand-title">{APP_META.name}</div>
              <div className="brand-unit">{APP_META.unit}</div>
            </div>
          </div>

          <nav className="nav-desktop" aria-label="Huvudmeny">
            <button
              type="button"
              className={`nav-btn ${tab === 'play' ? 'is-active' : ''}`}
              onClick={() => setTab('play')}
            >
              <Layers size={16} aria-hidden="true" />
              Spela
            </button>
            <button
              type="button"
              className={`nav-btn ${tab === 'insights' ? 'is-active' : ''}`}
              onClick={() => setTab('insights')}
            >
              <BarChart3 size={16} aria-hidden="true" />
              Insikter
              <span className="nav-count tabular">{realSubmissions.length}</span>
            </button>
            <button
              type="button"
              className={`nav-btn ${tab === 'archive' ? 'is-active' : ''}`}
              onClick={() => setTab('archive')}
            >
              <BookOpen size={16} aria-hidden="true" />
              Artiklar
            </button>
            <button
              type="button"
              className={`nav-btn ${tab === 'tools' ? 'is-active' : ''}`}
              onClick={() => setTab('tools')}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Verktyg
            </button>
          </nav>
        </div>
      </header>

      <main className="main-container">
        {tab === 'play' && (
          <PlayView
            topics={topics}
            allSubmissions={displayedSubmissions}
            realCount={realSubmissions.length}
            showingSampleData={includeSampleData}
            onCompleteSubmission={handleCompleteSubmission}
            onOpenInsights={() => setTab('insights')}
            onOpenCandidates={() => handleOpenCandidatesForTopic('all')}
            onOpenCandidatesForTopic={handleOpenCandidatesForTopic}
          />
        )}

        {tab === 'insights' && (
          <InsightsView
            topics={topics}
            realSubmissions={realSubmissions}
            displayedSubmissions={displayedSubmissions}
            includeSampleData={includeSampleData}
            onToggleSampleData={setIncludeSampleData}
            onRefreshRemote={() => void refreshRemote(syncConfig, true)}
            isRefreshing={isRefreshing}
            syncProviderLabel={syncProviderLabel}
            onJumpToPlay={() => setTab('play')}
            onOpenCandidatesForTopic={handleOpenCandidatesForTopic}
          />
        )}

        {tab === 'archive' && (
          <ArchiveView
            topics={topics}
            initialMode={archiveMode}
            initialTopicId={archiveTopicId}
          />
        )}

        {tab === 'tools' && (
          <ToolsView
            topics={topics}
            customTopics={customTopics}
            onAddCustomTopic={handleAddCustomTopic}
            onRemoveCustomTopic={handleRemoveCustomTopic}
            syncConfig={syncConfig}
            onSaveSyncConfig={handleSaveSyncConfig}
            onTestAndSync={() => refreshRemote(syncConfig, true)}
            localRealCount={localSubmissions.length}
            onClearLocalData={handleClearLocalData}
            onNotify={notify}
          />
        )}
      </main>

      <nav className="nav-mobile" aria-label="Mobilmeny">
        <button
          type="button"
          className={`nav-mobile-btn ${tab === 'play' ? 'is-active' : ''}`}
          onClick={() => setTab('play')}
        >
          <Layers size={19} aria-hidden="true" />
          <span>Spela</span>
        </button>
        <button
          type="button"
          className={`nav-mobile-btn ${tab === 'insights' ? 'is-active' : ''}`}
          onClick={() => setTab('insights')}
        >
          <BarChart3 size={19} aria-hidden="true" />
          <span>Insikter</span>
        </button>
        <button
          type="button"
          className={`nav-mobile-btn ${tab === 'archive' ? 'is-active' : ''}`}
          onClick={() => setTab('archive')}
        >
          <BookOpen size={19} aria-hidden="true" />
          <span>Artiklar</span>
        </button>
        <button
          type="button"
          className={`nav-mobile-btn ${tab === 'tools' ? 'is-active' : ''}`}
          onClick={() => setTab('tools')}
        >
          <SlidersHorizontal size={19} aria-hidden="true" />
          <span>Verktyg</span>
        </button>
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;
