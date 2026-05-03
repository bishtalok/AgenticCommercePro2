import type { EngineContext, OrderStrategy } from './domain';
import type { DecisionScores, PriorityDimension } from '@/lib/types';

/**
 * Position-based weight for a priority dimension (per PRD).
 * Position 0 → 1.0, 1 → 0.8, 2 → 0.6, 3 → 0.4
 */
export function priorityWeight(
  dim: PriorityDimension,
  priorityOrder: PriorityDimension[],
): number {
  const idx = priorityOrder.indexOf(dim);
  if (idx < 0) return 0.4;
  return [1.0, 0.8, 0.6, 0.4][idx] ?? 0.4;
}

function safetyScore(strat: OrderStrategy): number {
  // 1.0 unless the strategy involves a restricted-category substitution.
  // The substitution engine already filters those out, so default 1.0 here
  // and downgrade to 0.0 for an explicit unsafe flag.
  return strat.lineActions.some((a) => a.notes === 'UNSAFE') ? 0 : 1;
}

function trustScore(strat: OrderStrategy, ctx: EngineContext): number {
  const maxSplits = ctx.policy.max_split_shipments;
  const splitPenalty = Math.min(1, strat.splitShipmentCount / Math.max(1, maxSplits));
  const cancelLines = strat.lineActions.filter((a) => a.action === 'CANCEL').length;
  const totalLines = ctx.order.lines.length;
  const cancelPenalty = totalLines > 0 ? cancelLines / totalLines : 0;
  const subWorseFlag = strat.lineActions.some(
    (a) => a.action === 'SUBSTITUTE' && (a.marginImpactEur ?? 0) > 0.5,
  );
  const subPenalty = subWorseFlag ? 0.15 : 0;
  return Math.max(0, 1 - splitPenalty * 0.5 - cancelPenalty - subPenalty);
}

function slaScore(strat: OrderStrategy, ctx: EngineContext): number {
  const promised = ctx.order.slaPromisedAt
    ? new Date(ctx.order.slaPromisedAt).getTime()
    : null;
  if (!promised || !strat.expectedSlaAt) return 0.7;
  const expected = new Date(strat.expectedSlaAt).getTime();
  if (expected <= promised) return 1;
  // Linear decay over a 48h slip window.
  const slipMs = expected - promised;
  const slipHours = slipMs / 3600000;
  return Math.max(0, 1 - slipHours / 48);
}

function marginScore(strat: OrderStrategy, ctx: EngineContext): number {
  // marginImpactEur is negative-good (the more negative, the worse).
  // Ratio against total order value, clamped to [0,1].
  const orderValue = ctx.order.lines.reduce(
    (s, l) => s + l.qty * l.unitPriceEur,
    1e-6,
  );
  const ratio = -strat.marginImpactEur / orderValue;
  return Math.max(0, Math.min(1, 1 - ratio));
}

export function scoreStrategy(strat: OrderStrategy, ctx: EngineContext): DecisionScores {
  const SAFETY = safetyScore(strat);
  const TRUST = trustScore(strat, ctx);
  const SLA = slaScore(strat, ctx);
  const MARGIN = marginScore(strat, ctx);

  const order = ctx.policy.priority_order;
  const totalWeight =
    priorityWeight('SAFETY', order) +
    priorityWeight('TRUST', order) +
    priorityWeight('SLA', order) +
    priorityWeight('MARGIN', order);

  const weighted =
    (SAFETY * priorityWeight('SAFETY', order) +
      TRUST * priorityWeight('TRUST', order) +
      SLA * priorityWeight('SLA', order) +
      MARGIN * priorityWeight('MARGIN', order)) /
    totalWeight;

  return { SAFETY, TRUST, SLA, MARGIN, weighted };
}
