import Link from 'next/link';
import { getDb } from '@/lib/db';
import { orders, orderLines, decisionRecords } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import EmptyState from '@/components/shared/EmptyState';
import SeedButton from '@/components/SeedButton';
import {
  OrderStatusBadge,
  DecisionTypeBadge,
  ChannelBadge,
  SlaRiskBadge,
} from '@/components/orders/StatusBadge';
import { formatEur, formatRelative, slaRiskFromTimestamps } from '@/lib/format';
import EvaluateAllButton from '@/components/EvaluateAllButton';
import type { DecisionType, OrderStatus, Channel } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface QueueRow {
  orderId: string;
  externalOrderRef: string;
  channel: Channel;
  preferredNodeId: string;
  status: OrderStatus;
  slaPromisedAt: string | null;
  customerPostcode: string | null;
  oosLineCount: number;
  lineCount: number;
  oosSkus: string[];
  decisionType: DecisionType | null;
  marginImpactEur: number | null;
  createdAt: string;
}

async function fetchQueue(): Promise<QueueRow[]> {
  const db = getDb();
  const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
  if (allOrders.length === 0) return [];
  const allLines = await db.select().from(orderLines);
  const allDecisions = await db
    .select()
    .from(decisionRecords)
    .orderBy(desc(decisionRecords.decisionVersion));

  const linesByOrder = new Map<string, typeof allLines>();
  for (const l of allLines) {
    const arr = linesByOrder.get(l.orderId) ?? [];
    arr.push(l);
    linesByOrder.set(l.orderId, arr);
  }
  const decisionByOrder = new Map<string, (typeof allDecisions)[number]>();
  for (const d of allDecisions) {
    if (!decisionByOrder.has(d.orderId)) decisionByOrder.set(d.orderId, d);
  }

  return allOrders.map((o) => {
    const lines = linesByOrder.get(o.orderId) ?? [];
    const oos = lines.filter(
      (l) => l.status === 'OOS' || l.status === 'BACKORDERED' || l.status === 'SUBSTITUTED',
    );
    const decision = decisionByOrder.get(o.orderId);
    return {
      orderId: o.orderId,
      externalOrderRef: o.externalOrderRef,
      channel: o.channel as Channel,
      preferredNodeId: o.preferredNodeId,
      status: o.status as OrderStatus,
      slaPromisedAt: o.slaPromisedAt,
      customerPostcode: o.customerPostcode,
      oosLineCount: oos.length,
      lineCount: lines.length,
      oosSkus: oos.map((l) => l.sku),
      decisionType: (decision?.decisionType as DecisionType) ?? null,
      marginImpactEur: decision?.estimatedMarginImpactEur ?? null,
      createdAt: o.createdAt,
    };
  });
}

export default async function QueuePage() {
  const rows = await fetchQueue();

  if (rows.length === 0) {
    return (
      <div className="max-w-3xl mx-auto">
        <EmptyState
          icon="📦"
          title="No orders yet"
          description="Seed demo data to populate the queue with 5 scenarios that exercise every decision path."
          action={<SeedButton />}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1
            className="font-extrabold"
            style={{ fontSize: 24, color: 'var(--navy)', letterSpacing: '-0.03em' }}
          >
            Orders Queue
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
            {rows.length} order{rows.length === 1 ? '' : 's'} in scope ·{' '}
            {rows.filter((r) => r.status === 'NEW').length} awaiting evaluation
          </p>
        </div>
        <EvaluateAllButton
          newOrderIds={rows.filter((r) => r.status === 'NEW').map((r) => r.orderId)}
          allOrderIds={rows.map((r) => r.orderId)}
        />
      </div>

      <div
        style={{
          background: 'var(--surface2)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
        }}
      >
        <table className="w-full">
          <thead>
            <tr style={{ background: 'var(--surface)' }}>
              {['Order Ref', 'Channel', 'Node', 'Lines', 'OOS Items', 'Decision', 'SLA Risk', 'Margin', 'Status', 'Time'].map(
                (h) => (
                  <th
                    key={h}
                    className="uppercase-label px-4 py-3 text-left"
                    style={{ borderBottom: '1px solid var(--border)' }}
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const risk = slaRiskFromTimestamps(r.slaPromisedAt);
              return (
                <tr
                  key={r.orderId}
                  className="hover:bg-[var(--sky)] cursor-pointer transition-colors"
                  style={{
                    borderBottom: i === rows.length - 1 ? 'none' : '1px solid var(--border)',
                  }}
                >
                  <td className="px-4 py-[13px]">
                    <Link
                      href={`/orders/${r.orderId}`}
                      className="font-bold text-[13px]"
                      style={{ color: 'var(--navy)' }}
                    >
                      {r.externalOrderRef}
                    </Link>
                  </td>
                  <td className="px-4 py-[13px]">
                    <ChannelBadge channel={r.channel} />
                  </td>
                  <td className="px-4 py-[13px] text-[13px]" style={{ color: 'var(--navy)' }}>
                    {r.preferredNodeId}
                  </td>
                  <td className="px-4 py-[13px] text-[13px]" style={{ color: 'var(--navy)' }}>
                    {r.lineCount}
                  </td>
                  <td className="px-4 py-[13px] text-[12px]" style={{ color: 'var(--muted)' }}>
                    {r.oosSkus.length > 0 ? r.oosSkus.join(', ') : '—'}
                  </td>
                  <td className="px-4 py-[13px]">
                    {r.decisionType ? <DecisionTypeBadge type={r.decisionType} /> : '—'}
                  </td>
                  <td className="px-4 py-[13px]">
                    <SlaRiskBadge risk={risk} />
                  </td>
                  <td
                    className="px-4 py-[13px] text-[13px] font-medium"
                    style={{
                      color:
                        (r.marginImpactEur ?? 0) < 0
                          ? 'var(--red)'
                          : 'var(--navy)',
                    }}
                  >
                    {formatEur(r.marginImpactEur)}
                  </td>
                  <td className="px-4 py-[13px]">
                    <OrderStatusBadge status={r.status} />
                  </td>
                  <td
                    className="px-4 py-[13px] text-[12px]"
                    style={{ color: 'var(--muted)' }}
                  >
                    {formatRelative(r.createdAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
