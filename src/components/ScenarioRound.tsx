import { ArrowLeft, Check } from 'lucide-react';
import { ROLE_MAP } from '../data/roles';
import type { RoleId, ScenarioDilemma } from '../types';

interface ScenarioRoundProps {
  role: RoleId;
  scenarios: ScenarioDilemma[];
  index: number;
  selectedOptionId?: string;
  onSelectOption: (scenarioId: string, optionId: string) => void;
  onBack: () => void;
}

export function ScenarioRound({
  role,
  scenarios,
  index,
  selectedOptionId,
  onSelectOption,
  onBack,
}: ScenarioRoundProps) {
  const roleMeta = ROLE_MAP[role];
  const scenario = scenarios[index];
  if (!scenario) return null;

  const progress = (index + 1) / scenarios.length;

  return (
    <section className="play-stage" aria-label="Kliniska vinklar">
      <div className="session-bar">
        <span
          className="role-chip"
          style={{
            background: roleMeta.tint,
            color: roleMeta.color,
            border: `1px solid ${roleMeta.border}`,
          }}
        >
          <span className="role-dot" style={{ background: roleMeta.color }} />
          {roleMeta.shortLabel} · Del 2 av 2
        </span>

        <span className="tabular" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
          Vinkel {index + 1} av {scenarios.length}
        </span>
      </div>

      <div className="progress-track">
        <div
          className="progress-fill"
          style={{
            transform: `scaleX(${progress})`,
            background: roleMeta.color,
          }}
        />
      </div>

      <article key={scenario.id} className="scenario-card">
        <h2>{scenario.title}</h2>
        <p className="scenario-situation">{scenario.situation}</p>
        <p className="scenario-question">{scenario.question}</p>

        <div className="scenario-options">
          {scenario.options.map((opt) => {
            const isSelected = selectedOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`scenario-opt-btn ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onSelectOption(scenario.id, opt.id)}
              >
                <span className="scenario-opt-head">
                  <span className="scenario-opt-label">{opt.label}</span>
                  <span className="pill pill-neutral">
                    {isSelected && <Check size={13} aria-hidden="true" />}
                    {opt.focusTag}
                  </span>
                </span>
                <span className="scenario-opt-detail">{opt.detail}</span>
              </button>
            );
          })}
        </div>

        <div style={{ marginTop: 18 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
            <ArrowLeft size={15} aria-hidden="true" />
            Tillbaka
          </button>
        </div>
      </article>
    </section>
  );
}
