import { getDb } from '@/lib/db';
import { auditEvents, orders } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { Card, CardBody } from '@/components/shared/Card';
import EmptyState from '@/components/shared/EmptyState';
import AuditFilterList from '@/components/audit/AuditFilterList';
import type { AuditEventType } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AuditPage() {
  const db = getDb();
  const events = await db
    .select()
    .from(auditEvents)
    .orderBy(desc(auditEvents.createdAt))
    .limit(200);
  const allOrders = await db.select().from(orders);
  const refMap = new Map(allOrders.map((o) => [o.orderId, o.externalOrderRef]));

  if (events.length === 0) {
    return (
      <div className="max-w-3xl mx-auto">
        <EmptyState
          icon="📜"
          title="No audit events yet"
          description="Every decision and execution writes to the audit log. Run an evaluation from the queue to populate this view."
        />
      </div>
    );
  }

  const mapped = events.map((e) => ({
    auditId: e.auditId,
    eventType: e.eventType as AuditEventType,
    payload: e.payload,
    actorRole: e.actorRole,
    createdAt: e.createdAt,
    decisionId: e.decisionId,
    orderId: e.orderId,
    orderRef: e.orderId ? (refMap.get(e.orderId) ?? null) : null,
  }));

  return (
    <div className="max-w-[1100px]">
      <h1
        className="font-extrabold mb-1"
        style={{ fontSize: 24, color: 'var(--navy)', letterSpacing: '-0.03em' }}
      >
        Audit Log
      </h1>
      <p className="text-[13px] mb-6" style={{ color: 'var(--muted)' }}>
        {events.length} most recent events · append-only governance trail.
      </p>

      <Card>
        <CardBody>
          <AuditFilterList events={mapped} />
        </CardBody>
      </Card>
    </div>
  );
}
