import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/db';
import { decisionRecords, orders } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { Card, CardBody } from '@/components/shared/Card';
import { DecisionTypeBadge } from '@/components/orders/StatusBadge';
import ScoreBreakdown from '@/components/decisions/ScoreBreakdown';
import { formatEur } from '@/lib/format';
import type {
  DecisionScores,
  DecisionType,
  RejectedAlternative,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ decisionId: string }>;
}

export default async function DecisionComparisonPage({ params }: PageProps) {
  const { decisionId } = await params;
  const db = getDb();
  const rows = await db
    .select()
    .from(decisionRecords)
    .where(eq(decisionRecords.decisionId, decisionId))
    .limit(1);
  if (rows.length === 0) notFound();
  const decision = rows[0];
  const orderRow = await db
    .select()
    .from(orders)
    .where(eq(orders.orderId, decision.orderId))
    .limit(1);

  const winnerScores = decision.scoresJson as DecisionScores | null;
  const alternatives = decision.alternativesRejected as RejectedAlternative[];
  const allOptions: Array<{
    label: string;
    decisionType: DecisionType;
    scores: Partial<DecisionScores>;
    marginImpactEur: number;
    isWinner: boolean;
    reason?: string;
  }> = [
    {
      label: `Selected — ${decision.decisionType}`,
      decisionType: decision.decisionType as DecisionType,
      scores: winnerScores ?? {},
      marginImpactEur: decision.estimatedMarginImpactEur ?? 0,
      isWinner: true,
    },
    ...alternatives.map((alt) => ({
      label: alt.option,
      decisionType: alt.decisionType,
      scores: alt.scores ?? {},
      marginImpactEur: alt.marginImpactEur ?? 0,
      isWinner: false,
      reason: alt.why,
    })),
  ];

  return (
    <div className="max-w-[1400px]">
      <Link
        href={`/orders/${decision.orderId}`}
        className="text-[11px] uppercase font-bold tracking-[0.06em]"
        style={{ color: 'var(--muted)' }}
      >
        ← Back to Order
      </Link>
      <h1
        className="font-extrabold mt-1 mb-1"
        style={{ fontSize: 24, color: 'var(--navy)', letterSpacing: '-0.03em' }}
      >
        Decision Comparison
      </h1>
      <p className="text-[13px] mb-6" style={{ color: 'var(--muted)' }}>
        All evaluated options for {orderRow[0]?.externalOrderRef ?? '—'}.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {allOptions.map((opt, i) => (
          <Card
            key={i}
            className={opt.isWinner ? 'border-l-[3px] !border-l-[var(--green)]' : ''}
          >
            <CardBody>
              <div className="flex items-center gap-2 mb-2">
                <DecisionTypeBadge type={opt.decisionType} />
                {opt.isWinner && (
                  <span
                    className="text-[10px] font-bold uppercase tracking-[0.04em] px-2 py-0.5"
                    style={{
                      background: 'var(--green-bg)',
                      color: 'var(--green)',
                      borderRadius: 'var(--radius-pill)',
                    }}
                  >
                    ✓ Recommended
                  </span>
                )}
              </div>
              <div className="font-bold text-[13px] mb-3" style={{ color: 'var(--navy)' }}>
                {opt.label}
              </div>
              {opt.scores.weighted !== undefined ? (
                <ScoreBreakdown scores={opt.scores as DecisionScores} />
              ) : (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {(['SAFETY', 'TRUST', 'SLA', 'MARGIN'] as const).map((d) => (
                    <div key={d} className="flex justify-between">
                      <span className="uppercase-label">{d}</span>
                      <span style={{ color: 'var(--navy)', fontWeight: 600 }}>
                        {opt.scores[d] !== undefined
                          ? `${Math.round((opt.scores[d] as number) * 100)}%`
                          : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div
                className="mt-3 pt-3 border-t"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
                  Margin impact
                </div>
                <div
                  className="text-[16px] font-bold"
                  style={{
                    color: opt.marginImpactEur < 0 ? 'var(--red)' : 'var(--green)',
                  }}
                >
                  {formatEur(opt.marginImpactEur)}
                </div>
              </div>
              {!opt.isWinner && opt.reason && (
                <div
                  className="text-[11px] mt-3"
                  style={{ color: 'var(--muted)', lineHeight: 1.5 }}
                >
                  <span className="uppercase-label" style={{ color: 'var(--amber)' }}>
                    Rejected:
                  </span>{' '}
                  {opt.reason}
                </div>
              )}
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardBody>
          <p className="text-[12px]" style={{ color: 'var(--navy)', lineHeight: 1.6 }}>
            The agent recommended <strong>{decision.decisionType}</strong> because it scored
            highest on the configured priority order:{' '}
            <strong>SAFETY → TRUST → SLA → MARGIN</strong>. Each rejected option failed on at
            least one priority dimension or violated a guardrail (do-not-substitute, restricted
            category, split-shipment cap, or margin floor).
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
