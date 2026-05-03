import { NextRequest } from 'next/server';
import { getDb } from '@/lib/db';
import { policyConfigs } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { ok, fail, getRole, ROLES, requireRole } from '@/lib/api/helpers';
import type { PolicyRules } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  const rows = await db
    .select()
    .from(policyConfigs)
    .orderBy(desc(policyConfigs.version))
    .limit(1);
  if (rows.length === 0) return fail('NOT_FOUND', 'No policy seeded', 404);
  return ok({ policy: rows[0] });
}

export async function POST(req: NextRequest) {
  const role = await getRole();
  if (!requireRole(role, ROLES.ADMIN_ROLES)) {
    return fail('FORBIDDEN', 'Admin role required', 403);
  }
  let body: PolicyRules;
  try {
    body = await req.json();
  } catch {
    return fail('INVALID_JSON', 'Body must be JSON');
  }
  const db = getDb();
  const latest = await db
    .select({ v: policyConfigs.version })
    .from(policyConfigs)
    .orderBy(desc(policyConfigs.version))
    .limit(1);
  const version = (latest[0]?.v ?? 0) + 1;
  const policyId = crypto.randomUUID();
  await db.insert(policyConfigs).values({
    policyId,
    version,
    effectiveFrom: new Date().toISOString(),
    rulesJson: body,
    createdBy: role,
  });
  return ok({ policyId, version }, 201);
}
