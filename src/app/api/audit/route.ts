import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { auditEvents } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { ok, getRole, ROLES, requireRole, fail } from '@/lib/api/helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const role = await getRole();
  if (!requireRole(role, ROLES.AUDIT_ROLES)) {
    return fail('FORBIDDEN', 'Auditor role required', 403);
  }
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const orderId = searchParams.get('orderId');
  const decisionId = searchParams.get('decisionId');
  const eventType = searchParams.get('eventType');
  const limit = Math.min(500, parseInt(searchParams.get('limit') ?? '200', 10));

  let rows = await db.select().from(auditEvents).orderBy(desc(auditEvents.createdAt));
  if (orderId) rows = rows.filter((r) => r.orderId === orderId);
  if (decisionId) rows = rows.filter((r) => r.decisionId === decisionId);
  if (eventType) rows = rows.filter((r) => r.eventType === eventType);
  return ok({ events: rows.slice(0, limit), total: rows.length });
}
