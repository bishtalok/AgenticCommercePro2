import { getDb } from '@/lib/db';
import {
  orders,
  orderLines,
  products,
  nodes,
  inventorySnapshots,
  policyConfigs,
  decisionRecords,
  auditEvents,
} from '@/lib/db/schema';
import {
  SEED_PRODUCTS,
  SEED_NODES,
  SEED_INVENTORY,
  SEED_INVENTORY_AT,
  SEED_ORDERS,
  SEED_POLICY,
} from './demoData';

function uuid() {
  return crypto.randomUUID();
}

export async function runSeed(): Promise<{
  orders: number;
  products: number;
  nodes: number;
  inventory: number;
  policy: number;
}> {
  const db = getDb();
  const now = new Date().toISOString();

  // Wipe transactional tables for an idempotent demo seed
  await db.delete(auditEvents);
  await db.delete(decisionRecords);
  await db.delete(orderLines);
  await db.delete(orders);
  await db.delete(inventorySnapshots);
  await db.delete(policyConfigs);
  await db.delete(products);
  await db.delete(nodes);

  // Products
  for (const p of SEED_PRODUCTS) {
    await db.insert(products).values({
      sku: p.sku,
      name: p.name,
      category: p.category,
      attributes: p.attributes,
      substitutionGroupId: p.substitutionGroupId,
      isOtc: p.isOtc,
      unitPriceEur: p.unitPriceEur,
    });
  }

  // Nodes
  for (const n of SEED_NODES) {
    await db.insert(nodes).values({
      nodeId: n.nodeId,
      nodeType: n.nodeType,
      name: n.name,
      postcode: n.postcode,
      lat: n.lat,
      lng: n.lng,
      supportsShipFromStore: n.supportsShipFromStore,
      supportsClickCollect: n.supportsClickCollect,
    });
  }

  // Inventory
  for (const inv of SEED_INVENTORY) {
    await db.insert(inventorySnapshots).values({
      snapshotId: uuid(),
      nodeId: inv.nodeId,
      sku: inv.sku,
      availableQty: inv.availableQty,
      status: inv.status,
      snapshotAt: SEED_INVENTORY_AT,
    });
  }

  // Policy v1
  await db.insert(policyConfigs).values({
    policyId: uuid(),
    version: 1,
    effectiveFrom: now,
    rulesJson: SEED_POLICY,
    createdBy: 'SYSTEM',
  });

  // Orders + Lines
  for (const o of SEED_ORDERS) {
    const orderId = uuid();
    await db.insert(orders).values({
      orderId,
      externalOrderRef: o.externalOrderRef,
      channel: o.channel,
      preferredNodeId: o.preferredNodeId,
      customerPostcode: o.customerPostcode,
      slaPromisedAt: o.slaPromisedAt,
      status: 'NEW',
      createdAt: now,
      updatedAt: now,
    });

    for (const line of o.lines) {
      await db.insert(orderLines).values({
        orderLineId: uuid(),
        orderId,
        sku: line.sku,
        qty: line.qty,
        unitPriceEur: line.unitPriceEur,
        category: line.category,
        doNotSubstitute: line.doNotSubstitute,
        status: 'OK',
      });
    }
  }

  return {
    orders: SEED_ORDERS.length,
    products: SEED_PRODUCTS.length,
    nodes: SEED_NODES.length,
    inventory: SEED_INVENTORY.length,
    policy: 1,
  };
}
