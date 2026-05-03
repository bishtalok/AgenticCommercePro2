'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { AuditEventType } from '@/lib/types';
import { formatDateTime } from '@/lib/format';

interface Props {
  event: {
    auditId: string;
    eventType: AuditEventType;
    payload: unknown;
    actorRole: string | null;
    createdAt: string;
    decisionId: string | null;
    orderId: string | null;
    orderRef: string | null;
  };
  isLast: boolean;
}

const COLOR: Record<AuditEventType, string> = {
  OBSERVED: 'var(--blue)',
  RULE_APPLIED: 'var(--navy)',
  ALT_REJECTED: 'var(--amber)',
  DECISION_MADE: 'var(--green)',
  EXECUTION_RESULT: 'var(--green)',
  OVERRIDE: 'var(--purple)',
};

export default function AuditEventRow({ event, isLast }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div
      style={{
        borderBottom: isLast ? 'none' : '1px solid var(--border)',
        padding: '10px 0',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-3 w-full text-left"
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: COLOR[event.eventType] ?? 'var(--muted)',
            flexShrink: 0,
          }}
          aria-hidden
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--muted)' }}>
            <span
              className="uppercase-label"
              style={{ color: COLOR[event.eventType] }}
            >
              {event.eventType.replace('_', ' ')}
            </span>
            <span>·</span>
            <span>{formatDateTime(event.createdAt)}</span>
            {event.actorRole && (
              <>
                <span>·</span>
                <span>{event.actorRole}</span>
              </>
            )}
          </div>
          <div className="text-[13px]" style={{ color: 'var(--navy)' }}>
            {summary(event)}
          </div>
        </div>
        {event.orderRef && event.orderId && (
          <Link
            href={`/orders/${event.orderId}`}
            onClick={(e) => e.stopPropagation()}
            className="text-[12px] font-medium"
            style={{ color: 'var(--blue)' }}
          >
            {event.orderRef}
          </Link>
        )}
        <span className="text-[10px]" style={{ color: 'var(--muted)' }}>
          {open ? '▾' : '▸'}
        </span>
      </button>

      {open && (
        <pre
          className="mt-3 p-3 text-[11px] overflow-auto"
          style={{
            background: 'var(--surface)',
            color: '#6ee7b7',
            borderRadius: 'var(--radius)',
            fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
            lineHeight: 1.5,
          }}
        >
          {JSON.stringify(event.payload, null, 2)}
        </pre>
      )}
    </div>
  );
}

function summary(event: Props['event']): string {
  const p = event.payload as Record<string, unknown>;
  switch (event.eventType) {
    case 'OBSERVED':
      return p.lineCount ? `Observed ${p.lineCount} line(s)` : 'Observed order';
    case 'RULE_APPLIED':
      return `${p.code ?? 'Rule'}: ${p.detail ?? ''}`;
    case 'ALT_REJECTED':
      return `Rejected ${p.option ?? ''} — ${p.why ?? ''}`;
    case 'DECISION_MADE':
      return p.manualReview
        ? `Routed to manual review: ${p.reason ?? ''}`
        : `Decided: ${p.decisionType ?? ''}`;
    case 'EXECUTION_RESULT':
      return p.success ? `Executed: ${p.plan ?? ''}` : `Execution failed: ${p.error ?? ''}`;
    case 'OVERRIDE':
      return `Override → ${p.newDecisionType ?? ''}: ${p.reason ?? ''}`;
    default:
      return event.eventType;
  }
}
