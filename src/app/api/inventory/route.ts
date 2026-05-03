import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { inventorySnapshots } from '@/lib/db/schema';
import { ok, fail } from '@/lib/api/helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface InvItem {
  nodeId: string;
  sku: string;
  availableQty: number;
  status: 'IN_STOCK' | 'LOW' | 'OUT' | 'UNKNOWN';
}

export async function POST(req: NextRequest) {
  let body: { snapshotAt?: string; items: InvItem[] };
  try {
    body = await req.json();
  } catch {
    return fail('INVALID_JSON', 'Body must be JSON');
  }
  if (!Array.isArray(body.items)) {
    return fail('INVALID_INPUT', 'items[] required');
  }

  const db = getDb();
  const at = body.snapshotAt ?? new Date().toISOString();
  for (const it of body.items) {
    if (!it.nodeId || !it.sku || typeof it.availableQty !== 'number' || !it.status) {
      return fail('INVALID_INPUT', 'Each item requires nodeId, sku, availableQty, status');
    }
    await db.insert(inventorySnapshots).values({
      snapshotId: crypto.randomUUID(),
      nodeId: it.nodeId,
      sku: it.sku,
      availableQty: it.availableQty,
      status: it.status,
      snapshotAt: at,
    });
  }
  return ok({ ingested: body.items.length, snapshotAt: at });
}
