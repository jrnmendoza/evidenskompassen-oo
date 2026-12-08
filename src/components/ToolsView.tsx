import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Cloud,
  Copy,
  FileSearch,
  Lock,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { scanMinutesLocally } from '../lib/minutesScanner';
import type { PillarId, SyncConfig, SyncProvider, TopicCard } from '../types';

interface ToolsViewProps {
  topics: TopicCard[];
  customTopics: TopicCard[];
  onAddCustomTopic: (topic: TopicCard) => void;
  onRemoveCustomTopic: (id: string) => void;
  syncConfig: SyncConfig;
  onSaveSyncConfig: (config: SyncConfig) => void;
  onTestAndSync: () => Promise<void>;
  localRealCount: number;
  onClearLocalData: () => void;
  onNotify: (msg: string) => void;
}

const APPS_SCRIPT_SNIPPET = `const SHEET_NAME = 'Svar';

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['id', 'role', 'votes', 'scenarios', 'created_at']);
  }
  return sheet;
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const allowed = { op_ssk: true, an_ssk: true, usk: true };
  if (!allowed[body.role]) return out_({ ok: false });
  getOrCreateSheet_().appendRow([
    String(body.id || Utilities.getUuid()),
    String(body.role),
    JSON.stringify(body.votes || {}),
    JSON.stringify(body.scenarios || {}),
    String(body.created_at || new Date().toISOString()),
  ]);
  return out_({ ok: true });
}

function doGet() {
  const values = getOrCreateSheet_().getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const [id, role, votes, scenarios, created_at] = values[i];
    if (role) rows.push({ id, role, votes, scenarios, created_at });
  }
  return out_({ rows });
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}`;

const SUPABASE_SQL_SNIPPET = `create table if not exists public.jc_responses (
  id text primary key,
  role text not null check (role in ('op_ssk', 'an_ssk', 'usk')),
  votes jsonb not null default '{}'::jsonb,
  scenarios jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.jc_responses enable row level security;

create policy "Insert anonymous votes" on public.jc_responses
  for insert to anon with check (role in ('op_ssk', 'an_ssk', 'usk'));

create policy "Read anonymous votes" on public.jc_responses
  for select to anon using (true);`;

export function ToolsView({
  topics,
  customTopics,
  onAddCustomTopic,
  onRemoveCustomTopic,
  syncConfig,
  onSaveSyncConfig,
  onTestAndSync,
  localRealCount,
  onClearLocalData,
  onNotify,
}: ToolsViewProps) {
  // Minutes scanner (strictly ephemeral in React state — never saved to localStorage)
  const [minutesText, setMinutesText] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customSubtitle, setCustomSubtitle] = useState('');
  const [customPillar, setCustomPillar] = useState<PillarId>('clinical_safety');

  // QR generator
  const [baseShareUrl, setBaseShareUrl] = useState(() => {
    const u = new URL(window.location.href);
    u.search = '';
    u.hash = '';
    return u.toString();
  });
  const [embedSheetsInQr, setEmbedSheetsInQr] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Sync form draft
  const [draftSync, setDraftSync] = useState<SyncConfig>(syncConfig);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setDraftSync(syncConfig);
  }, [syncConfig]);

  const effectiveShareUrl = useMemo(() => {
    try {
      const url = new URL(baseShareUrl.trim());
      if (
        embedSheetsInQr &&
        syncConfig.provider === 'sheets' &&
        syncConfig.sheetsEndpoint.startsWith('https://script.google.com/')
      ) {
        url.searchParams.set('sheets', syncConfig.sheetsEndpoint);
      }
      return url.toString();
    } catch {
      return baseShareUrl.trim();
    }
  }, [baseShareUrl, embedSheetsInQr, syncConfig.provider, syncConfig.sheetsEndpoint]);

  useEffect(() => {
    let active = true;
    if (!effectiveShareUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(effectiveShareUrl, {
      width: 360,
      margin: 2,
      color: { dark: '#12232B', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [effectiveShareUrl]);

  const scanResult = useMemo(() => {
    if (!minutesText.trim()) return null;
    return scanMinutesLocally(minutesText, topics);
  }, [minutesText, topics]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setMinutesText(text);
    onNotify(`Laddade ${file.name} lokalt i webbläsaren.`);
    e.target.value = '';
  };

  const handleAddFrontierCard = (title: string, subtitle: string, keywords: string[]) => {
    const id = `custom-${Date.now()}`;
    onAddCustomTopic({
      id,
      title,
      subtitle,
      whyNow: 'Anonymiserat förslag från lokala mötesanteckningar.',
      pillar: 'clinical_safety',
      origin: 'omvardnadsrad',
      relatedArticleIds: [],
      keywords,
      isCustom: true,
    });
    onNotify('Nytt anonymt ämneskort tillagt i kortleken.');
  };

  const handleCreateCustomTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    onAddCustomTopic({
      id: `custom-${Date.now()}`,
      title: customTitle.trim(),
      subtitle:
        customSubtitle.trim() ||
        'Klinisk frågeställning från Operation Ortopedi för gemensam granskning.',
      whyNow: 'Tillagt för nästa röstningsomgång.',
      pillar: customPillar,
      origin: 'omvardnadsrad',
      relatedArticleIds: [],
      keywords: customTitle
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3),
      isCustom: true,
    });
    setCustomTitle('');
    setCustomSubtitle('');
    onNotify('Eget ämneskort tillagt i kortleken.');
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      onNotify('Kopierat till urklipp.');
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify('Kunde inte kopiera automatiskt — markera och kopiera texten.');
    }
  };

  const handleSaveSync = async (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSyncConfig(draftSync);
    await onTestAndSync();
  };

  return (
    <section aria-label="Verktyg för arrangörer">
      {/* Dedicated printable A4 breakroom poster */}
      <div className="print-poster-only">
        <h1>Vad vill du ta upp på Journal Club?</h1>
        <p style={{ fontSize: '1.25rem', maxWidth: '46ch', color: '#435760' }}>
          Operation Ortopedi · Malmö — Skanna koden, välj din yrkesroll (Op-ssk, An-ssk eller USK)
          och svep genom {topics.length} korta ämneskort på ca 90 sekunder. Helt anonymt!
        </p>
        {qrDataUrl && <img src={qrDataUrl} alt="QR-kod till Evidenskompassen" />}
        <p style={{ fontSize: '0.95rem', wordBreak: 'break-all', color: '#435760' }}>
          {effectiveShareUrl}
        </p>
      </div>

      <div className="no-print">
        <div className="page-header">
          <div>
            <h1>Verktyg för Journal Club, Omvårdnadsråd & APT</h1>
            <p>
              Skanna framtida protokoll från Omvårdnadsrådet, APT eller professionsmöten privat i
              webbläsaren, skriv ut en QR-affisch till fikarummet och koppla på anonym live-synk.
            </p>
          </div>
        </div>

        <div className="tools-grid">
          {/* 1. Private Local Minutes Scanner */}
          <article className="tool-section">
            <div className="privacy-badge">
              <Lock size={14} aria-hidden="true" />
              100 % lokalt i din webbläsare — texten skickas aldrig och sparas inte
            </div>
            <h2>Privat protokoll-skanner (Omvårdnadsråd, APT & professionsmöten)</h2>
            <p className="tool-lead">
              Klistra in text från nya mötesanteckningar eller ladda en lokal <code>.txt</code>-fil.
              Verktyget matchar teman (SBAR, PPM, avvikelser, arbetsmiljö) lokalt och föreslår
              anonymiserade kort utan namn eller interna länkar.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={15} aria-hidden="true" />
                Ladda .txt / .md lokalt
                <input
                  type="file"
                  accept=".txt,.md,text/plain"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
              </label>
              {minutesText && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setMinutesText('')}
                >
                  Rensa textfält
                </button>
              )}
            </div>

            <label htmlFor="minutes-input" className="field-label">
              Klistra in mötesanteckningar (stannar enbart i minnet på denna flik)
            </label>
            <textarea
              id="minutes-input"
              className="text-area"
              placeholder="Exempel: SBAR om gabapentin inför amputation, fasta och muntorrhet i PPM, tryck på hälar hos barn, knickad KAD eller källsortering..."
              value={minutesText}
              onChange={(e) => setMinutesText(e.target.value)}
            />

            {scanResult && (
              <div className="scanner-results">
                <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)', display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                  <span className="tabular">
                    <FileSearch size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} aria-hidden="true" />
                    Analyserade <strong>{scanResult.wordCount}</strong> ord lokalt
                  </span>
                  <span className="tabular">
                    <strong>{scanResult.matches.length}</strong> matchande ämneskort
                  </span>
                  {scanResult.redactedHintCount > 0 && (
                    <span style={{ color: 'var(--role-op)', fontWeight: 600 }}>
                      Hittade {scanResult.redactedHintCount} mejl/intranätlänkar — inget av detta lagras
                    </span>
                  )}
                </div>

                {scanResult.matches.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '1.02rem', marginBottom: 8 }}>
                      Återkommande teman i anteckningarna
                    </h3>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {scanResult.matches.map((m) => (
                        <div key={m.topic.id} className="match-row">
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{m.topic.title}</div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                              Nyckelord: {m.matchedKeywords.join(', ')}
                            </div>
                          </div>
                          <span className="pill pill-past tabular">{m.hitCount} träffar</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {scanResult.frontiers.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '1.02rem', marginBottom: 8 }}>
                      Nya kandidatspår upptäckta (ej i standardleken)
                    </h3>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {scanResult.frontiers.map((f) => {
                        const alreadyAdded = topics.some((t) => t.title === f.title);
                        return (
                          <div key={f.id} className="match-row">
                            <div style={{ maxWidth: '52ch' }}>
                              <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{f.title}</div>
                              <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                                {f.subtitle}
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                                Signaler: {f.matchedTerms.join(', ')}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={alreadyAdded}
                              onClick={() =>
                                handleAddFrontierCard(f.title, f.subtitle, f.matchedTerms)
                              }
                            >
                              <Plus size={14} aria-hidden="true" />
                              {alreadyAdded ? 'Redan i leken' : 'Lägg till anonymt kort'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Add custom anonymized card manually */}
            <form
              onSubmit={handleCreateCustomTopic}
              style={{
                marginTop: 22,
                paddingTop: 18,
                borderTop: '1px solid var(--border)',
              }}
            >
              <h3 style={{ fontSize: '1.04rem', marginBottom: 10 }}>
                Lägg till eget anonymiserat kort (lokalt i denna webbläsare)
              </h3>
              <div className="form-grid">
                <div>
                  <label htmlFor="custom-title" className="field-label">
                    Ämnesrubrik
                  </label>
                  <input
                    id="custom-title"
                    type="text"
                    className="text-input"
                    placeholder="T.ex. Dörröppningar på sal och infektionsrisk vid proteskirurgi"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="custom-sub" className="field-label">
                    Kort beskrivning (valfri)
                  </label>
                  <input
                    id="custom-sub"
                    type="text"
                    className="text-input"
                    placeholder="Varför detta berör salsteamet..."
                    value={customSubtitle}
                    onChange={(e) => setCustomSubtitle(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <select
                    aria-label="Kunskapsområde"
                    className="select-input"
                    style={{ maxWidth: 240 }}
                    value={customPillar}
                    onChange={(e) => setCustomPillar(e.target.value as PillarId)}
                  >
                    <option value="clinical_safety">Klinisk säkerhet</option>
                    <option value="team_culture">Team & kultur</option>
                    <option value="vulnerable_patients">Sårbara patienter</option>
                    <option value="ergonomics_recovery">Ergonomi & hållbarhet</option>
                    <option value="green_or">Grön operation</option>
                    <option value="learning_growth">Lärande & handledning</option>
                  </select>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={!customTitle.trim()}
                  >
                    <Plus size={15} aria-hidden="true" />
                    Lägg till i kortleken
                  </button>
                </div>
              </div>

              {customTopics.length > 0 && (
                <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
                  {customTopics.map((ct) => (
                    <div key={ct.id} className="match-row">
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{ct.title}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onRemoveCustomTopic(ct.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Ta bort
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </article>

          {/* 2. QR Code & Breakroom Poster */}
          <article className="tool-section">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <QrCode size={20} style={{ color: 'var(--role-op)' }} aria-hidden="true" />
              <h2>Dela med kollegor — QR-kod & fikarums-affisch</h2>
            </div>
            <p className="tool-lead">
              När appen ligger på GitHub Pages kan du skriva ut affischen och sätta upp i
              fikarummet eller visa på skärmen under APT.
            </p>

            <div className="qr-layout">
              <div className="qr-frame">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="QR-kod för kollegor" />
                ) : (
                  <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                    Ange giltig URL
                  </span>
                )}
              </div>

              <div className="form-grid" style={{ marginTop: 0 }}>
                <div>
                  <label htmlFor="share-url" className="field-label">
                    Länk till appen (t.ex. din GitHub Pages-adress)
                  </label>
                  <input
                    id="share-url"
                    type="url"
                    className="text-input"
                    value={baseShareUrl}
                    onChange={(e) => setBaseShareUrl(e.target.value)}
                  />
                </div>

                {syncConfig.provider === 'sheets' && syncConfig.sheetsEndpoint && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: '0.9rem',
                      color: 'var(--ink-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={embedSheetsInQr}
                      onChange={(e) => setEmbedSheetsInQr(e.target.checked)}
                    />
                    Bädda in din Google Sheets-synk i QR-länken (kollegornas telefoner kopplas upp automatiskt)
                  </label>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => window.print()}
                  >
                    <Printer size={15} aria-hidden="true" />
                    Skriv ut fikarums-affisch (A4)
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => copyText('share-url', effectiveShareUrl)}
                  >
                    {copiedId === 'share-url' ? (
                      <Check size={15} aria-hidden="true" />
                    ) : (
                      <Copy size={15} aria-hidden="true" />
                    )}
                    Kopiera länk
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* 3. Live Sync Settings (Google Sheets / Supabase / Local) */}
          <article className="tool-section">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Cloud size={20} style={{ color: 'var(--role-an)' }} aria-hidden="true" />
              <h2>Insamling av svar — Lokalt, Google Sheets eller Supabase</h2>
            </div>
            <p className="tool-lead">
              GitHub Pages visar appen gratis i webbläsaren. För att samla ihop anonyma svar från
              många olika telefoner väljer du Google Sheets (enklast) eller Supabase (realtid).
            </p>

            <form onSubmit={handleSaveSync} className="form-grid">
              <div>
                <label htmlFor="sync-provider" className="field-label">
                  Lagringsläge
                </label>
                <select
                  id="sync-provider"
                  className="select-input"
                  value={draftSync.provider}
                  onChange={(e) =>
                    setDraftSync({
                      ...draftSync,
                      provider: e.target.value as SyncProvider,
                    })
                  }
                >
                  <option value="local">Endast lokalt i denna enhet (delad iPad / demo)</option>
                  <option value="sheets">Google Sheets (rekommenderas — gratis via Apps Script)</option>
                  <option value="supabase">Supabase (gratis realtidsdatabas)</option>
                </select>
              </div>

              {draftSync.provider === 'sheets' && (
                <div>
                  <label htmlFor="sheets-url" className="field-label">
                    Google Apps Script Webbapp-URL (slutar på /exec)
                  </label>
                  <input
                    id="sheets-url"
                    type="url"
                    className="text-input"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    value={draftSync.sheetsEndpoint}
                    onChange={(e) =>
                      setDraftSync({ ...draftSync, sheetsEndpoint: e.target.value })
                    }
                  />
                  <details style={{ marginTop: 12 }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>
                      Visa 3-minutersguide och kod för Google Sheets
                    </summary>
                    <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: 8 }}>
                      1. Skapa ett nytt Google Kalkylark → Tillägg → Apps Script. 2. Klistra in
                      koden nedan. 3. Distribuera → Ny distribuering → Webbapp (Åtkomst: Alla). 4.
                      Klistra in länken ovan (eller i <code>src/config.ts</code> före GitHub-push).
                    </p>
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => copyText('apps-script', APPS_SCRIPT_SNIPPET)}
                      >
                        {copiedId === 'apps-script' ? <Check size={14} /> : <Copy size={14} />}
                        Kopiera Apps Script-kod
                      </button>
                    </div>
                    <pre className="code-block">{APPS_SCRIPT_SNIPPET}</pre>
                  </details>
                </div>
              )}

              {draftSync.provider === 'supabase' && (
                <>
                  <div>
                    <label htmlFor="sb-url" className="field-label">
                      Supabase Project URL
                    </label>
                    <input
                      id="sb-url"
                      type="url"
                      className="text-input"
                      placeholder="https://ditt-projekt.supabase.co"
                      value={draftSync.supabaseUrl}
                      onChange={(e) =>
                        setDraftSync({ ...draftSync, supabaseUrl: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label htmlFor="sb-key" className="field-label">
                      Supabase Publishable / Anon Key
                    </label>
                    <input
                      id="sb-key"
                      type="text"
                      className="text-input"
                      placeholder="eyJ..."
                      value={draftSync.supabaseAnonKey}
                      onChange={(e) =>
                        setDraftSync({ ...draftSync, supabaseAnonKey: e.target.value })
                      }
                    />
                  </div>
                  <details>
                    <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>
                      Visa SQL-schema för Supabase (tabell + säkerhetsregler)
                    </summary>
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => copyText('sb-sql', SUPABASE_SQL_SNIPPET)}
                      >
                        {copiedId === 'sb-sql' ? <Check size={14} /> : <Copy size={14} />}
                        Kopiera SQL
                      </button>
                    </div>
                    <pre className="code-block">{SUPABASE_SQL_SNIPPET}</pre>
                  </details>
                </>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  <RefreshCw size={15} aria-hidden="true" />
                  Spara inställning & synka
                </button>

                {localRealCount > 0 && !confirmClear && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmClear(true)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Rensa lokala svar ({localRealCount})
                  </button>
                )}

                {confirmClear && (
                  <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--danger)', fontWeight: 600 }}>
                      Säker?
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ background: 'var(--danger)', color: '#fff' }}
                      onClick={() => {
                        onClearLocalData();
                        setConfirmClear(false);
                      }}
                    >
                      Ja, rensa lokalt
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setConfirmClear(false)}
                    >
                      Avbryt
                    </button>
                  </div>
                )}
              </div>
            </form>
          </article>
        </div>
      </div>
    </section>
  );
}
