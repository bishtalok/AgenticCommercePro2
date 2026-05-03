import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/db';
import {
  orders,
  orderLines,
  inventorySnapshots,
  decisionRecords,
  auditEvents,
  products,
} from '@/lib/db/schema';
import { eq, desc, inArray } from 'drizzle-orm';
import { Card, CardBody } from '@/components/shared/Card';
import {
  OrderStatusBadge,
  ChannelBadge,
  DecisionTypeBadge,
  DecisionStatusBadge,
  InventoryStatusBadge,
} from '@/components/orders/StatusBadge';
import InventoryGrid from '@/components/orders/InventoryGrid';
import ScoreBreakdown from '@/components/decisions/ScoreBreakdown';
import WhyCards from '@/components/decisions/WhyCards';
import AlternativesPanel from '@/components/decisions/AlternativesPanel';
import DecisionTimeline from '@/components/decisions/DecisionTimeline';
import OrderActions from '@/components/decisions/OrderActions';
import { formatEur, formatDateTime } from '@/lib/format';
import type {
  AuditEventType,
  Channel,
  DecisionScores,
  DecisionStatus,
  DecisionType,
  ExecutionPlan,
  InventoryStatus,
  OrderStatus,
  RejectedAlternative,
  ReasonCode,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ orderId: string }>;
}

async function loadOrder(orderId: string) {
  const db = getDb();
  const orderRow = await db.select().from(orders).where(eq(orders.orderId, orderId)).limit(1);
  if (orderRow.length === 0) return null;
  const lines = await db.select().from(orderLines).where(eq(orderLines.orderId, orderId));
  const skus = Array.from(new Set(lines.map((l) => l.sku)));
  const inv = skus.length
    ? await db.select().from(inventorySnapshots).where(inArray(inventorySnapshots.sku, skus))
    : [];
  const productRows = skus.length
    ? await db.select().from(products).where(inArray(products.sku, skus))
    : [];
  const decisions = await db
    .select()
    .from(decisionRecords)
    .where(eq(decisionRecords.orderId, orderId))
    .orderBy(desc(decisionRecords.decisionVersion));
  const audits = await db
    .select()
    .from(auditEvents)
    .where(eq(auditEvents.orderId, orderId))
    .orderBy(desc(auditEvents.createdAt));

  return {
    order: orderRow[0],
    lines,
    inventory: inv,
    productMap: new Map(productRows.map((p) => [p.sku, p])),
    decision: decisions[0] ?? null,
    audits,
  };
}

export default async function OrderDetailPage({ params }: PageProps) {
  const { orderId } = await params;
  const data = await loadOrder(orderId);
  if (!data) notFound();

  const { order, lines, inventory, productMap, decision, audits } = data;
  const plan = (decision?.executionPlan as ExecutionPlan) ?? null;
  const reasons = (decision?.reasons as ReasonCode[]) ?? [];
  const alternatives = (decision?.alternativesRejected as RejectedAlternative[]) ?? [];
  const scores = decision?.scoresJson as DecisionScores | null;

  return (
    <div className="max-w-[1400px]">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <div>
          <Link
            href="/queue"
            className="text-[11px] uppercase font-bold tracking-[0.06em]"
            style={{ color: 'var(--muted)' }}
          >
            ← Back to Queue
          </Link>
          <h1
            className="font-extrabold mt-1"
            style={{ fontSize: 24, color: 'var(--navy)', letterSpacing: '-0.03em' }}
          >
            Order {order.externalOrderRef}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <OrderStatusBadge status={order.status as OrderStatus} />
          <ChannelBadge channel={order.channel as Channel} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-5">
        {/* LEFT PANEL */}
        <div className="flex flex-col gap-5">
          {/* Order metadata */}
          <Card>
            <CardBody>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="uppercase-label">Channel</div>
                  <div className="text-[13px] mt-1" style={{ color: 'var(--navy)' }}>
                    {order.channel}
                  </div>
                </div>
                <div>
                  <div className="uppercase-label">Preferred Node</div>
                  <div className="text-[13px] mt-1 font-medium" style={{ color: 'var(--navy)' }}>
                    {order.preferredNodeId}
                  </div>
                </div>
                <div>
                  <div className="uppercase-label">Postcode</div>
                  <div className="text-[13px] mt-1" style={{ color: 'var(--navy)' }}>
                    {order.customerPostcode ?? '—'}
                  </div>
                </div>
                <div>
                  <div className="uppercase-label">SLA Promise</div>
                  <div className="text-[13px] mt-1" style={{ color: 'var(--navy)' }}>
                    {formatDateTime(order.slaPromisedAt)}
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Line items + inventory */}
          <Card>
            <CardBody>
              <h2 className="font-bold text-[14px] mb-3" style={{ color: 'var(--navy)' }}>
                Line Items
              </h2>
              <div className="flex flex-col gap-3">
                {lines.map((line) => {
                  const product = productMap.get(line.sku);
                  const cells = inventory
                    .filter((i) => i.sku === line.sku)
                    .map((i) => ({
                      nodeId: i.nodeId,
                      availableQty: i.availableQty,
                      status: i.status as InventoryStatus,
                    }));
                  return (
                    <div
                      key={line.orderLineId}
                      className="p-3"
                      style={{
                        background: 'var(--surface)',
                        borderRadius: 'var(--radius)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <span
                          className="font-bold text-[13px]"
                          style={{ color: 'var(--navy)' }}
                        >
                          {line.sku}
                        </span>
                        <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                          {product?.name ?? line.category}
                        </span>
                        {line.doNotSubstitute && (
                          <span
                            className="text-[10px] font-bold uppercase tracking-[0.04em] px-2 py-0.5"
                            style={{
                              background: 'var(--purple-bg)',
                              color: 'var(--purple)',
                              borderRadius: 'var(--radius-pill)',
                            }}
                          >
                            Do Not Sub
                          </span>
                        )}
                        <span
                          className="ml-auto text-[12px] font-medium"
                          style={{ color: 'var(--navy)' }}
                        >
                          Qty {line.qty} · €{line.unitPriceEur.toFixed(2)}
                        </span>
                      </div>
                      <InventoryGrid
                        sku={line.sku}
                        cells={cells}
                        preferredNodeId={order.preferredNodeId}
                      />
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          {/* Decision trace timeline */}
          <Card>
            <CardBody>
              <h2 className="font-bold text-[14px] mb-3" style={{ color: 'var(--navy)' }}>
                Decision Trace
              </h2>
              <DecisionTimeline
                events={audits.map((a) => ({
                  auditId: a.auditId,
                  eventType: a.eventType as AuditEventType,
                  payload: a.payload,
                  actorRole: a.actorRole,
                  createdAt: a.createdAt,
                }))}
              />
            </CardBody>
          </Card>
        </div>

        {/* RIGHT PANEL — Decision summary */}
        <div>
          <div className="lg:sticky lg:top-[100px]">
            <Card>
              <CardBody>
                <div className="uppercase-label mb-2">Recommended Decision</div>
                {decision ? (
                  <>
                    <div className="flex items-center gap-2 mb-3">
                      <DecisionTypeBadge type={decision.decisionType as DecisionType} />
                      <DecisionStatusBadge status={decision.status as DecisionStatus} />
                      <span className="text-[10px] uppercase-label ml-auto">
                        v{decision.decisionVersion}
                      </span>
                    </div>

                    <div
                      className="p-3 mb-4 text-[12px]"
                      style={{
                        background: 'rgba(59,130,246,0.08)',
                        border: '1px solid rgba(59,130,246,0.15)',
                        borderRadius: 'var(--radius)',
                        color: 'var(--muted)',
                        lineHeight: 1.5,
                      }}
                    >
                      {plan?.summary ?? decision.explanation}
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="uppercase-label">Margin Impact</div>
                        <div
                          className="text-[20px] font-extrabold"
                          style={{
                            color:
                              (decision.estimatedMarginImpactEur ?? 0) < 0
                                ? 'var(--red)'
                                : 'var(--green)',
                            letterSpacing: '-0.02em',
                          }}
                        >
                          {formatEur(decision.estimatedMarginImpactEur)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="uppercase-label">Expected SLA</div>
                        <div className="text-[12px] mt-0.5" style={{ color: 'var(--navy)' }}>
                          {formatDateTime(decision.expectedSlaAt)}
                        </div>
                      </div>
                    </div>

                    {scores && (
                      <div className="mb-4">
                        <div className="uppercase-label mb-2">Score Breakdown</div>
                        <ScoreBreakdown scores={scores} />
                      </div>
                    )}

                    <OrderActions
                      orderId={orderId}
                      decisionId={decision.decisionId}
                      decisionStatus={decision.status}
                    />
                  </>
                ) : (
                  <>
                    <div
                      className="p-3 mb-4 text-[12px]"
                      style={{
                        background: 'var(--surface)',
                        borderRadius: 'var(--radius)',
                        color: 'var(--muted)',
                        lineHeight: 1.5,
                      }}
                    >
                      Run evaluation to produce a recommendation.
                    </div>
                    <OrderActions orderId={orderId} decisionId={null} decisionStatus={null} />
                  </>
                )}
              </CardBody>
            </Card>

            {decision && (
              <div className="mt-4">
                <Link
                  href={`/decisions/${decision.decisionId}`}
                  className="text-[12px] underline"
                  style={{ color: 'var(--blue)' }}
                >
                  View side-by-side comparison →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Below the fold: Why cards and alternatives */}
      {decision && (
        <div className="mt-6 flex flex-col gap-5">
          <div>
            <h2 className="font-bold text-[16px] mb-3" style={{ color: 'var(--navy)' }}>
              Why this decision?
            </h2>
            <WhyCards explanation={decision.explanation} reasons={reasons} />
          </div>
          <AlternativesPanel alternatives={alternatives} />
        </div>
      )}
    </div>
  );
}
