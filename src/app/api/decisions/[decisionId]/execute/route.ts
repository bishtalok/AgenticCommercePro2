import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { decisionRecords } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { ok, fail, getRole, ROLES, requireRole } from '@/lib/api/helpers';
import { writeAudit } from '@/lib/api/auditLog';
import { applyExecutionPlan } from '@/lib/adapters/omsAdapter';
import type { ExecutionPlan } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  _req: NextRequest,
  ctx: { params: Promise<{ decisionId: string }> },
) {
  const { decisionId } = await ctx.params;
  const role = await getRole();
  if (!requireRole(role, ROLES.OPS_ROLES)) {
    return fail('FORBIDDEN', 'Ops role required', 403);
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(decisionRecords)
    .where(eq(decisionRecords.decisionId, decisionId))
    .limit(1);
  if (rows.length === 0) return fail('NOT_FOUND', 'Decision not found', 404);
  const decision = rows[0];

  const plan = decision.executionPlan as ExecutionPlan;
  const result = await applyExecutionPlan(decision.orderId, plan);

  const newStatus = result.success ? 'EXECUTED' : 'FAILED';
  await db
    .update(decisionRecords)
    .set({ status: newStatus })
    .where(eq(decisionRecords.decisionId, decisionId));

  await writeAudit({
    orderId: decision.orderId,
    decisionId,
    eventType: 'EXECUTION_RESULT',
    payload: {
      success: result.success,
      error: result.error,
      plan: plan.summary,
    },
    actorRole: role,
  });

  if (!result.success) {
    return fail('EXECUTION_FAILED', result.error ?? 'Execution failed', 500);
  }
  return ok({ decisionId, status: newStatus });
}
