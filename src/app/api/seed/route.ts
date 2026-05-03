import { NextRequest } from 'next/server';
import { runSeed } from '@/lib/seed/runSeed';
import { ok, fail } from '@/lib/api/helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(_req: NextRequest) {
  try {
    const result = await runSeed();
    return ok({ seeded: true, counts: result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return fail('SEED_FAILED', msg, 500);
  }
}
