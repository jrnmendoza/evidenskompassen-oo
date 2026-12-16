import { useState } from 'react';
import { ArrowRight, Download, LockKeyhole, Printer, RefreshCw, Users } from 'lucide-react';
import { ROLES } from '../data/roles';
import { reportedQuestions } from '../data/scenarios';
import { getCandidate } from '../data/candidates';
import { Reference } from './ArticleLinks';
import { DEFAULT_TOPICS } from '../data/topics';
import { SAMPLE_REPORT } from '../data/sampleResponses';
import { visibleTopics, MIN_GROUP_SIZE, ROLE_LEAD } from '../lib/analytics';
import { exportSummaryCsv } from '../lib/export';
import type { Report } from '../lib/sync';
import { Priorities, RoleComparison } from './TopicReport';
import '../styles/insights.css';

interface InsightsProps {
  report: Report | null;
  unconfirmed: number;
  error: boolean;
  refreshing: boolean;
  refresh: () => void;
  onPlay: () => void;
  onArticles: (id: string, pmid?: string) => void;
}

function Angles({ data }: { data: Report }) {
  return (
    <section className="panel angles">
      <h2>Kliniska vinklar</h2>
      <p>
        Varje deltagare får en fråga per valt ämne. Äldre scenarier visas separat och påverkar inte
        artikelvalet. Svaren påverkar inte ämnesrösterna. Varje alternativ behöver minst tre svar för att
        fördelningen ska visas.
      </p>
      {reportedQuestions(data.angles).map((s) => {
        const counts = data.angles[s.id];
        const visible = counts && s.options.every((o) => counts[o.id] >= MIN_GROUP_SIZE);
        const total = visible ? s.options.reduce((n, o) => n + counts[o.id], 0) : 0;
        return (
          <details key={s.id}>
            <summary>
              {s.title} · {visible ? total + ' svar' : 'För litet underlag'}
            </summary>
            {visible ? (
              s.options.map((o) => (
                <div key={o.id} className="angle">
                  <Reference label={o.label} study={getCandidate(o.candidateId)} />
                  <span>
                    {counts[o.id]} av {total} ({Math.round((100 * counts[o.id]) / total)} %)
                  </span>
                </div>
              ))
            ) : (
              <p>Fördelningen döljs tills det finns tillräckligt många svar.</p>
            )}
          </details>
        );
      })}
    </section>
  );
}

function Agenda() {
  return (
    <section className="panel meeting">
      <div className="row">
        <h2>Två träffar à 90 minuter</h2>
        <button className="text-button" onClick={() => window.print()}>
          <Printer size={16} aria-hidden />
          Skriv ut mötesunderlag
        </button>
      </div>
      <p>
        Avsätt en träff per ämne. Utse en samtalsledare och en artikelgranskare. Skicka frågan och
        huvudartikeln i förväg.
      </p>
      <ol>
        {[
          ['0–10', 'Avgränsa frågan med ett avidentifierat exempel från sal.'],
          ['10–30', 'Beskriv deltagare, jämförelse, metod och utfall.'],
          ['30–50', 'Granska resultat, osäkerhet och möjliga felkällor.'],
          ['50–70', 'Låt Op-ssk, An-ssk och USK beskriva vad som kan överföras till OO.'],
          ['70–85', 'Formulera en fråga att följa upp. Utse ansvarig och bestäm datum.'],
          ['85–90', 'Sammanfatta och bestäm vad som behöver lyftas vidare.'],
        ].map(([time, text]) => (
          <li key={time}>
            <b>{time} min</b>
            <span>{text}</span>
          </li>
        ))}
      </ol>
      <p className="small">
        Journal Club diskuterar forskning. Följ gällande PM. Förslag till ändringar går vidare till
        Omvårdnadsrådet och medicinskt ansvariga.
      </p>
    </section>
  );
}
export default function InsightsView({
  report,
  unconfirmed,
  refreshing,
  refresh,
  error,
  onPlay,
  onArticles,
}: InsightsProps) {
  const [preview, setPreview] = useState(false);
  const data = preview ? SAMPLE_REPORT : refreshing || error ? null : report;
  const rows = data ? visibleTopics(DEFAULT_TOPICS, data) : [];
  const counts = data?.counts;
  const period = data && !preview ? data.start + ' – ' + data.end : '';
  return (
    <section className="report stack enter">
      <div className="row page-title">
        <div>
          <div className="eyebrow">
            <span className="dash" />
            Insikter
          </div>
          <h1>Vad vill teamet läsa om?</h1>
        </div>
        <div className="actions">
          <a className="text-button" href="#admin">
            <LockKeyhole size={16} aria-hidden />
            Admin
          </a>
          <button className="btn" onClick={refresh} disabled={refreshing || preview}>
            <RefreshCw size={17} aria-hidden />
            {refreshing ? 'Hämtar…' : 'Uppdatera'}
          </button>
          {!preview && rows.length > 0 && (
            <button
              className="btn"
              onClick={() => exportSummaryCsv(rows, period)}
              aria-label="Exportera sammanställning som CSV"
            >
              <Download size={17} aria-hidden />
              CSV
            </button>
          )}
        </div>
      </div>
      <div className={'row source' + (preview ? ' demo' : '')}>
        <span role="status">
          {preview
            ? 'Exempeldata · 36 simulerade svar. Inga riktiga svar ingår.'
            : refreshing
              ? 'Hämtar gemensamma svar…'
              : !data
                ? 'Kunde inte uppdatera. Inga gemensamma resultat visas.'
                : data.total + (data.total === 1 ? ' mottaget svar · ' : ' mottagna svar · ') + period}
        </span>
        <button className="text-button" onClick={() => setPreview(!preview)}>
          {preview ? 'Visa riktiga svar' : 'Visa exempeldata'}
        </button>
      </div>
      {!preview && unconfirmed > 0 && (
        <p className="caution">
          {unconfirmed} svar på den här enheten saknar bekräftelse. Bara serverns sammanställning visas. Inga
          svar skickas om automatiskt.
        </p>
      )}
      {data?.hasLegacy && (
        <p className="small">
          Äldre röster ingår under sina ursprungliga ämnesområden. Rubrikerna var bredare då. Bekräfta dagens
          mer avgränsade frågor med gruppen innan ni väljer artiklar.
        </p>
      )}
      {data && !counts && (
        <div className="panel empty">
          <Users size={36} aria-hidden />
          <h2>{data.total ? 'Vi inväntar fler svar' : 'Inga svar att visa ännu'}</h2>
          <p>
            Minst tre svar behövs från var och en av de tre yrkesgrupperna innan resultat visas här.
            Administratören kan se antal även för små grupper. Be alla grupper delta innan ni väljer ämnen.
          </p>
          <button className="btn primary" onClick={onPlay}>
            Till Spela <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      )}
      {data && counts && (
        <>
          <div className="tally">
            {ROLES.map((r) => (
              <div data-role={r.id} key={r.id}>
                <strong>{counts[r.id]}</strong>
                <span>{r.shortLabel}</span>
                <small>{r.label}</small>
              </div>
            ))}
          </div>
          <p className="caution">
            Visar {rows.length} av {DEFAULT_TOPICS.length} ämnen. Små grupper döljs även i exporten. Ett dolt
            ämne kan ha fått många röster. Förslagen är preliminära.
          </p>
        </>
      )}
      {data && (
        <details className="method">
          <summary>Så räknar vi</summary>
          <p>
            Varje inskickat svar kan ge 1–3 röster. Samma person kan svara flera gånger. Vi räknar alla
            mottagna svar under perioden, december–maj eller juni–november, svensk tid.
          </p>
          <p>
            Minst {MIN_GROUP_SIZE} måste ha valt ämnet och minst lika många ha avstått. För att visa roller
            behöver varje roll klara samma gräns. Uppdelningen mellan egen roll och hela teamet kräver tre av
            varje. Ett streck betyder att uppgiften saknas eller döljs.
          </p>
          <p>
            Andelen utgår från dem som svarat på ämnet. Vid lika röstetal räknas snittet av de tre rollernas
            andelar före avrundning, om samtliga jämförda ämnen har synliga rollandelar. Annars kvarstår lika
            resultat.
          </p>
          <h3>Så väljs artikeln inom varje ämne</h3>
          <p>
            Varje ämne har tre huvudartiklar. Om ett alternativ får mer än hälften av de synliga kliniska
            svaren vinner dess artikel direkt. Annars avgör poängen. Alla tre spellägen väger lika i den
            kliniska frågan.
          </p>
          <p>
            Kliniska vinklar ger 80–85 poäng gånger artikelns andel av svaren på frågan. Alla tre alternativ
            måste ha minst tre svar var för att fördelningen ska synas. Om den saknas är läsförslaget
            preliminärt.
          </p>
          <p>
            Dialogen kan ge upp till 5 poäng. Varje artikel får 5 gånger andelen av periodens alla svar där
            artikeln ingick i ett vägval, oavsett ämnesröst. Varje artikel räknas en gång per svar. För att
            synas krävs minst tre dialogrundor med och tre utan artikeln.
          </p>
          <p>
            Om en femtedel av alla svar kommer från dialogen får dialogen högst 1 poäng och kliniska vinklar
            84. Utan synliga dialogval för ämnet får kliniska vinklar hela utrymmet på 85 poäng.
          </p>
          <p>
            Redaktionens grundförslag får 7,5 poäng. En systematisk översikt, metaanalys eller randomiserad
            studie får 3,75 poäng. Relevans för alla tre yrken ger 3,75 poäng. Vid lika poäng prioriteras
            grundförslaget, sedan nyare artiklar och därefter lägst PubMed-id. Bedömningen är ett stöd för
            planeringen. Vi registrerar inte vilka artiklar som öppnas.
          </p>
          <p>
            Gemensamt intresse kräver minst en tredjedel i varje grupp. Särskilt intresse kräver ett försprång
            på minst {ROLE_LEAD} procentenheter. Gränserna är planeringsstöd och små skillnader kan bero på
            slumpen.
          </p>
        </details>
      )}
      {data && counts && (
        <>
          {rows.length > 0 && (
            <>
              <Priorities data={data} rows={rows} onArticles={onArticles} />
              <RoleComparison key={String(preview)} data={data} rows={rows} onArticles={onArticles} />
            </>
          )}
          <Angles data={data} />
        </>
      )}
      <Agenda />
    </section>
  );
}
