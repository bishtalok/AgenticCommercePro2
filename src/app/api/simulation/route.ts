import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { ok, fail, buildEngineContextForOrder, loadActivePolicy } from '@/lib/api/helpers';
import { evaluateOrder } from '@/lib/engine';
import type { PolicyRules, DecisionType } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface SimBody {
  policyOverride?: Partial<PolicyRules>;
}

interface PerOrderResult {
  orderId: string;
  externalOrderRef: string;
  decisionType: DecisionType | 'NO_ACTION' | 'MANUAL_REVIEW';
  marginImpactEur: number;
  expectedSlaAt: string | null;
  explanation: string;
}

export async function POST(req: NextRequest) {
  let body: SimBody = {};
  try {
    body = (await req.json()) as SimBody;
  } catch {
    body = {};
  }

  const db = getDb();
  const allOrders = await db.select().from(orders);
  const basePolicy = await loadActivePolicy();
  const effectivePolicy: PolicyRules = { ...basePolicy, ...(body.policyOverride ?? {}) };

  const perOrder: PerOrderResult[] = [];
  let cancelCount = 0;
  let manualCount = 0;
  let storeRoutedCount = 0;
  let totalMargin = 0;
  const distribution: Record<string, number> = {
    SUBSTITUTE: 0,
    ROUTE_TO_STORE: 0,
    SPLIT: 0,
    DELAY: 0,
    CANCEL: 0,
    NO_ACTION: 0,
    MANUAL_REVIEW: 0,
  };

  for (const o of allOrders) {
    const ctx = await buildEngineContextForOrder(o.orderId, effectivePolicy);
    if (!ctx) continue;
    const result = evaluateOrder(ctx);
    if (!result.decision) {
      const key = result.manualReview ? 'MANUAL_REVIEW' : 'NO_ACTION';
      distribution[key]++;
      if (result.manualReview) manualCount++;
      perOrder.push({
        orderId: o.orderId,
        externalOrderRef: o.externalOrderRef,
        decisionType: key,
        marginImpactEur: 0,
        expectedSlaAt: null,
        explanation: result.noActionReason ?? '',
      });
      continue;
    }
    const t = result.decision.decisionType;
    distribution[t]++;
    if (t === 'CANCEL') cancelCount++;
    if (t === 'ROUTE_TO_STORE' || t === 'SPLIT') storeRoutedCount++;
    totalMargin += result.decision.estimatedMarginImpactEur;
    perOrder.push({
      orderId: o.orderId,
      externalOrderRef: o.externalOrderRef,
      decisionType: t,
      marginImpactEur: result.decision.estimatedMarginImpactEur,
      expectedSlaAt: result.decision.expectedSlaAt,
      explanation: result.decision.explanation,
    });
  }

  const total = allOrders.length || 1;
  return ok({
    summary: {
      totalOrders: allOrders.length,
      cancelRatePct: (cancelCount / total) * 100,
      manualReviewRatePct: (manualCount / total) * 100,
      storeUtilisationRatePct: (storeRoutedCount / total) * 100,
      avgMarginImpactEur: totalMargin / total,
    },
    distribution,
    perOrder,
    policyApplied: effectivePolicy,
    isSimulation: true,
  });
}
