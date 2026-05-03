'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Btn from '@/components/shared/Btn';

interface OrderActionsProps {
  orderId: string;
  decisionId: string | null;
  decisionStatus: string | null;
}

export default function OrderActions({ orderId, decisionId, decisionStatus }: OrderActionsProps) {
  const [busy, setBusy] = useState<'evaluate' | 'execute' | 'override' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function evaluate() {
    setBusy('evaluate');
    setError(null);
    try {
      const r = await fetch('/api/decisions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  async function execute() {
    if (!decisionId) return;
    setBusy('execute');
    setError(null);
    try {
      const r = await fetch(`/api/decisions/${decisionId}/execute`, { method: 'POST' });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.error?.userMessage ?? `HTTP ${r.status}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  async function override() {
    if (!decisionId) return;
    const reason = window.prompt('Override reason?');
    if (!reason) return;
    setBusy('override');
    setError(null);
    try {
      const r = await fetch(`/api/decisions/${decisionId}/override`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ newDecisionType: 'CANCEL', reason }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.error?.userMessage ?? `HTTP ${r.status}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  const executed = decisionStatus === 'EXECUTED';

  return (
    <div className="flex flex-col gap-2">
      {!decisionId && (
        <Btn variant="primary" onClick={evaluate} disabled={busy === 'evaluate'}>
          {busy === 'evaluate' ? 'Evaluating…' : 'Evaluate Order'}
        </Btn>
      )}
      {decisionId && !executed && (
        <>
          <Btn variant="primary" onClick={execute} disabled={!!busy}>
            {busy === 'execute' ? 'Executing…' : 'Approve & Execute'}
          </Btn>
          <Btn variant="outline" onClick={override} disabled={!!busy}>
            {busy === 'override' ? 'Overriding…' : 'Override → Cancel'}
          </Btn>
          <Btn variant="ghost" onClick={evaluate} disabled={!!busy}>
            Re-evaluate
          </Btn>
        </>
      )}
      {executed && (
        <div
          className="text-[12px] text-center py-2"
          style={{
            background: 'var(--green-bg)',
            color: 'var(--green)',
            borderRadius: 'var(--radius)',
            fontWeight: 600,
          }}
        >
          ✓ Decision executed
        </div>
      )}
      {error && (
        <div className="text-[11px]" style={{ color: 'var(--red)' }}>
          {error}
        </div>
      )}
    </div>
  );
}
