import type { AuditEventType } from '@/lib/types';
import { formatDateTime } from '@/lib/format';

interface AuditEvt {
  auditId: string;
  eventType: AuditEventType;
  payload: unknown;
  actorRole: string | null;
  createdAt: string;
}

const COLOR: Record<AuditEventType, string> = {
  OBSERVED: 'var(--blue)',
  RULE_APPLIED: 'var(--navy)',
  ALT_REJECTED: 'var(--amber)',
  DECISION_MADE: 'var(--green)',
  EXECUTION_RESULT: 'var(--green)',
  OVERRIDE: 'var(--purple)',
};

function summary(evt: AuditEvt): string {
  const p = evt.payload as Record<string, unknown>;
  switch (evt.eventType) {
    case 'OBSERVED':
      return p.lineCount ? `Observed ${p.lineCount} line(s)` : 'Observed order';
    case 'RULE_APPLIED':
      return `${p.code ?? 'Rule'}: ${p.detail ?? ''}`;
    case 'ALT_REJECTED':
      return `Rejected: ${p.option ?? ''} — ${p.why ?? ''}`;
    case 'DECISION_MADE':
      return p.manualReview
        ? `Routed to manual review: ${p.reason ?? ''}`
        : `Decided: ${p.decisionType ?? ''}`;
    case 'EXECUTION_RESULT':
      return p.success ? `Executed: ${p.plan ?? ''}` : `Execution failed: ${p.error ?? ''}`;
    case 'OVERRIDE':
      return `Override → ${p.newDecisionType ?? ''}: ${p.reason ?? ''}`;
    default:
      return evt.eventType;
  }
}

export default function DecisionTimeline({ events }: { events: AuditEvt[] }) {
  if (events.length === 0) {
    return (
      <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
        No decision trace yet — run evaluation on this order.
      </div>
    );
  }
  // Show oldest first
  const sorted = [...events].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return (
    <div className="relative">
      <div
        style={{
          position: 'absolute',
          left: 9,
          top: 8,
          bottom: 8,
          width: 1,
          background: 'var(--border)',
        }}
      />
      <div className="flex flex-col gap-3">
        {sorted.map((evt) => (
          <div key={evt.auditId} className="flex gap-3 items-start">
            <div
              className="shrink-0 mt-1.5"
              style={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                background: COLOR[evt.eventType] ?? 'var(--muted)',
                boxShadow: '0 0 0 3px var(--bg)',
                position: 'relative',
                zIndex: 1,
              }}
              aria-hidden
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--muted)' }}>
                <span className="uppercase-label" style={{ color: COLOR[evt.eventType] }}>
                  {evt.eventType.replace('_', ' ')}
                </span>
                <span>·</span>
                <span>{formatDateTime(evt.createdAt)}</span>
                {evt.actorRole && (
                  <>
                    <span>·</span>
                    <span>{evt.actorRole}</span>
                  </>
                )}
              </div>
              <div
                className="text-[12px] mt-0.5 break-words"
                style={{ color: 'var(--navy)' }}
              >
                {summary(evt)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
