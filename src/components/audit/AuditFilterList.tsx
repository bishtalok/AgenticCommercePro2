'use client';

import { useState } from 'react';
import AuditEventRow from './AuditEventRow';
import type { AuditEventType } from '@/lib/types';

interface AuditEvent {
  auditId: string;
  eventType: AuditEventType;
  payload: unknown;
  actorRole: string | null;
  createdAt: string;
  decisionId: string | null;
  orderId: string | null;
  orderRef: string | null;
}

const FILTERS: Array<{ label: string; value: AuditEventType | 'ALL' }> = [
  { label: 'All', value: 'ALL' },
  { label: 'Observed', value: 'OBSERVED' },
  { label: 'Rule Applied', value: 'RULE_APPLIED' },
  { label: 'Alt Rejected', value: 'ALT_REJECTED' },
  { label: 'Decision Made', value: 'DECISION_MADE' },
  { label: 'Executed', value: 'EXECUTION_RESULT' },
  { label: 'Override', value: 'OVERRIDE' },
];

const COLOR: Record<AuditEventType, string> = {
  OBSERVED: 'var(--blue)',
  RULE_APPLIED: 'var(--navy)',
  ALT_REJECTED: 'var(--amber)',
  DECISION_MADE: 'var(--green)',
  EXECUTION_RESULT: 'var(--green)',
  OVERRIDE: 'var(--purple)',
};

export default function AuditFilterList({ events }: { events: AuditEvent[] }) {
  const [active, setActive] = useState<AuditEventType | 'ALL'>('ALL');

  const filtered = active === 'ALL' ? events : events.filter((e) => e.eventType === active);

  return (
    <>
      {/* Filter tabs */}
      <div className="flex items-center gap-1.5 mb-4 flex-wrap">
        {FILTERS.map((f) => {
          const isActive = active === f.value;
          const dot = f.value !== 'ALL' ? COLOR[f.value as AuditEventType] : undefined;
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => setActive(f.value)}
              className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold transition-all"
              style={{
                borderRadius: 'var(--radius-pill)',
                border: `1.5px solid ${isActive ? 'var(--blue)' : 'var(--border)'}`,
                background: isActive ? 'var(--sky)' : 'var(--white)',
                color: isActive ? 'var(--blue)' : 'var(--muted)',
                cursor: 'pointer',
              }}
            >
              {dot && (
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: dot,
                    display: 'inline-block',
                    flexShrink: 0,
                  }}
                />
              )}
              {f.label}
            </button>
          );
        })}
        <span className="text-[11px] ml-auto" style={{ color: 'var(--muted)' }}>
          {filtered.length} event{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Event list */}
      <div className="flex flex-col gap-1">
        {filtered.length === 0 ? (
          <div className="text-[12px] py-4 text-center" style={{ color: 'var(--muted)' }}>
            No events of this type.
          </div>
        ) : (
          filtered.map((e, i) => (
            <AuditEventRow
              key={e.auditId}
              event={e}
              isLast={i === filtered.length - 1}
            />
          ))
        )}
      </div>
    </>
  );
}
