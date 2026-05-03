'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Btn from '@/components/shared/Btn';

export default function SeedButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSeed() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error?.userMessage ?? `Seed failed: ${res.status}`);
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Btn onClick={handleSeed} disabled={busy}>
        {busy ? 'Seeding…' : 'Seed Demo Data'}
      </Btn>
      {error && (
        <div className="text-[11px]" style={{ color: 'var(--red)' }}>
          {error}
        </div>
      )}
    </div>
  );
}
