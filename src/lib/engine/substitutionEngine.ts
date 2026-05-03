import type { EngineContext, EngineOrderLine, EngineProduct } from './domain';
import { findInventory } from './policyEngine';
import type { ReasonCode } from '@/lib/types';

export interface SubstituteCandidate {
  sku: string;
  name: string;
  unitPriceEur: number;
  availableAtPreferredNode: number;
  availableAtAnyNodeIds: string[];
  attributesMatch: boolean;
  priceDeltaPct: number;
  score: number;
  reasons: ReasonCode[];
}

/**
 * Find substitution candidates for an OOS line. Only candidates within the
 * same substitution_group_id and within the policy price band are returned.
 * Sorted by composite score (availability > attribute match > price proximity).
 */
export function findSubstitutes(
  ctx: EngineContext,
  line: EngineOrderLine,
): SubstituteCandidate[] {
  const original = ctx.products.find((p) => p.sku === line.sku);
  if (!original || !original.substitutionGroupId) return [];

  const tolerance = ctx.policy.price_band_tolerance_pct / 100;
  const maxPrice = original.unitPriceEur * (1 + tolerance);

  const groupMembers = ctx.products.filter(
    (p) => p.sku !== line.sku && p.substitutionGroupId === original.substitutionGroupId,
  );

  const candidates: SubstituteCandidate[] = [];
  for (const cand of groupMembers) {
    const reasons: ReasonCode[] = [];

    if (cand.unitPriceEur > maxPrice) {
      reasons.push({
        code: 'SUB_PRICE_OUT_OF_BAND',
        detail: `${cand.sku} priced €${cand.unitPriceEur.toFixed(2)}, exceeds +${ctx.policy.price_band_tolerance_pct}% tolerance`,
      });
      continue;
    }

    const attributesMatch = matchAttributes(original, cand);
    if (!attributesMatch) {
      reasons.push({
        code: 'SUB_ATTRIBUTE_MISMATCH',
        detail: `${cand.sku} does not match required attributes (e.g., fragranceFree)`,
      });
      continue;
    }

    const prefInv = findInventory(ctx.inventory, ctx.order.preferredNodeId, cand.sku);
    const availableAtPref = prefInv?.availableQty ?? 0;

    const otherNodes = ctx.inventory
      .filter(
        (r) =>
          r.sku === cand.sku &&
          r.nodeId !== ctx.order.preferredNodeId &&
          r.availableQty >= line.qty,
      )
      .map((r) => r.nodeId);

    if (availableAtPref < line.qty && otherNodes.length === 0) {
      reasons.push({
        code: 'SUB_NO_STOCK',
        detail: `${cand.sku} not stocked at any node with required qty`,
      });
      continue;
    }

    const priceDeltaPct =
      ((cand.unitPriceEur - original.unitPriceEur) / original.unitPriceEur) * 100;

    const availabilityScore =
      availableAtPref >= line.qty ? 1.0 : otherNodes.length > 0 ? 0.65 : 0;
    const attrScore = attributesMatch ? 1 : 0.5;
    const priceScore = 1 - Math.min(1, Math.max(0, priceDeltaPct / 100));

    const score =
      availabilityScore * 0.55 + attrScore * 0.25 + priceScore * 0.2;

    reasons.push({
      code: 'SUB_CANDIDATE',
      detail: `${cand.sku} (${cand.name}) — same group, within price band`,
    });

    candidates.push({
      sku: cand.sku,
      name: cand.name,
      unitPriceEur: cand.unitPriceEur,
      availableAtPreferredNode: availableAtPref,
      availableAtAnyNodeIds:
        availableAtPref >= line.qty ? [ctx.order.preferredNodeId] : otherNodes,
      attributesMatch,
      priceDeltaPct,
      score,
      reasons,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

function matchAttributes(orig: EngineProduct, cand: EngineProduct): boolean {
  const oAttr = orig.attributes ?? {};
  const cAttr = cand.attributes ?? {};
  if (oAttr.fragranceFree === true && cAttr.fragranceFree !== true) return false;
  if (oAttr.restricted === true && cAttr.restricted !== false) return false;
  return true;
}
