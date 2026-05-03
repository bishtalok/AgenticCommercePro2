import type { ReasonCode } from '@/lib/types';

interface WhyCardsProps {
  explanation: string;
  reasons: ReasonCode[];
}

export default function WhyCards({ explanation, reasons }: WhyCardsProps) {
  const safetyReasons = reasons.filter(
    (r) =>
      r.code.includes('SAFETY') ||
      r.code === 'CATEGORY_RESTRICTED' ||
      r.code === 'DO_NOT_SUBSTITUTE_FLAG' ||
      r.code === 'MARGIN_PROTECTED',
  );
  const warnings = reasons.filter(
    (r) =>
      r.code === 'INVENTORY_STALE' ||
      r.code === 'NO_PATH' ||
      r.code === 'CANCEL_LAST_RESORT' ||
      r.code === 'BACKORDER',
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div
        className="p-4"
        style={{
          background: 'rgba(59,130,246,0.08)',
          border: '1px solid rgba(59,130,246,0.2)',
          borderRadius: 'var(--radius-lg)',
        }}
      >
        <div className="uppercase-label mb-1.5" style={{ color: '#93c5fd' }}>
          Reasoning
        </div>
        <div className="text-[12px] leading-[1.55]" style={{ color: 'var(--muted)' }}>
          {explanation}
        </div>
      </div>

      <div
        className="p-4"
        style={{
          background: 'var(--green-bg)',
          border: '1px solid rgba(16,185,129,0.25)',
          borderRadius: 'var(--radius-lg)',
        }}
      >
        <div className="uppercase-label mb-1.5" style={{ color: 'var(--green)' }}>
          Governance
        </div>
        {safetyReasons.length > 0 ? (
          <ul className="text-[12px] leading-[1.55] list-disc pl-4" style={{ color: 'var(--muted)' }}>
            {safetyReasons.map((r, i) => (
              <li key={i}>{r.detail}</li>
            ))}
          </ul>
        ) : (
          <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
            All policy guardrails passed: no restricted categories, do-not-substitute flags
            respected, margin within floor.
          </div>
        )}
      </div>

      <div
        className="p-4"
        style={{
          background: warnings.length > 0 ? 'var(--amber-bg)' : 'rgba(255,255,255,0.03)',
          border: `1px solid ${warnings.length > 0 ? 'rgba(245,158,11,0.3)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-lg)',
        }}
      >
        <div
          className="uppercase-label mb-1.5"
          style={{ color: warnings.length > 0 ? 'var(--amber)' : 'var(--text-muted)' }}
        >
          {warnings.length > 0 ? 'Warnings' : 'Caveats'}
        </div>
        {warnings.length > 0 ? (
          <ul className="text-[12px] leading-[1.55] list-disc pl-4" style={{ color: 'var(--muted)' }}>
            {warnings.map((r, i) => (
              <li key={i}>{r.detail}</li>
            ))}
          </ul>
        ) : (
          <div className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
            No warnings flagged for this decision.
          </div>
        )}
      </div>
    </div>
  );
}
