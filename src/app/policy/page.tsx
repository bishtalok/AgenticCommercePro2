import { getDb } from '@/lib/db';
import { policyConfigs } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { Card, CardBody } from '@/components/shared/Card';
import EmptyState from '@/components/shared/EmptyState';

export const dynamic = 'force-dynamic';

export default async function PolicyPage() {
  const db = getDb();
  const rows = await db
    .select()
    .from(policyConfigs)
    .orderBy(desc(policyConfigs.version))
    .limit(1);
  const policy = rows[0]?.rulesJson;

  return (
    <div className="max-w-3xl">
      <h1
        className="font-extrabold mb-1"
        style={{ fontSize: 24, color: 'var(--navy)', letterSpacing: '-0.03em' }}
      >
        Active Policy
      </h1>
      <p className="text-[13px] mb-6" style={{ color: 'var(--muted)' }}>
        Read-only snapshot of the active policy version. POST to /api/policy to publish a new
        version (admin only).
      </p>

      {policy ? (
        <Card>
          <CardBody>
            <pre
              className="text-[11px] p-4 overflow-auto"
              style={{
                background: 'var(--surface)',
                color: '#6ee7b7',
                borderRadius: 'var(--radius)',
                fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
                lineHeight: 1.55,
              }}
            >
              {JSON.stringify(policy, null, 2)}
            </pre>
          </CardBody>
        </Card>
      ) : (
        <EmptyState
          icon="📋"
          title="No policy seeded"
          description="Run /api/seed to populate the default policy (margin floor €1.50, max 2 splits, priority SAFETY > TRUST > SLA > MARGIN)."
        />
      )}
    </div>
  );
}
