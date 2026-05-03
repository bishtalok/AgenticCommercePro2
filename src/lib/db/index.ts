import 'server-only';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import path from 'path';
import fs from 'fs';

let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;
let _sqlite: Database.Database | null = null;

function ensureDir(p: string) {
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function initSchema(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      order_id TEXT PRIMARY KEY,
      external_order_ref TEXT UNIQUE NOT NULL,
      channel TEXT NOT NULL,
      preferred_node_id TEXT NOT NULL,
      customer_postcode TEXT,
      sla_promised_at TEXT,
      status TEXT NOT NULL DEFAULT 'NEW',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_lines (
      order_line_id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(order_id),
      sku TEXT NOT NULL,
      qty INTEGER NOT NULL,
      unit_price_eur REAL NOT NULL,
      category TEXT NOT NULL,
      do_not_substitute INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'OK'
    );

    CREATE TABLE IF NOT EXISTS products (
      sku TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      attributes TEXT,
      substitution_group_id TEXT,
      is_otc INTEGER NOT NULL DEFAULT 0,
      unit_price_eur REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS nodes (
      node_id TEXT PRIMARY KEY,
      node_type TEXT NOT NULL,
      name TEXT NOT NULL,
      postcode TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      supports_ship_from_store INTEGER NOT NULL DEFAULT 0,
      supports_click_collect INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS inventory_snapshots (
      snapshot_id TEXT PRIMARY KEY,
      node_id TEXT NOT NULL REFERENCES nodes(node_id),
      sku TEXT NOT NULL,
      available_qty INTEGER NOT NULL,
      status TEXT NOT NULL,
      snapshot_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policy_configs (
      policy_id TEXT PRIMARY KEY,
      version INTEGER NOT NULL,
      effective_from TEXT NOT NULL,
      rules_json TEXT NOT NULL,
      created_by TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS decision_records (
      decision_id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(order_id),
      decision_version INTEGER NOT NULL DEFAULT 1,
      decision_type TEXT NOT NULL,
      execution_plan TEXT NOT NULL,
      reasons TEXT NOT NULL,
      alternatives_rejected TEXT NOT NULL,
      explanation TEXT NOT NULL,
      expected_sla_at TEXT,
      estimated_margin_impact_eur REAL,
      scores_json TEXT,
      status TEXT NOT NULL DEFAULT 'RECOMMENDED',
      is_simulation INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      audit_id TEXT PRIMARY KEY,
      decision_id TEXT REFERENCES decision_records(decision_id),
      order_id TEXT REFERENCES orders(order_id),
      event_type TEXT NOT NULL,
      payload TEXT NOT NULL,
      actor_role TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_order_lines_order_id ON order_lines(order_id);
    CREATE INDEX IF NOT EXISTS idx_inv_node_sku ON inventory_snapshots(node_id, sku);
    CREATE INDEX IF NOT EXISTS idx_decisions_order_id ON decision_records(order_id);
    CREATE INDEX IF NOT EXISTS idx_audit_order_id ON audit_events(order_id);
    CREATE INDEX IF NOT EXISTS idx_audit_decision_id ON audit_events(decision_id);
  `);
}

export function getDb() {
  if (!_db) {
    const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'boots-roi.db');
    ensureDir(dbPath);
    _sqlite = new Database(dbPath);
    _sqlite.pragma('journal_mode = WAL');
    _sqlite.pragma('foreign_keys = ON');
    initSchema(_sqlite);
    _db = drizzle(_sqlite, { schema });
  }
  return _db;
}

export { schema };
