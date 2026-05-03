import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { orders, orderLines } from '@/lib/db/schema';
import { ok, fail } from '@/lib/api/helpers';
import { writeAudit } from '@/lib/api/auditLog';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const nodeId = searchParams.get('nodeId');
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '50', 10)));

  let rows = await db.select().from(orders);
  if (status) rows = rows.filter((r) => r.status === status);
  if (nodeId) rows = rows.filter((r) => r.preferredNodeId === nodeId);

  const total = rows.length;
  rows.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  const slice = rows.slice((page - 1) * limit, page * limit);

  // Attach line counts
  const ids = slice.map((r) => r.orderId);
  const allLines = ids.length
    ? await db.select().from(orderLines)
    : [];
  const linesByOrder = new Map<string, typeof allLines>();
  for (const l of allLines) {
    const arr = linesByOrder.get(l.orderId) ?? [];
    arr.push(l);
    linesByOrder.set(l.orderId, arr);
  }

  const enriched = slice.map((r) => {
    const lines = linesByOrder.get(r.orderId) ?? [];
    const oosLines = lines.filter((l) => l.status === 'OOS' || l.status === 'BACKORDERED');
    return {
      ...r,
      lineCount: lines.length,
      oosLineCount: oosLines.length,
      oosSkus: oosLines.map((l) => l.sku),
    };
  });

  return ok({ orders: enriched, total, page, limit });
}

interface IngestLine {
  sku: string;
  qty: number;
  unitPriceEur: number;
  category: string;
  doNotSubstitute?: boolean;
}

interface IngestPayload {
  externalOrderRef: string;
  channel: 'DELIVERY' | 'CLICK_COLLECT';
  preferredNodeId: string;
  customerPostcode?: string;
  slaPromisedAt?: string;
  lines: IngestLine[];
}

export async function POST(req: NextRequest) {
  let body: IngestPayload;
  try {
    body = (await req.json()) as IngestPayload;
  } catch {
    return fail('INVALID_JSON', 'Request body must be valid JSON');
  }
  if (!body.externalOrderRef || !body.channel || !body.preferredNodeId || !Array.isArray(body.lines) || body.lines.length === 0) {
    return fail('INVALID_INPUT', 'Missing required fields: externalOrderRef, channel, preferredNodeId, lines[]');
  }

  const db = getDb();
  // Idempotency: if externalOrderRef exists, return existing
  const existing = await db
    .select()
    .from(orders)
    .where(eq(orders.externalOrderRef, body.externalOrderRef))
    .limit(1);
  if (existing.length > 0) {
    return ok({ orderId: existing[0].orderId, idempotent: true });
  }

  const orderId = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.insert(orders).values({
    orderId,
    externalOrderRef: body.externalOrderRef,
    channel: body.channel,
    preferredNodeId: body.preferredNodeId,
    customerPostcode: body.customerPostcode ?? null,
    slaPromisedAt: body.slaPromisedAt ?? null,
    status: 'NEW',
    createdAt: now,
    updatedAt: now,
  });

  for (const line of body.lines) {
    await db.insert(orderLines).values({
      orderLineId: crypto.randomUUID(),
      orderId,
      sku: line.sku,
      qty: line.qty,
      unitPriceEur: line.unitPriceEur,
      category: line.category,
      doNotSubstitute: !!line.doNotSubstitute,
      status: 'OK',
    });
  }

  await writeAudit({
    orderId,
    eventType: 'OBSERVED',
    payload: { externalOrderRef: body.externalOrderRef, lines: body.lines.length },
  });

  return ok({ orderId, status: 'NEW' }, 201);
}
