import type { EngineContext, EngineInventoryRow, EngineOrderLine } from './domain';
import type { ReasonCode } from '@/lib/types';

export interface OosAssessment {
  line: EngineOrderLine;
  preferredAvailable: number;
  isOos: boolean;
  reasons: ReasonCode[];
}

export function inventoryStaleMinutes(snapshotAt: string, now: Date): number {
  const snap = new Date(snapshotAt).getTime();
  return Math.max(0, (now.getTime() - snap) / 60000);
}

export function isInventoryStale(
  rows: EngineInventoryRow[],
  staleThresholdMin: number,
  now: Date,
): boolean {
  if (rows.length === 0) return true;
  const newest = rows.reduce((acc, r) => Math.max(acc, new Date(r.snapshotAt).getTime()), 0);
  const ageMin = (now.getTime() - newest) / 60000;
  return ageMin > staleThresholdMin;
}

export function findInventory(
  rows: EngineInventoryRow[],
  nodeId: string,
  sku: string,
): EngineInventoryRow | undefined {
  return rows.find((r) => r.nodeId === nodeId && r.sku === sku);
}

/**
 * Step 1 of the engine: detect OOS at preferred fulfilment node.
 */
export function assessOos(ctx: EngineContext): OosAssessment[] {
  const { order, inventory } = ctx;
  return order.lines.map((line) => {
    const inv = findInventory(inventory, order.preferredNodeId, line.sku);
    const available = inv?.availableQty ?? 0;
    const reasons: ReasonCode[] = [];

    if (!inv) {
      reasons.push({
        code: 'INVENTORY_UNKNOWN',
        detail: `No inventory snapshot for ${line.sku} at ${order.preferredNodeId}`,
      });
      return { line, preferredAvailable: 0, isOos: true, reasons };
    }

    if (available < line.qty) {
      reasons.push({
        code: order.preferredNodeId.startsWith('DC') ? 'DC_OOS' : 'STORE_OOS',
        detail: `${line.sku} short at ${order.preferredNodeId}: need ${line.qty}, have ${available}`,
      });
      return { line, preferredAvailable: available, isOos: true, reasons };
    }

    return { line, preferredAvailable: available, isOos: false, reasons };
  });
}

/**
 * Returns true when this SKU may not be substituted under current policy.
 * Mirrors the "do_not_substitute" line-level flag and category-level rules.
 */
export function isSubstitutionAllowed(
  line: EngineOrderLine,
  product: { category: string; attributes?: Record<string, unknown> } | undefined,
): { allowed: boolean; reason?: ReasonCode } {
  if (line.doNotSubstitute) {
    return {
      allowed: false,
      reason: {
        code: 'DO_NOT_SUBSTITUTE_FLAG',
        detail: `Line marked do-not-substitute by customer or policy`,
      },
    };
  }
  if (product?.attributes?.['restricted'] === true) {
    return {
      allowed: false,
      reason: {
        code: 'CATEGORY_RESTRICTED',
        detail: `${product.category} is a restricted category — substitution not permitted`,
      },
    };
  }
  return { allowed: true };
}
