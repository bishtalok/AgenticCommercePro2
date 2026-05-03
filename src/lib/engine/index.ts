import type { EngineContext, OrderStrategy } from './domain';
import { assessOos, isInventoryStale } from './policyEngine';
import { buildStrategies } from './strategies';
import { scoreStrategy } from './scoringEngine';
import { buildExplanation, buildRejectedAlternatives } from './explainability';
import type {
  DecisionResult,
  ExecutionPlan,
  ReasonCode,
} from '@/lib/types';

export interface EvaluateResult {
  decision: DecisionResult | null;
  noActionReason?: string;
  manualReview?: boolean;
}

const MIN_SCORE_AUTO = 0.3;

export function evaluateOrder(ctx: EngineContext): EvaluateResult {
  const oosAssessments = assessOos(ctx);
  const impacted = oosAssessments.filter((a) => a.isOos);

  if (impacted.length === 0) {
    return { decision: null, noActionReason: 'NO_OOS' };
  }

  const stale = isInventoryStale(
    ctx.inventory,
    ctx.policy.inventory_stale_threshold_min,
    ctx.now,
  );

  const oosLines = impacted.map((a) => ({
    line: a.line,
    available: a.preferredAvailable,
  }));

  const strategies = buildStrategies(ctx, oosLines);

  // Score every feasible strategy
  const scored = strategies.map((s) => ({
    strat: s,
    scores: scoreStrategy(s, ctx),
  }));

  const feasible = scored.filter((x) => x.strat.feasible);
  if (feasible.length === 0) {
    return { decision: null, manualReview: true, noActionReason: 'NO_FEASIBLE_STRATEGY' };
  }

  feasible.sort((a, b) => b.scores.weighted - a.scores.weighted);
  const winner = feasible[0];

  if (winner.scores.weighted < MIN_SCORE_AUTO) {
    return { decision: null, manualReview: true, noActionReason: 'BELOW_AUTO_THRESHOLD' };
  }

  const rejected = scored.filter((x) => x !== winner);

  const reasons: ReasonCode[] = collectReasons(impacted, winner.strat, stale);
  const explanation = buildExplanation(ctx, winner.strat, winner.scores);
  const alternativesRejected = buildRejectedAlternatives(rejected);

  const executionPlan: ExecutionPlan = {
    summary: winner.strat.label,
    lines: winner.strat.lineActions.map((a) => ({
      orderLineId: a.orderLineId,
      sku: a.sku,
      action: a.action,
      fromNodeId: a.fromNodeId,
      toNodeId: a.toNodeId,
      substituteSku: a.substituteSku,
      notes: a.notes,
    })),
    fulfilmentNodes: winner.strat.fulfilmentNodes,
    splitShipmentCount: winner.strat.splitShipmentCount,
  };

  const decision: DecisionResult = {
    decisionType: winner.strat.decisionType,
    executionPlan,
    reasons,
    alternativesRejected,
    explanation,
    expectedSlaAt: winner.strat.expectedSlaAt,
    estimatedMarginImpactEur: round2(winner.strat.marginImpactEur),
    scores: winner.scores,
    status: 'RECOMMENDED',
  };

  return { decision };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function collectReasons(
  impacted: ReturnType<typeof assessOos>,
  strat: OrderStrategy,
  stale: boolean,
): ReasonCode[] {
  const out: ReasonCode[] = [];
  for (const a of impacted) {
    out.push(...a.reasons);
  }
  if (stale) {
    out.push({
      code: 'INVENTORY_STALE',
      detail:
        'Inventory snapshot exceeds the policy freshness threshold; using conservative scoring',
    });
  }
  for (const a of strat.lineActions) {
    out.push(...a.reasons);
  }
  out.push(...strat.reasons);
  // de-dupe by code+detail
  const seen = new Set<string>();
  return out.filter((r) => {
    const k = `${r.code}|${r.detail}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export * from './domain';
