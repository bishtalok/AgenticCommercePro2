import type { EngineContext, LineAction, OrderStrategy } from './domain';
import { findInventory, isSubstitutionAllowed } from './policyEngine';
import { findSubstitutes } from './substitutionEngine';
import { findStoresWithStock, projectedDelayedSla, routeCostDelta } from './fulfilmentEngine';
import type { ReasonCode } from '@/lib/types';

interface OosLineInfo {
  line: EngineContext['order']['lines'][number];
  available: number;
}

/**
 * Build all candidate strategies (feasible + infeasible) for the order.
 * Each strategy produces per-line actions and aggregate metrics.
 */
export function buildStrategies(
  ctx: EngineContext,
  oosLines: OosLineInfo[],
): OrderStrategy[] {
  const strategies: OrderStrategy[] = [];
  const okLines = ctx.order.lines.filter(
    (l) => !oosLines.some((o) => o.line.orderLineId === l.orderLineId),
  );
  const baselineSla = ctx.order.slaPromisedAt;

  // Helper: per-line "keep at preferred node" action (no margin impact)
  const keepActions: LineAction[] = okLines.map((l) => ({
    orderLineId: l.orderLineId,
    sku: l.sku,
    action: 'KEEP',
    fromNodeId: ctx.order.preferredNodeId,
    marginImpactEur: 0,
    reasons: [
      {
        code: 'IN_STOCK_AT_PREFERRED',
        detail: `${l.sku} fulfilled from ${ctx.order.preferredNodeId} (in stock)`,
      },
    ],
  }));

  // ───── Strategy A: SUBSTITUTE at preferred node ─────
  // Valid only if every OOS line has a substitute available at the preferred node.
  {
    const subActions: LineAction[] = [];
    let feasible = true;
    let infeasibleReason: string | undefined;
    const reasons: ReasonCode[] = [];

    for (const oos of oosLines) {
      const product = ctx.products.find((p) => p.sku === oos.line.sku);
      const allow = isSubstitutionAllowed(oos.line, product);
      if (!allow.allowed) {
        feasible = false;
        infeasibleReason = allow.reason?.detail;
        if (allow.reason) reasons.push(allow.reason);
        break;
      }
      const subs = findSubstitutes(ctx, oos.line);
      const subAtPref = subs.find(
        (s) => s.availableAtPreferredNode >= oos.line.qty,
      );
      if (!subAtPref) {
        feasible = false;
        infeasibleReason = `No substitute available at ${ctx.order.preferredNodeId} for ${oos.line.sku}`;
        break;
      }
      const margin = (subAtPref.unitPriceEur - oos.line.unitPriceEur) * oos.line.qty;
      subActions.push({
        orderLineId: oos.line.orderLineId,
        sku: oos.line.sku,
        action: 'SUBSTITUTE',
        fromNodeId: ctx.order.preferredNodeId,
        substituteSku: subAtPref.sku,
        substituteName: subAtPref.name,
        marginImpactEur: margin,
        reasons: [
          {
            code: 'SUB_SELECTED',
            detail: `${oos.line.sku} → ${subAtPref.sku} (${subAtPref.name}); price Δ ${subAtPref.priceDeltaPct.toFixed(1)}%`,
          },
        ],
      });
    }

    const lineActions = [...keepActions, ...subActions];
    const totalMargin = lineActions.reduce((s, a) => s + a.marginImpactEur, 0);
    strategies.push({
      decisionType: 'SUBSTITUTE',
      label: 'Substitute at preferred node',
      lineActions,
      fulfilmentNodes: [ctx.order.preferredNodeId],
      splitShipmentCount: 1,
      marginImpactEur: totalMargin,
      expectedSlaAt: baselineSla,
      feasible: feasible && oosLines.length > 0,
      infeasibleReason: feasible ? undefined : infeasibleReason,
      reasons,
    });
  }

  // ───── Strategy B: ROUTE_TO_STORE — single store fulfils all OOS lines ─────
  {
    let candidateStoreId: string | null = null;
    let storeName = '';
    let storeDistance = Infinity;

    // Find any single store that has all OOS SKUs in qty
    const storeStockMap = new Map<string, Map<string, number>>();
    for (const r of ctx.inventory) {
      if (!storeStockMap.has(r.nodeId)) storeStockMap.set(r.nodeId, new Map());
      storeStockMap.get(r.nodeId)!.set(r.sku, r.availableQty);
    }
    const stores = ctx.nodes.filter(
      (n) => n.nodeType === 'STORE' && n.nodeId !== ctx.order.preferredNodeId,
    );
    let bestStore: { nodeId: string; name: string; distanceKm: number } | null = null;
    for (const s of stores) {
      // honour channel gate
      if (ctx.order.channel === 'DELIVERY' && !s.supportsShipFromStore) continue;
      if (ctx.order.channel === 'CLICK_COLLECT' && !s.supportsClickCollect) continue;

      const stock = storeStockMap.get(s.nodeId) ?? new Map();
      const hasAll = oosLines.every((o) => (stock.get(o.line.sku) ?? 0) >= o.line.qty);
      if (!hasAll) continue;

      // distance via fulfilmentEngine (use a temp call to compute)
      const found = findStoresWithStock(ctx, oosLines[0].line, { sku: oosLines[0].line.sku });
      const match = found.find((f) => f.nodeId === s.nodeId);
      if (!match) continue;
      if (!bestStore || match.distanceKm < bestStore.distanceKm) {
        bestStore = { nodeId: s.nodeId, name: s.name, distanceKm: match.distanceKm };
      }
    }
    if (bestStore) {
      candidateStoreId = bestStore.nodeId;
      storeName = bestStore.name;
      storeDistance = bestStore.distanceKm;
    }

    const reasons: ReasonCode[] = [];
    let feasible = !!candidateStoreId && oosLines.length > 0;
    let infeasibleReason: string | undefined;
    let routeActions: LineAction[] = [];

    if (!feasible) {
      infeasibleReason = candidateStoreId
        ? undefined
        : 'No single store within radius has all required SKUs';
    } else {
      reasons.push({
        code: 'STORE_AVAILABLE',
        detail: `${storeName} (${storeDistance.toFixed(1)} km) has all OOS SKUs`,
      });
      const costDelta = routeCostDelta(ctx, 'STORE');
      routeActions = oosLines.map((oos) => ({
        orderLineId: oos.line.orderLineId,
        sku: oos.line.sku,
        action: 'ROUTE',
        fromNodeId: ctx.order.preferredNodeId,
        toNodeId: candidateStoreId!,
        marginImpactEur: costDelta,
        reasons: [
          {
            code: 'ROUTE_TO_STORE',
            detail: `${oos.line.sku} fulfilled from ${storeName}`,
          },
        ],
      }));
    }

    const lineActions = [...keepActions, ...routeActions];
    const totalMargin = lineActions.reduce((s, a) => s + a.marginImpactEur, 0);
    strategies.push({
      decisionType: 'ROUTE_TO_STORE',
      label: candidateStoreId ? `Route to ${storeName}` : 'Route to store',
      lineActions,
      fulfilmentNodes: candidateStoreId
        ? [ctx.order.preferredNodeId, candidateStoreId].filter(
            (n, i, arr) => arr.indexOf(n) === i,
          )
        : [],
      splitShipmentCount: keepActions.length > 0 && candidateStoreId ? 2 : 1,
      marginImpactEur: totalMargin,
      expectedSlaAt: baselineSla,
      feasible,
      infeasibleReason,
      reasons,
    });
  }

  // ───── Strategy C: SPLIT — best per-line plan, mix of substitute + route ─────
  {
    const splitActions: LineAction[] = [];
    const usedNodes = new Set<string>([ctx.order.preferredNodeId]);
    const reasons: ReasonCode[] = [];
    let feasible = true;
    let infeasibleReason: string | undefined;
    const cancelledLines: typeof oosLines = [];

    for (const oos of oosLines) {
      const product = ctx.products.find((p) => p.sku === oos.line.sku);
      const allow = isSubstitutionAllowed(oos.line, product);
      const subs = allow.allowed ? findSubstitutes(ctx, oos.line) : [];
      const subAtPref = subs.find((s) => s.availableAtPreferredNode >= oos.line.qty);
      const stores = findStoresWithStock(ctx, oos.line);

      if (subAtPref && (!stores.length || subAtPref.score >= 0.7)) {
        const margin = (subAtPref.unitPriceEur - oos.line.unitPriceEur) * oos.line.qty;
        splitActions.push({
          orderLineId: oos.line.orderLineId,
          sku: oos.line.sku,
          action: 'SUBSTITUTE',
          fromNodeId: ctx.order.preferredNodeId,
          substituteSku: subAtPref.sku,
          substituteName: subAtPref.name,
          marginImpactEur: margin,
          reasons: [
            {
              code: 'SUB_AT_PREF',
              detail: `${oos.line.sku} substituted with ${subAtPref.sku} at preferred node`,
            },
          ],
        });
      } else if (stores.length > 0) {
        const best = stores[0];
        usedNodes.add(best.nodeId);
        splitActions.push({
          orderLineId: oos.line.orderLineId,
          sku: oos.line.sku,
          action: 'ROUTE',
          fromNodeId: ctx.order.preferredNodeId,
          toNodeId: best.nodeId,
          marginImpactEur: routeCostDelta(ctx, 'STORE'),
          reasons: [
            {
              code: 'ROUTE_LINE_TO_STORE',
              detail: `${oos.line.sku} routed to ${best.name} (${best.distanceKm.toFixed(1)} km)`,
            },
          ],
        });
      } else if (subs.length > 0) {
        const best = subs[0];
        const fromNode = best.availableAtAnyNodeIds[0] ?? ctx.order.preferredNodeId;
        usedNodes.add(fromNode);
        const margin = (best.unitPriceEur - oos.line.unitPriceEur) * oos.line.qty;
        splitActions.push({
          orderLineId: oos.line.orderLineId,
          sku: oos.line.sku,
          action: 'SUBSTITUTE',
          fromNodeId: fromNode,
          substituteSku: best.sku,
          substituteName: best.name,
          marginImpactEur: margin,
          reasons: [
            {
              code: 'SUB_AT_OTHER_NODE',
              detail: `${oos.line.sku} substituted with ${best.sku} from ${fromNode}`,
            },
          ],
        });
      } else {
        cancelledLines.push(oos);
        splitActions.push({
          orderLineId: oos.line.orderLineId,
          sku: oos.line.sku,
          action: 'CANCEL',
          marginImpactEur: -oos.line.unitPriceEur * oos.line.qty,
          reasons: [
            {
              code: 'NO_PATH',
              detail: `No substitute or store route available for ${oos.line.sku}`,
            },
          ],
        });
      }
    }

    const splitCount = usedNodes.size;
    if (splitCount > ctx.policy.max_split_shipments) {
      feasible = false;
      infeasibleReason = `Required ${splitCount} shipments exceeds policy max of ${ctx.policy.max_split_shipments}`;
    }

    const lineActions = [...keepActions, ...splitActions];
    const totalMargin = lineActions.reduce((s, a) => s + a.marginImpactEur, 0);
    // SPLIT strategy is interesting only when usedNodes > 1 (otherwise it's already SUBSTITUTE/ROUTE)
    const isMeaningfulSplit = splitCount > 1;
    strategies.push({
      decisionType: 'SPLIT',
      label: `Split across ${splitCount} node${splitCount === 1 ? '' : 's'}`,
      lineActions,
      fulfilmentNodes: Array.from(usedNodes),
      splitShipmentCount: splitCount,
      marginImpactEur: totalMargin + (splitCount > 1 ? ctx.policy.fulfilment_costs.split_penalty_eur : 0),
      expectedSlaAt: baselineSla,
      feasible: feasible && isMeaningfulSplit && oosLines.length > 0,
      infeasibleReason: !isMeaningfulSplit
        ? 'Not a true split (single node would suffice)'
        : infeasibleReason,
      reasons,
    });
  }

  // ───── Strategy D: DELAY ─────
  {
    const allowDelay = ctx.policy.allow_delay !== false;
    const delayActions: LineAction[] = oosLines.map((oos) => ({
      orderLineId: oos.line.orderLineId,
      sku: oos.line.sku,
      action: 'DELAY',
      fromNodeId: ctx.order.preferredNodeId,
      marginImpactEur: ctx.policy.fulfilment_costs.delay_penalty_eur,
      reasons: [
        {
          code: 'BACKORDER',
          detail: `${oos.line.sku} backordered until next inventory replenishment`,
        },
      ],
    }));
    const lineActions = [...keepActions, ...delayActions];
    const expected = projectedDelayedSla(ctx, baselineSla);
    strategies.push({
      decisionType: 'DELAY',
      label: 'Delay / backorder',
      lineActions,
      fulfilmentNodes: [ctx.order.preferredNodeId],
      splitShipmentCount: 1,
      marginImpactEur: lineActions.reduce((s, a) => s + a.marginImpactEur, 0),
      expectedSlaAt: expected,
      feasible: allowDelay && oosLines.length > 0,
      infeasibleReason: allowDelay ? undefined : 'Delay not permitted by policy',
      reasons: [],
    });
  }

  // ───── Strategy E: CANCEL (always feasible as fallback) ─────
  {
    const cancelActions: LineAction[] = oosLines.map((oos) => ({
      orderLineId: oos.line.orderLineId,
      sku: oos.line.sku,
      action: 'CANCEL',
      marginImpactEur: -oos.line.unitPriceEur * oos.line.qty,
      reasons: [
        {
          code: 'CANCEL_LAST_RESORT',
          detail: `${oos.line.sku} cancelled — no viable alternative`,
        },
      ],
    }));
    const lineActions = [...keepActions, ...cancelActions];
    strategies.push({
      decisionType: 'CANCEL',
      label: 'Cancel impacted lines',
      lineActions,
      fulfilmentNodes: [ctx.order.preferredNodeId],
      splitShipmentCount: 1,
      marginImpactEur: lineActions.reduce((s, a) => s + a.marginImpactEur, 0),
      expectedSlaAt: baselineSla,
      feasible: oosLines.length > 0,
      reasons: [],
    });
  }

  return strategies;
}
