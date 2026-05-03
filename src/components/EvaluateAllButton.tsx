'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Btn from '@/components/shared/Btn';

interface Props {
  newOrderIds: string[];
  allOrderIds: string[];
}

export default function EvaluateAllButton({ newOrderIds, allOrderIds }: Props) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const router = useRouter();

  const targets = newOrderIds.length > 0 ? newOrderIds : allOrderIds;
  const isReEvaluate = newOrderIds.length === 0 && allOrderIds.length > 0;

  async function handleClick() {
    if (targets.length === 0) return;
    setBusy(true);
    let done = 0;
    for (const orderId of targets) {
      setProgress(`${done + 1} / ${targets.length}`);
      try {
        await fetch('/api/decisions', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ orderId }),
        });
      } catch {
        // continue on individual failure
      }
      done++;
    }
    setProgress(null);
    setBusy(false);
    router.refresh();
  }

  if (allOrderIds.length === 0) return null;

  return (
    <div className="flex items-center gap-3">
      {progress && (
        <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
          Evaluating {progress}…
        </span>
      )}
      <Btn variant={isReEvaluate ? 'outline' : 'primary'} onClick={handleClick} disabled={busy}>
        {busy
          ? 'Evaluating…'
          : isReEvaluate
          ? `Re-evaluate all ${allOrderIds.length}`
          : `Evaluate ${newOrderIds.length} order${newOrderIds.length === 1 ? '' : 's'}`}
      </Btn>
    </div>
  );
}
