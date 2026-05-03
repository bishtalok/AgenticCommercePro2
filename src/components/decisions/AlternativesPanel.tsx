import type { RejectedAlternative } from '@/lib/types';
import { DecisionTypeBadge } from '@/components/orders/StatusBadge';
import { formatEur } from '@/lib/format';

export default function AlternativesPanel({
  alternatives,
}: {
  alternatives: RejectedAlternative[];
}) {
  if (alternatives.length === 0) {
    return null;
  }
  return (
    <div>
      <h3
        className="font-bold text-[14px] mb-3"
        style={{ color: 'var(--navy)' }}
      >
        Alternatives Rejected
      </h3>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {alternatives.map((alt, i) => (
          <div
            key={i}
            className="shrink-0 p-4"
            style={{
              width: 240,
              background: 'var(--surface2)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <DecisionTypeBadge type={alt.decisionType} />
              {alt.scores?.MARGIN !== undefined && (
                <span
                  className="text-[10px] font-bold uppercase tracking-[0.04em]"
                  style={{ color: 'var(--muted)' }}
                >
                  {Math.round((alt.scores.MARGIN ?? 0) * 100)}%
                </span>
              )}
            </div>
            <div
              className="font-bold text-[12px] mb-1"
              style={{ color: 'var(--navy)' }}
            >
              {alt.option}
            </div>
            <div
              className="text-[11px] leading-[1.5] mb-2"
              style={{ color: 'var(--muted)' }}
            >
              {alt.why}
            </div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--navy)' }}>
              Margin: {formatEur(alt.marginImpactEur ?? 0)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
