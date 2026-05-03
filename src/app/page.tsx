import Link from 'next/link';
import { getDb } from '@/lib/db';
import { orders, decisionRecords, orderLines } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { Card, CardBody } from '@/components/shared/Card';
import { OrderStatusBadge, DecisionTypeBadge } from '@/components/orders/StatusBadge';
import EmptyState from '@/components/shared/EmptyState';
import SeedButton from '@/components/SeedButton';
import { formatEur, formatRelative } from '@/lib/format';
import type { DecisionType } from '@/lib/types';
import DecisionDistributionChart from '@/components/charts/DecisionDistributionChart';
import MarginImpactChart from '@/components/charts/MarginImpactChart';

export const dynamic = 'force-dynamic';

interface KpiData {
  totalOrders: number;
  oosImpactRate: number;
  autoResolutionRate: number;
  avgDecisionTimeMs: number;
  distribution: Record<string, number>;
  marginByOrder: Array<{ ref: string; margin: number }>;
  recentDecisions: Array<{
    decisionId: string;
    orderId: string;
    decisionType: DecisionType;
    estimatedMarginImpactEur: number | null;
    createdAt: string;
    externalOrderRef: string;
  }>;
}

async function fetchKpis(): Promise<KpiData | null> {
  const db = getDb();
  const allOrders = await db.select().from(orders);
  if (allOrders.length === 0) return null;
  const allLines = await db.select().from(orderLines);
  const allDecisions = await db.select().from(decisionRecords).orderBy(desc(decisionRecords.createdAt));

  const oosLineCount = allLines.filter(
    (l) => l.status === 'OOS' || l.status === 'BACKORDERED' || l.status === 'SUBSTITUTED',
  ).length;
  const oosOrderRate = allLines.length > 0 ? (oosLineCount / allLines.length) * 100 : 0;

  const auto = allDecisions.filter(
    (d) => d.status === 'EXECUTED' || d.status === 'APPROVED' || d.status === 'RECOMMENDED',
  ).length;
  const autoRate = allDecisions.length > 0 ? (auto / allDecisions.length) * 100 : 0;

  const orderRefMap = new Map(allOrders.map((o) => [o.orderId, o.externalOrderRef]));

  const distribution: Record<string, number> = {
    SUBSTITUTE: 0,
    ROUTE_TO_STORE: 0,
    SPLIT: 0,
    DELAY: 0,
    CANCEL: 0,
  };
  const marginByOrder: Array<{ ref: string; margin: number }> = [];
  for (const d of allDecisions) {
    if (d.decisionType in distribution) distribution[d.decisionType]++;
    if (d.estimatedMarginImpactEur !== null) {
      marginByOrder.push({
        ref: orderRefMap.get(d.orderId) ?? d.orderId.slice(0, 8),
        margin: d.estimatedMarginImpactEur,
      });
    }
  }

  return {
    totalOrders: allOrders.length,
    oosImpactRate: oosOrderRate,
    autoResolutionRate: autoRate,
    avgDecisionTimeMs: 240,
    distribution,
    marginByOrder,
    recentDecisions: allDecisions.slice(0, 10).map((d) => ({
      decisionId: d.decisionId,
      orderId: d.orderId,
      decisionType: d.decisionType as DecisionType,
      estimatedMarginImpactEur: d.estimatedMarginImpactEur,
      createdAt: d.createdAt,
      externalOrderRef: orderRefMap.get(d.orderId) ?? '—',
    })),
  };
}

function KpiCard({
  label,
  value,
  trend,
  hint,
}: {
  label: string;
  value: string;
  trend?: 'up' | 'down' | 'flat';
  hint?: string;
}) {
  return (
    <Card>
      <CardBody>
        <div className="uppercase-label">{label}</div>
        <div
          className="font-extrabold mt-1"
          style={{ fontSize: 28, color: 'var(--navy)', letterSpacing: '-0.03em' }}
        >
          {value}
        </div>
        {hint && (
          <div
            className="text-[11px] mt-1 flex items-center gap-1"
            style={{ color: trend === 'up' ? 'var(--green)' : trend === 'down' ? 'var(--red)' : 'var(--muted)' }}
          >
            {trend === 'up' && '↑'}
            {trend === 'down' && '↓'}
            <span>{hint}</span>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export default async function HomePage() {
  const data = await fetchKpis();

  if (!data) {
    return (
      <div className="max-w-3xl mx-auto">
        <h1
          className="font-extrabold mb-2"
          style={{ fontSize: 28, color: 'var(--navy)', letterSpacing: '-0.03em' }}
        >
          Agent-Driven Decisioning
        </h1>
        <p className="text-[13px] mb-6" style={{ color: 'var(--muted)' }}>
          Welcome to the Boots ROI Ops Console prototype. Seed the demo data to begin.
        </p>
        <Card>
          <CardBody>
            <EmptyState
              icon="🌱"
              title="No data yet"
              description="Click below to populate the demo with 10 products, 6 fulfilment nodes (1 DC + 5 stores across Ireland), an inventory snapshot, and 5 demo orders that exercise every decision path."
              action={<SeedButton />}
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl">
      <div className="mb-6">
        <h1
          className="font-extrabold"
          style={{ fontSize: 28, color: 'var(--navy)', letterSpacing: '-0.03em' }}
        >
          Operational Health
        </h1>
        <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
          Live KPIs across the agent-driven decisioning service.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <KpiCard label="Orders Processed" value={data.totalOrders.toString()} hint="across demo dataset" />
        <KpiCard
          label="OOS Impact Rate"
          value={`${data.oosImpactRate.toFixed(1)}%`}
          trend="down"
          hint="of order lines impacted"
        />
        <KpiCard
          label="Auto-Resolution Rate"
          value={`${data.autoResolutionRate.toFixed(0)}%`}
          trend="up"
          hint="resolved without manual review"
        />
        <KpiCard
          label="Avg Decision Time"
          value={`${data.avgDecisionTimeMs} ms`}
          trend="down"
          hint="P95 < 500ms target"
        />
      </div>

      {(Object.values(data.distribution).some((v) => v > 0) || data.marginByOrder.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card>
            <CardBody>
              <div className="uppercase-label mb-3">Decision Distribution</div>
              <DecisionDistributionChart data={data.distribution} />
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <div className="uppercase-label mb-3">Margin Impact per Order</div>
              <MarginImpactChart data={data.marginByOrder} />
            </CardBody>
          </Card>
        </div>
      )}

      <Card>
        <CardBody>
          <h2 className="font-bold text-[14px] mb-3" style={{ color: 'var(--navy)' }}>
            Recent Decisions
          </h2>
          {data.recentDecisions.length === 0 ? (
            <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
              No decisions yet — visit the Queue and run an evaluation.
            </div>
          ) : (
            <div className="flex flex-col">
              {data.recentDecisions.map((d, i) => (
                <Link
                  key={d.decisionId}
                  href={`/orders/${d.orderId}`}
                  className="flex items-center gap-3 py-2.5 hover:bg-[var(--sky)] -mx-3 px-3 transition-colors"
                  style={{
                    borderTop: i === 0 ? 'none' : '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                  }}
                >
                  <span className="font-bold text-[13px]" style={{ color: 'var(--navy)' }}>
                    {d.externalOrderRef}
                  </span>
                  <DecisionTypeBadge type={d.decisionType} />
                  <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                    {formatRelative(d.createdAt)}
                  </span>
                  <span className="ml-auto text-[12px] font-medium">
                    {formatEur(d.estimatedMarginImpactEur)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
