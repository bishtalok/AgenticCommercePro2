import type { EngineContext, OrderStrategy } from './domain';
import type { DecisionScores, RejectedAlternative } from '@/lib/types';

export function buildExplanation(
  ctx: EngineContext,
  chosen: OrderStrategy,
  scores: DecisionScores,
): string {
  const oosLines = chosen.lineActions.filter(
    (a) => a.action === 'SUBSTITUTE' || a.action === 'ROUTE' || a.action === 'CANCEL' || a.action === 'DELAY',
  );
  const oosSkus = oosLines.map((a) => a.sku).join(', ');
  const fromNode = ctx.order.preferredNodeId;

  const parts: string[] = [];

  if (oosSkus) {
    parts.push(`${oosSkus} ${oosLines.length === 1 ? 'is' : 'are'} out of stock at ${fromNode}.`);
  }

  switch (chosen.decisionType) {
    case 'SUBSTITUTE': {
      const subs = chosen.lineActions.filter((a) => a.action === 'SUBSTITUTE');
      if (subs.length) {
        const subDescs = subs
          .map((s) => `${s.sku} → ${s.substituteSku}`)
          .join(', ');
        parts.push(`Substitution applied (${subDescs}) at the same fulfilment node.`);
      }
      break;
    }
    case 'ROUTE_TO_STORE': {
      const routes = chosen.lineActions.filter((a) => a.action === 'ROUTE');
      const targets = Array.from(new Set(routes.map((r) => r.toNodeId).filter(Boolean)));
      parts.push(
        `Routing to ${targets.join(', ')} maintains the original product and the delivery promise.`,
      );
      break;
    }
    case 'SPLIT': {
      const nodes = Array.from(new Set(chosen.fulfilmentNodes));
      parts.push(
        `Split fulfilment across ${nodes.length} nodes (${nodes.join(', ')}) to honour the order while staying within the split-shipment cap.`,
      );
      break;
    }
    case 'DELAY':
      parts.push(
        `No nearby stock; delaying delivery falls within the policy's delay tolerance.`,
      );
      break;
    case 'CANCEL':
      parts.push(
        `No viable substitute, route, or delay path within policy — cancel is the safest action.`,
      );
      break;
  }

  parts.push(
    `Margin impact ${chosen.marginImpactEur >= 0 ? '+' : ''}€${chosen.marginImpactEur.toFixed(2)}; weighted score ${(
      scores.weighted * 100
    ).toFixed(0)}%.`,
  );

  return parts.join(' ');
}

export function buildRejectedAlternatives(
  rejected: { strat: OrderStrategy; scores: DecisionScores }[],
): RejectedAlternative[] {
  return rejected.map(({ strat, scores }) => ({
    option: strat.label,
    decisionType: strat.decisionType,
    why: strat.feasible
      ? `Lower weighted score (${(scores.weighted * 100).toFixed(0)}%) — ${describeWhy(strat, scores)}`
      : strat.infeasibleReason || 'Not feasible under current policy',
    scores: {
      SAFETY: scores.SAFETY,
      TRUST: scores.TRUST,
      SLA: scores.SLA,
      MARGIN: scores.MARGIN,
    },
    marginImpactEur: strat.marginImpactEur,
  }));
}

function describeWhy(strat: OrderStrategy, scores: DecisionScores): string {
  const weakest = (
    ['SAFETY', 'TRUST', 'SLA', 'MARGIN'] as const
  ).reduce((acc, k) => (scores[k] < scores[acc] ? k : acc));
  const reasons: Record<string, string> = {
    SAFETY: 'safety/policy concern',
    TRUST: 'too much customer disruption (split or cancel weight)',
    SLA: 'SLA promise at risk',
    MARGIN: 'margin impact too high',
  };
  return reasons[weakest] || 'lower overall fit';
}
