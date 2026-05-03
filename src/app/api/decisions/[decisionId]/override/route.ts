import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { decisionRecords } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import { ok, fail, getRole, ROLES, requireRole } from '@/lib/api/helpers';
import { writeAudit } from '@/lib/api/auditLog';
import type { DecisionType, ExecutionPlan } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface OverrideBody {
  newDecisionType: DecisionType;
  reason: string;
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ decisionId: string }> },
) {
  const { decisionId } = await ctx.params;
  let body: OverrideBody;
  try {
    body = await req.json();
  } catch {
    return fail('INVALID_JSON', 'Body must be JSON');
  }
  if (!body.newDecisionType || !body.reason) {
    return fail('INVALID_INPUT', 'newDecisionType and reason are required');
  }

  const role = await getRole();
  if (!requireRole(role, ROLES.OPS_ROLES)) {
    return fail('FORBIDDEN', 'Ops role required', 403);
  }
  if (body.newDecisionType === 'CANCEL' && !requireRole(role, ROLES.ADMIN_ROLES)) {
    return fail('FORBIDDEN', 'Admin required to override to CANCEL', 403);
  }

  const db = getDb();
  const existing = await db
    .select()
    .from(decisionRecords)
    .where(eq(decisionRecords.decisionId, decisionId))
    .limit(1);
  if (existing.length === 0) return fail('NOT_FOUND', 'Decision not found', 404);
  const orig = existing[0];

  // Mark original as OVERRIDDEN
  await db
    .update(decisionRecords)
    .set({ status: 'OVERRIDDEN' })
    .where(eq(decisionRecords.decisionId, decisionId));

  const versions = await db
    .select({ v: decisionRecords.decisionVersion })
    .from(decisionRecords)
    .where(eq(decisionRecords.orderId, orig.orderId))
    .orderBy(desc(decisionRecords.decisionVersion))
    .limit(1);
  const newVersion = (versions[0]?.v ?? 0) + 1;

  const newDecisionId = crypto.randomUUID();
  const now = new Date().toISOString();
  // Build a minimal execution plan reflecting the override choice.
  const stubPlan: ExecutionPlan = {
    summary: `Operator override → ${body.newDecisionType}`,
    lines:
      body.newDecisionType === 'CANCEL'
        ? (orig.executionPlan as ExecutionPlan).lines.map((l) => ({
            ...l,
            action: 'CANCEL' as const,
          }))
        : (orig.executionPlan as ExecutionPlan).lines,
    fulfilmentNodes: (orig.executionPlan as ExecutionPlan).fulfilmentNodes,
    splitShipmentCount: (orig.executionPlan as ExecutionPlan).splitShipmentCount,
  };

  await db.insert(decisionRecords).values({
    decisionId: newDecisionId,
    orderId: orig.orderId,
    decisionVersion: newVersion,
    decisionType: body.newDecisionType,
    executionPlan: stubPlan,
    reasons: [{ code: 'OPERATOR_OVERRIDE', detail: body.reason }],
    alternativesRejected: [],
    explanation: `Operator (${role}) overrode the recommended decision. Reason: ${body.reason}`,
    expectedSlaAt: orig.expectedSlaAt,
    estimatedMarginImpactEur: orig.estimatedMarginImpactEur,
    scoresJson: orig.scoresJson,
    status: 'APPROVED',
    isSimulation: false,
    createdAt: now,
  });

  await writeAudit({
    orderId: orig.orderId,
    decisionId: newDecisionId,
    eventType: 'OVERRIDE',
    payload: {
      previousDecisionId: decisionId,
      previousDecisionType: orig.decisionType,
      newDecisionType: body.newDecisionType,
      reason: body.reason,
    },
    actorRole: role,
  });

  return ok({ decisionId: newDecisionId, version: newVersion, status: 'APPROVED' });
}
