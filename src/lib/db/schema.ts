import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const orders = sqliteTable('orders', {
  orderId: text('order_id').primaryKey(),
  externalOrderRef: text('external_order_ref').unique().notNull(),
  channel: text('channel').notNull(),
  preferredNodeId: text('preferred_node_id').notNull(),
  customerPostcode: text('customer_postcode'),
  slaPromisedAt: text('sla_promised_at'),
  status: text('status').notNull().default('NEW'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const orderLines = sqliteTable('order_lines', {
  orderLineId: text('order_line_id').primaryKey(),
  orderId: text('order_id')
    .notNull()
    .references(() => orders.orderId),
  sku: text('sku').notNull(),
  qty: integer('qty').notNull(),
  unitPriceEur: real('unit_price_eur').notNull(),
  category: text('category').notNull(),
  doNotSubstitute: integer('do_not_substitute', { mode: 'boolean' })
    .notNull()
    .default(false),
  status: text('status').notNull().default('OK'),
});

export const products = sqliteTable('products', {
  sku: text('sku').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  attributes: text('attributes', { mode: 'json' }),
  substitutionGroupId: text('substitution_group_id'),
  isOtc: integer('is_otc', { mode: 'boolean' }).notNull().default(false),
  unitPriceEur: real('unit_price_eur').notNull(),
});

export const nodes = sqliteTable('nodes', {
  nodeId: text('node_id').primaryKey(),
  nodeType: text('node_type').notNull(),
  name: text('name').notNull(),
  postcode: text('postcode').notNull(),
  lat: real('lat').notNull(),
  lng: real('lng').notNull(),
  supportsShipFromStore: integer('supports_ship_from_store', { mode: 'boolean' })
    .notNull()
    .default(false),
  supportsClickCollect: integer('supports_click_collect', { mode: 'boolean' })
    .notNull()
    .default(false),
});

export const inventorySnapshots = sqliteTable('inventory_snapshots', {
  snapshotId: text('snapshot_id').primaryKey(),
  nodeId: text('node_id')
    .notNull()
    .references(() => nodes.nodeId),
  sku: text('sku').notNull(),
  availableQty: integer('available_qty').notNull(),
  status: text('status').notNull(),
  snapshotAt: text('snapshot_at').notNull(),
});

export const policyConfigs = sqliteTable('policy_configs', {
  policyId: text('policy_id').primaryKey(),
  version: integer('version').notNull(),
  effectiveFrom: text('effective_from').notNull(),
  rulesJson: text('rules_json', { mode: 'json' }).notNull(),
  createdBy: text('created_by').notNull(),
});

export const decisionRecords = sqliteTable('decision_records', {
  decisionId: text('decision_id').primaryKey(),
  orderId: text('order_id')
    .notNull()
    .references(() => orders.orderId),
  decisionVersion: integer('decision_version').notNull().default(1),
  decisionType: text('decision_type').notNull(),
  executionPlan: text('execution_plan', { mode: 'json' }).notNull(),
  reasons: text('reasons', { mode: 'json' }).notNull(),
  alternativesRejected: text('alternatives_rejected', { mode: 'json' }).notNull(),
  explanation: text('explanation').notNull(),
  expectedSlaAt: text('expected_sla_at'),
  estimatedMarginImpactEur: real('estimated_margin_impact_eur'),
  scoresJson: text('scores_json', { mode: 'json' }),
  status: text('status').notNull().default('RECOMMENDED'),
  isSimulation: integer('is_simulation', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const auditEvents = sqliteTable('audit_events', {
  auditId: text('audit_id').primaryKey(),
  decisionId: text('decision_id').references(() => decisionRecords.decisionId),
  orderId: text('order_id').references(() => orders.orderId),
  eventType: text('event_type').notNull(),
  payload: text('payload', { mode: 'json' }).notNull(),
  actorRole: text('actor_role'),
  createdAt: text('created_at').notNull(),
});
