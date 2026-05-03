import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import type { Role } from '@/lib/types';
import { getDb } from '@/lib/db';
import {
  inventorySnapshots,
  nodes,
  orders as ordersTable,
  orderLines as orderLinesTable,
  policyConfigs,
  products as productsTable,
} from '@/lib/db/schema';
import { desc, eq } from 'drizzle-orm';
import type { EngineContext, EngineOrder } from '@/lib/engine/domain';
import type { PolicyRules } from '@/lib/types';

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ...data, traceId: crypto.randomUUID() }, { status });
}

export function fail(
  code: string,
  userMessage: string,
  status = 400,
  extra: Record<string, unknown> = {},
) {
  return NextResponse.json(
    { error: { code, userMessage, traceId: crypto.randomUUID() }, ...extra },
    { status },
  );
}

export async function getRole(): Promise<Role> {
  const c = await cookies();
  const r = c.get('role')?.value as Role | undefined;
  return r ?? 'OPS_ADMIN';
}

export function requireRole(actual: Role, allowed: Role[]): boolean {
  return allowed.includes(actual);
}

const READ_ROLES: Role[] = ['OPS_ADMIN', 'OPS_USER', 'VIEWER', 'AUDITOR'];
const OPS_ROLES: Role[] = ['OPS_ADMIN', 'OPS_USER'];
const ADMIN_ROLES: Role[] = ['OPS_ADMIN'];
const AUDIT_ROLES: Role[] = ['OPS_ADMIN', 'OPS_USER', 'AUDITOR'];

export const ROLES = { READ_ROLES, OPS_ROLES, ADMIN_ROLES, AUDIT_ROLES };

export async function loadActivePolicy(): Promise<PolicyRules> {
  const db = getDb();
  const rows = await db
    .select()
    .from(policyConfigs)
    .orderBy(desc(policyConfigs.version))
    .limit(1);
  if (rows.length === 0) {
    throw new Error('No active policy — seed the database first');
  }
  return rows[0].rulesJson as PolicyRules;
}

export async function buildEngineContextForOrder(
  orderId: string,
  policyOverride?: Partial<PolicyRules>,
): Promise<EngineContext | null> {
  const db = getDb();
  const orderRow = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.orderId, orderId))
    .limit(1);
  if (orderRow.length === 0) return null;

  const lineRows = await db
    .select()
    .from(orderLinesTable)
    .where(eq(orderLinesTable.orderId, orderId));

  const productRows = await db.select().from(productsTable);
  const nodeRows = await db.select().from(nodes);
  const invRows = await db.select().from(inventorySnapshots);
  const policy = await loadActivePolicy();

  const order: EngineOrder = {
    orderId: orderRow[0].orderId,
    externalOrderRef: orderRow[0].externalOrderRef,
    channel: orderRow[0].channel as EngineOrder['channel'],
    preferredNodeId: orderRow[0].preferredNodeId,
    customerPostcode: orderRow[0].customerPostcode,
    slaPromisedAt: orderRow[0].slaPromisedAt,
    lines: lineRows.map((l) => ({
      orderLineId: l.orderLineId,
      sku: l.sku,
      qty: l.qty,
      unitPriceEur: l.unitPriceEur,
      category: l.category,
      doNotSubstitute: !!l.doNotSubstitute,
    })),
  };

  return {
    order,
    inventory: invRows.map((r) => ({
      nodeId: r.nodeId,
      sku: r.sku,
      availableQty: r.availableQty,
      status: r.status as 'IN_STOCK' | 'LOW' | 'OUT' | 'UNKNOWN',
      snapshotAt: r.snapshotAt,
    })),
    products: productRows.map((p) => ({
      sku: p.sku,
      name: p.name,
      category: p.category,
      unitPriceEur: p.unitPriceEur,
      substitutionGroupId: p.substitutionGroupId,
      isOtc: !!p.isOtc,
      attributes: (p.attributes as Record<string, unknown>) ?? {},
    })),
    nodes: nodeRows.map((n) => ({
      nodeId: n.nodeId,
      nodeType: n.nodeType as 'DC' | 'STORE',
      name: n.name,
      postcode: n.postcode,
      lat: n.lat,
      lng: n.lng,
      supportsShipFromStore: !!n.supportsShipFromStore,
      supportsClickCollect: !!n.supportsClickCollect,
    })),
    policy: { ...policy, ...(policyOverride ?? {}) },
    now: new Date(),
  };
}
