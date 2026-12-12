import { ROLES } from '../data/roles';
import type { TopicAggregate } from '../lib/analytics';
import '../styles/bars.css';

export function RoleBars({ row, detailed }: { row: TopicAggregate; detailed?: boolean }) {
  return (
    <div className="role-bars">
      {ROLES.map((r) => {
        const { total, myRole, wholeTeam, relevancePct } = row.byRole[r.id];
        return (
          <div key={r.id} data-role={r.id}>
            <span>{r.shortLabel}</span>
            <div className="track" aria-hidden>
              <span style={{ transform: 'scaleX(' + (relevancePct ?? 0) / 100 + ')' }} />
            </div>
            <strong>{relevancePct === null ? '–' : relevancePct + ' %'}</strong>
            <small>{total ? `${myRole + wholeTeam} av ${total}` : 'Inga svar'}</small>
            {detailed && !!total && (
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
