import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { DEFAULT_TOPICS } from '../data/topics';
import { ROLES } from '../data/roles';
import { reportedQuestions } from '../data/scenarios';
import { getCandidate } from '../data/candidates';
import { points, rankReadings } from '../lib/readings';
import { Reference } from './ArticleLinks';
import { amount, fetchAdminReport, type AdminReport, type Scope } from '../lib/admin';
import { useStep } from '../lib/useStep';
import { TopicArt } from './TopicGraphic';
import '../styles/admin.css';

const modes = [
  ['all', 'Alla röster'],
  ['mine', 'Min roll'],
  ['team', 'Hela teamet'],
] as const;

function Results({ report }: { report: AdminReport }) {
  const [scope, setScope] = useState<Scope>('all');
  const topics = DEFAULT_TOPICS.map((topic) => {
    const row = report.topics[topic.id];
    const cells = ROLES.map((r) => amount(row.roles[r.id], scope));
    const total = cells.reduce((sum, n) => sum + n, 0);
    return { topic, row, cells, total };
  }).sort((a, b) => b.total - a.total);
  const votes = Object.values(report.topics).reduce((sum, t) => sum + t.votes, 0);
  const legacy = report.total - report.direct;
  return (
    <>
      <section className="admin-overview card" aria-label="Mottagna svar">
        <div className="admin-overall">
          <span>
            {report.start} – {report.end}
          </span>
          <strong>{report.total} svar</strong>
          <span>
            {votes} {votes === 1 ? 'ämnesröst' : 'ämnesröster'} totalt
          </span>
        </div>
        <div className="admin-groups">
          {ROLES.map((r) => (
            <div key={r.id} data-role={r.id}>
              <div className="admin-count">
                <strong>{report.counts[r.id]}</strong> svar
              </div>
              <div className="admin-role">
                <span>{r.shortLabel}</span>
                <small>{r.label}</small>
              </div>
            </div>
          ))}
        </div>
      </section>
      <p className="admin-notice">
        <ShieldCheck size={19} aria-hidden />
        Här visas även små grupper. Enstaka svar kan gå att känna igen. Visa inte vyn för andra.
      </p>
      {legacy > 0 && (
        <p className="small">
          {legacy} äldre svar ingår i ämnesrösterna. Då var vissa ämnen bredare. Bara direkta svar från den
          nya versionen räknas under kliniska vinklar.
        </p>
      )}
      <section className="panel admin-votes stack">
        <div className="row">
          <h2>Röster per ämne</h2>
          <div className="admin-options" role="group" aria-label="Vilka röster ska visas?">
            {modes.map(([id, label]) => (
              <button key={id} aria-pressed={scope === id} onClick={() => setScope(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="small" role="status">
          {!report.total
            ? 'Inga svar under perioden.'
            : topics.reduce((s, t) => s + t.total, 0) + ' av ' + votes + ' röster visas.'}{' '}
          Varje svar kan ge 1–3 röster. Procenten visar andelen svar på ämnet som gav det en röst i valt läge.
          Streck betyder att svar saknas.
        </p>
        <table className="admin-table">
          <caption className="sr">
            Ämnen sorterade efter antal röster · {modes.find(([id]) => id === scope)?.[1]}
          </caption>
          <thead>
            <tr>
              <th scope="col">Ämne</th>
              <th scope="col">Totalt</th>
              {ROLES.map((r) => (
                <th key={r.id} data-role={r.id} scope="col">
                  {r.shortLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {topics.map(({ topic, row, total, cells }) => {
              const percent = row.total ? Math.round((total * 100) / row.total) : null;
              return (
                <tr key={topic.id}>
                  <th scope="row">
                    <div>
                      <TopicArt id={topic.id} />
                      <div>
                        {topic.title}
                        <div className="admin-meter" aria-hidden>
                          <span style={{ width: (percent ?? 0) + '%' }} />
                        </div>
                      </div>
                    </div>
                  </th>
                  <td>
                    <strong>{total}</strong>
                    <small>{percent === null ? '–' : percent + ' %'}</small>
                  </td>
                  {ROLES.map((r, i) => (
                    <td key={r.id} data-role={r.id}>
                      <span className="admin-mobile-label" aria-hidden>
                        {r.shortLabel}
                      </span>
                      <b>{cells[i]}</b>
                      <span className="admin-denominator"> av {row.roles[r.id].total}</span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <details className="panel">
        <summary>Läsförslag per ämne · alla röster</summary>
        <p>
          Här ingår även små grupper. Mer än hälften av de kliniska svaren avgör artikelvalet. Annars vinner
          högst poäng. Beräkningen gäller hela perioden oavsett filtret ovan.
        </p>
        <p className="small">
          En artikel får 5 gånger andelen av periodens alla svar där den ingick i dialogen. Utrymmet för
          dialog beror på andelen dialogrundor. Resten går till kliniska vinklar. Poängen visas avrundade.
        </p>
        {DEFAULT_TOPICS.filter((t) => report.topics[t.id].votes > 0)
          .sort((a, b) => report.topics[b.id].votes - report.topics[a.id].votes)
          .map((t) => {
            const ranked = rankReadings(t.id, report);
            const best = ranked[0];
            const votes = report.topics[t.id].votes;
            return (
              <div key={t.id} className="admin-reading">
                <h3>
                  {t.title} · {votes} {votes === 1 ? 'röst' : 'röster'}
                </h3>
                <Reference study={best.study} label={best.label} />
                <p className="score-reason">
                  {best.majority
                    ? 'Majoritet · ' +
                      best.chosen +
                      ' av ' +
                      best.clinicalTotal +
                      ' kliniska svar. Majoritet går före poäng.'
                    : best.clinicalTotal
                      ? 'Ingen majoritet · högst poäng avgör.'
                      : best.rounds
                        ? 'Preliminärt förslag utifrån dialog och redaktionell bedömning. Kliniska svar saknas.'
                        : 'Redaktionens grundförslag. Kliniska svar och dialogval saknas.'}
                </p>
                <details>
                  <summary>Jämför poäng för alla tre artiklar</summary>
                  <p className="small">
                    {best.rounds
                      ? best.rounds + ' av ' + report.total + ' svar ingår i dialogunderlaget för ämnet.'
                      : 'Inga dialogval för ämnet.'}{' '}
                    Maxpoäng för kliniska vinklar {points(best.weights.angles)}, dialog{' '}
                    {points(best.weights.dialogue)} och redaktionell bedömning 15.
                  </p>
                  <ol className="score-list">
                    {ranked.map((r, i) => (
                      <li key={r.study.pmid}>
                        <div>
                          <Reference study={r.study} label={r.label} />
                          <strong>{points(r.score)} p</strong>
                        </div>
                        {i === 0 && <b>Vald artikel</b>}
                        <dl>
                          <div>
                            <dt>
                              Kliniska vinklar{' '}
                              {r.clinicalTotal > 0 && (
                                <small>
                                  ({r.chosen} av {r.clinicalTotal})
                                </small>
                              )}
                            </dt>
                            <dd>{points(r.angles)} p</dd>
                          </div>
                          <div>
                            <dt>
                              Dialog{' '}
                              <small>
                                ({r.matches} av {report.total})
                              </small>
                            </dt>
                            <dd>{points(r.dialogue)} p</dd>
                          </div>
                          <div>
                            <dt>Redaktionell bedömning</dt>
                            <dd>{points(r.editorial)} p</dd>
                          </div>
                        </dl>
                      </li>
                    ))}
                  </ol>
                </details>
              </div>
            );
          })}
      </details>
      <section className="panel admin-angles">
        <h2>Kliniska vinklar</h2>
        <p>
          {report.direct
            ? report.direct +
              ' svar med följdfrågor. Varje ämne har sin egen svarssumma. Äldre scenarier redovisas separat och påverkar inte artikelvalet.'
            : 'Inga direkta svar på följdfrågorna under perioden.'}
        </p>
        {report.direct > 0 &&
          reportedQuestions(report.angles).map((s) => (
            <details key={s.id}>
              <summary>{s.title}</summary>
              {s.options.map((option) => (
                <div key={option.id}>
                  <Reference label={option.label} study={getCandidate(option.candidateId)} />
                  <strong>
                    {report.angles[s.id]?.[option.id] ?? 0} av{' '}
                    {Object.values(report.angles[s.id]).reduce((a, b) => a + b, 0)}
                  </strong>
                </div>
              ))}
            </details>
          ))}
      </section>
    </>
  );
}

export default function AdminView({ onExit }: { onExit: () => void }) {
  const [report, setReport] = useState<AdminReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [previous, setPrevious] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const access = useRef('');
  const pending = useRef<AbortController | null>(null);
  const title = useStep(Number(!!report));
  const lock = useCallback((reason: string) => {
    pending.current?.abort();
    pending.current = null;
    access.current = '';
    if (input.current) input.current.value = '';
    setReport(null);
    setBusy(false);
    setPrevious(false);
    setMessage(reason);
  }, []);
  useEffect(() => {
    let timer: number;
    function autoLock() {
      if (access.current || pending.current || input.current?.value)
        lock('Vyn har låsts. Ange nyckeln igen för att visa resultatet.');
    }
    function resetTimer() {
      window.clearTimeout(timer);
      timer = window.setTimeout(autoLock, 600000);
    }
    function onVisibility() {
      if (document.hidden) autoLock();
    }
    const events = ['keydown', 'pointerdown', 'scroll'] as const;
    for (const ev of events) window.addEventListener(ev, resetTimer);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', autoLock);
    resetTimer();
    return () => {
      for (const ev of events) window.removeEventListener(ev, resetTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', autoLock);
      window.clearTimeout(timer);
      pending.current?.abort();
      pending.current = null;
      access.current = '';
    };
  }, [lock]);
  async function load(key: string, lastTerm: boolean) {
    if (!key || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setMessage('');
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    try {
      const data = await fetchAdminReport(key, lastTerm, controller.signal);
      if (pending.current !== controller) return;
      if (!data) {
        lock('Nyckeln godkändes inte. Kontrollera den och försök igen.');
        return;
      }
      access.current = key;
      setPrevious(lastTerm);
      setReport(data);
    } catch {
      if (pending.current === controller)
        lock('Kunde inte hämta resultatet. Kontrollera anslutningen och försök igen.');
    } finally {
      window.clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <section className="admin stack enter">
      <div className="row">
        <button className="text-button" onClick={onExit}>
          <ArrowLeft size={17} aria-hidden />
          Till Insikter
        </button>
        {report && (
          <button className="btn" onClick={() => lock('Vyn är låst.')}>
            <LockKeyhole size={17} aria-hidden />
            Lås vyn
          </button>
        )}
      </div>
      <div className="row">
        <div>
          <div className="eyebrow">
            <span className="dash" />
            Admin · Operation Ortopedi
          </div>
          <h1 ref={title} tabIndex={-1}>
            Röstresultat
          </h1>
        </div>
        {report && (
          <div className="actions">
            <select
              aria-label="Insamlingsperiod"
              value={previous ? 'previous' : 'current'}
              disabled={busy}
              onChange={(e) => void load(access.current, e.currentTarget.value === 'previous')}
            >
              <option value="current">Aktuell period</option>
              <option value="previous">Föregående period</option>
            </select>
            <button className="btn" disabled={busy} onClick={() => void load(access.current, previous)}>
              <RefreshCw size={17} aria-hidden />
              {busy ? 'Hämtar…' : 'Uppdatera'}
            </button>
          </div>
        )}
      </div>
      {report ? (
        <Results key={report.start} report={report} />
      ) : (
        <form
          className="panel stack admin-login"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            const key = input.current!.value.trim();
            input.current!.value = '';
            void load(key, false);
          }}
        >
          <div className="admin-lock-icon">
            <KeyRound size={28} aria-hidden />
          </div>
          <h2>Öppna administratörsvyn</h2>
          <p>
            Här ser du röstetalen för varje ämne och yrkesgrupp, även när färre än tre personer har svarat.
          </p>
          <label>
            Administratörsnyckel
            <input
              ref={input}
              type="password"
              maxLength={128}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              required
              disabled={busy}
              placeholder="Klistra in din privata nyckel"
            />
          </label>
          {message && <p role="alert">{message}</p>}
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? 'Kontrollerar…' : 'Visa resultat'}
            <ArrowRight size={18} aria-hidden />
          </button>
          <p className="small">
            Vyn låses när du lämnar sidan, byter flik eller är inaktiv i tio minuter. Nyckeln sparas inte av
            appen.
          </p>
        </form>
      )}
    </section>
  );
}
