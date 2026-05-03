import type { EngineContext, EngineOrderLine } from './domain';
import { haversineKm, postcodeToLatLng } from './geo';

export interface StoreCandidate {
  nodeId: string;
  name: string;
  distanceKm: number;
  availableQty: number;
  supportsShipFromStore: boolean;
  supportsClickCollect: boolean;
}

/**
 * Find stores within configured radius that have at least `line.qty` available
 * for the given SKU. For DELIVERY channel the store must support ship-from-store;
 * for CLICK_COLLECT it must support click-collect.
 */
export function findStoresWithStock(
  ctx: EngineContext,
  line: EngineOrderLine,
  options: { sku?: string; honourChannelGate?: boolean } = {},
): StoreCandidate[] {
  const sku = options.sku ?? line.sku;
  const honour = options.honourChannelGate ?? true;
  const customer = postcodeToLatLng(ctx.order.customerPostcode);
  const radiusKm = ctx.policy.store_search_radius_km;

  const result: StoreCandidate[] = [];
  for (const node of ctx.nodes) {
    if (node.nodeType !== 'STORE') continue;
    if (node.nodeId === ctx.order.preferredNodeId) continue;

    if (honour) {
      if (ctx.order.channel === 'DELIVERY' && !node.supportsShipFromStore) continue;
      if (ctx.order.channel === 'CLICK_COLLECT' && !node.supportsClickCollect) continue;
    }

    const inv = ctx.inventory.find((r) => r.nodeId === node.nodeId && r.sku === sku);
    if (!inv || inv.availableQty < line.qty) continue;

    const distanceKm = haversineKm(customer.lat, customer.lng, node.lat, node.lng);
    if (distanceKm > radiusKm) continue;

    result.push({
      nodeId: node.nodeId,
      name: node.name,
      distanceKm,
      availableQty: inv.availableQty,
      supportsShipFromStore: node.supportsShipFromStore,
      supportsClickCollect: node.supportsClickCollect,
    });
  }

  result.sort((a, b) => a.distanceKm - b.distanceKm);
  return result;
}

/**
 * Estimated incremental cost vs the baseline DC-ship route, for use by
 * margin impact calculations.
 */
export function routeCostDelta(
  ctx: EngineContext,
  fromNodeType: 'DC' | 'STORE',
): number {
  const c = ctx.policy.fulfilment_costs;
  return fromNodeType === 'STORE' ? c.store_ship_eur - c.dc_ship_eur : 0;
}

/**
 * Adds delivery_days from policy, returns ISO timestamp.
 */
export function projectedDelayedSla(
  ctx: EngineContext,
  baseSlaIso: string | null,
): string {
  const delayDays = 2; // default backorder buffer for prototype
  const start = baseSlaIso ? new Date(baseSlaIso) : ctx.now;
  const out = new Date(start.getTime() + delayDays * 24 * 60 * 60 * 1000);
  return out.toISOString();
}
