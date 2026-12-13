import { ROLES } from '../data/roles';
import type { TopicAggregate } from '../lib/analytics';
import '../styles/bars.css';

export function RoleBars({ row, detailed }: { row: TopicAggregate; detailed?: boolean }) {
  if (row.balancedScore === null) return <p className="small">Rollfördelningen döljs för små grupper.</p>;
  return (
    <div className="role-bars">
      {ROLES.map((r) => {
        const { chosen, splitHidden, total, myRole, wholeTeam, relevancePct } = row.byRole[r.id];
        return (
          <div key={r.id} data-role={r.id}>
            <span>{r.shortLabel}</span>
            <div className="track" aria-hidden>
              <span style={{ transform: 'scaleX(' + (relevancePct ?? 0) / 100 + ')' }} />
            </div>
            <strong>{relevancePct === null ? '–' : relevancePct + ' %'}</strong>
            <small>{total ? `${chosen} av ${total}` : 'Inga svar'}</small>
            {detailed && !splitHidden && !!total && (
              <small className="split">
                {myRole} egen roll · {wholeTeam} hela teamet
              </small>
            )}
          </div>
        );
      })}
    </div>
  );
}
