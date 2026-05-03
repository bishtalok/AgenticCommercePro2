import { getDb } from '@/lib/db';
import { orders, orderLines } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import type { ExecutionPlan } from '@/lib/types';

/**
 * Mock OMS adapter — applies an execution plan to the local order tables.
 * In production this would call the real Boots OMS over a queue/API.
 */
export async function applyExecutionPlan(
  orderId: string,
  plan: ExecutionPlan,
): Promise<{ success: boolean; error?: string }> {
  const db = getDb();
  const now = new Date().toISOString();

  try {
    for (const line of plan.lines) {
      const status =
        line.action === 'SUBSTITUTE'
          ? 'SUBSTITUTED'
          : line.action === 'CANCEL'
            ? 'CANCELLED'
            : line.action === 'DELAY'
              ? 'BACKORDERED'
              : 'OK';
      const updates: Record<string, unknown> = { status };
      if (line.action === 'SUBSTITUTE' && line.substituteSku) {
        updates.sku = line.substituteSku;
      }
      await db
        .update(orderLines)
        .set(updates)
        .where(eq(orderLines.orderLineId, line.orderLineId));
    }

    await db
      .update(orders)
      .set({ status: 'EXECUTED', updatedAt: now })
      .where(eq(orders.orderId, orderId));

    return { success: true };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : String(e) };
  }
}
