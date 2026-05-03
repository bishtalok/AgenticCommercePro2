import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { decisionRecords, auditEvents } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import { ok, fail } from '@/lib/api/helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ decisionId: string }> },
) {
  const { decisionId } = await ctx.params;
  const db = getDb();
  const rows = await db
    .select()
    .from(decisionRecords)
    .where(eq(decisionRecords.decisionId, decisionId))
    .limit(1);
  if (rows.length === 0) return fail('NOT_FOUND', 'Decision not found', 404);

  const audit = await db
    .select()
    .from(auditEvents)
    .where(eq(auditEvents.decisionId, decisionId))
    .orderBy(desc(auditEvents.createdAt));

  return ok({ decision: rows[0], auditEvents: audit });
}
