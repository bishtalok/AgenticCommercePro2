import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import {
  orders,
  orderLines,
  decisionRecords,
  inventorySnapshots,
  auditEvents,
} from '@/lib/db/schema';
import { eq, desc, and, inArray } from 'drizzle-orm';
import { ok, fail } from '@/lib/api/helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await ctx.params;
  const db = getDb();
  const orderRow = await db
    .select()
    .from(orders)
    .where(eq(orders.orderId, orderId))
    .limit(1);
  if (orderRow.length === 0) return fail('NOT_FOUND', 'Order not found', 404);

  const lines = await db
    .select()
    .from(orderLines)
    .where(eq(orderLines.orderId, orderId));

  const skus = Array.from(new Set(lines.map((l) => l.sku)));
  const inv = skus.length
    ? await db.select().from(inventorySnapshots).where(inArray(inventorySnapshots.sku, skus))
    : [];

  const decisions = await db
    .select()
    .from(decisionRecords)
    .where(eq(decisionRecords.orderId, orderId))
    .orderBy(desc(decisionRecords.decisionVersion));

  const audit = await db
    .select()
    .from(auditEvents)
    .where(eq(auditEvents.orderId, orderId))
    .orderBy(desc(auditEvents.createdAt));

  return ok({
    order: orderRow[0],
    lines,
    inventory: inv,
    decisions,
    auditEvents: audit,
  });
}
