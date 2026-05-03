import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { orders, decisionRecords } from '@/lib/db/schema';
import { ok, fail, buildEngineContextForOrder, getRole } from '@/lib/api/helpers';
import { writeAudit } from '@/lib/api/auditLog';
import { evaluateOrder } from '@/lib/engine';
import { eq, desc } from 'drizzle-orm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface EvaluateBody {
  orderId: string;
}

export async function POST(req: NextRequest) {
  let body: EvaluateBody;
  try {
    body = await req.json();
  } catch {
    return fail('INVALID_JSON', 'Body must be JSON');
  }
  if (!body.orderId) return fail('INVALID_INPUT', 'orderId required');

  const ctx = await buildEngineContextForOrder(body.orderId);
  if (!ctx) return fail('NOT_FOUND', 'Order not found', 404);

  const role = await getRole();
  const result = evaluateOrder(ctx);

  await writeAudit({
    orderId: body.orderId,
    eventType: 'OBSERVED',
    payload: {
      preferredNodeId: ctx.order.preferredNodeId,
      lineCount: ctx.order.lines.length,
    },
    actorRole: role,
  });

  if (!result.decision) {
    if (result.manualReview) {
      const db = getDb();
      await db
        .update(orders)
        .set({ status: 'MANUAL_REVIEW', updatedAt: new Date().toISOString() })
        .where(eq(orders.orderId, body.orderId));
      await writeAudit({
        orderId: body.orderId,
        eventType: 'DECISION_MADE',
        payload: { manualReview: true, reason: result.noActionReason },
        actorRole: role,
      });
      return ok({ decision: null, manualReview: true, reason: result.noActionReason });
    }
    return ok({ decision: null, reason: result.noActionReason ?? 'NO_ACTION' });
  }

  // Persist decision
  const db = getDb();
  const existing = await db
    .select({ v: decisionRecords.decisionVersion })
    .from(decisionRecords)
    .where(eq(decisionRecords.orderId, body.orderId))
    .orderBy(desc(decisionRecords.decisionVersion))
    .limit(1);
  const version = (existing[0]?.v ?? 0) + 1;
  const decisionId = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.insert(decisionRecords).values({
    decisionId,
    orderId: body.orderId,
    decisionVersion: version,
    decisionType: result.decision.decisionType,
    executionPlan: result.decision.executionPlan,
    reasons: result.decision.reasons,
    alternativesRejected: result.decision.alternativesRejected,
    explanation: result.decision.explanation,
    expectedSlaAt: result.decision.expectedSlaAt ?? null,
    estimatedMarginImpactEur: result.decision.estimatedMarginImpactEur,
    scoresJson: result.decision.scores,
    status: 'RECOMMENDED',
    isSimulation: false,
    createdAt: now,
  });

  await db
    .update(orders)
    .set({ status: 'IMPACTED', updatedAt: now })
    .where(eq(orders.orderId, body.orderId));

  // Audit each rule and rejected alt
  for (const r of result.decision.reasons) {
    await writeAudit({
      orderId: body.orderId,
      decisionId,
      eventType: 'RULE_APPLIED',
      payload: { code: r.code, detail: r.detail },
      actorRole: role,
    });
  }
  for (const alt of result.decision.alternativesRejected) {
    await writeAudit({
      orderId: body.orderId,
      decisionId,
      eventType: 'ALT_REJECTED',
      payload: alt as unknown as Record<string, unknown>,
      actorRole: role,
    });
  }
  await writeAudit({
    orderId: body.orderId,
    decisionId,
    eventType: 'DECISION_MADE',
    payload: {
      decisionType: result.decision.decisionType,
      explanation: result.decision.explanation,
      scores: result.decision.scores,
      marginImpactEur: result.decision.estimatedMarginImpactEur,
    },
    actorRole: role,
  });

  return ok({ decisionId, decision: result.decision, version });
}
