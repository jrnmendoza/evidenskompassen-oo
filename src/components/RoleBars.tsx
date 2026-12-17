import { ROLES } from '../data/roles';
import type { TopicAggregate } from '../lib/analytics';
import '../styles/bars.css';

export function RoleBars({ row }: { row: TopicAggregate }) {
  if (row.balancedScore === null) return <p className="small">Rollfördelningen döljs för små grupper.</p>;
  return (
    <div className="role-bars">
      {ROLES.map((r) => {
        const { chosen, total, relevancePct } = row.byRole[r.id];
        return (
          <div key={r.id} data-role={r.id}>
            <span>{r.shortLabel}</span>
            <div className="track" aria-hidden>
              <span style={{ transform: 'scaleX(' + (relevancePct ?? 0) / 100 + ')' }} />
            </div>
            <strong>{relevancePct === null ? '–' : relevancePct + ' %'}</strong>
            <small>{total ? `${chosen} av ${total}` : 'Inga svar'}</small>
          </div>
        );
      })}
    </div>
  );
}
