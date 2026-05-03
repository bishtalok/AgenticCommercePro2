import { getDb } from '@/lib/db';
import { auditEvents } from '@/lib/db/schema';
import type { AuditEventType } from '@/lib/types';

export interface AuditWriteParams {
  decisionId?: string | null;
  orderId?: string | null;
  eventType: AuditEventType;
  payload: Record<string, unknown>;
  actorRole?: string | null;
}

export async function writeAudit(params: AuditWriteParams): Promise<void> {
  const db = getDb();
  await db.insert(auditEvents).values({
    auditId: crypto.randomUUID(),
    decisionId: params.decisionId ?? null,
    orderId: params.orderId ?? null,
    eventType: params.eventType,
    payload: params.payload,
    actorRole: params.actorRole ?? 'SYSTEM',
    createdAt: new Date().toISOString(),
  });
}
